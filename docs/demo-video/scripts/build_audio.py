#!/usr/bin/env python3
"""Generate en-US-AndrewNeural narration, ambient BGM, punctuated SRT/ASS subtitles, and mixed master audio."""

import argparse
import asyncio
import json
import math
import pathlib
import re
import shutil
import struct
import subprocess
import wave
import edge_tts

DEMO_DIR = pathlib.Path(__file__).resolve().parents[1]
SCRIPT_MD = DEMO_DIR / "script.md"
SRT_OUT = DEMO_DIR / "survive72_demo.srt"
ASS_OUT = DEMO_DIR / "survive72_demo.ass"
DEFAULT_WORK_DIR = DEMO_DIR / ".work"

VOICE = "en-US-AndrewNeural"
XFADE_SEC = 0.40

SCENE_PADS = {
    1: (0.45, 0.80),
    2: (0.30, 0.65),
    3: (0.30, 1.00),
    4: (0.30, 1.05),
    5: (0.30, 0.85),
    6: (0.30, 0.70),
    7: (0.30, 0.70),
    8: (0.30, 1.75),
}


def load_narrations() -> list[tuple[int, str]]:
    text = SCRIPT_MD.read_text(encoding="utf-8")
    lines = text.splitlines()
    scene_num = None
    out = []
    for i, line in enumerate(lines):
        ms = re.match(r"^### Scene (\d+)\b", line)
        if ms:
            scene_num = int(ms.group(1))
        if "**English Narration**" in line and i + 1 < len(lines) and scene_num is not None:
            spoken = lines[i + 1].strip().removeprefix("> ").strip()
            out.append((scene_num, spoken))
    assert len(out) == 8, f"Expected 8 scenes, got {len(out)}"
    return out


def ffprobe_duration(path: pathlib.Path) -> float:
    res = subprocess.run(
        [
            "ffprobe", "-v", "error", "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1", str(path),
        ],
        capture_output=True, text=True, check=True,
    )
    return float(res.stdout.strip())


async def synth_scene(scene_num: int, text: str, rate: str, audio_dir: pathlib.Path) -> tuple[pathlib.Path, list[dict], float]:
    import hashlib
    key = hashlib.sha256(f"{VOICE}|{rate}|{text}".encode("utf-8")).hexdigest()[:12]
    out_mp3 = audio_dir / f"scene_{scene_num:02d}_{key}.mp3"
    out_meta = audio_dir / f"scene_{scene_num:02d}_{key}.json"
    if out_mp3.exists() and out_meta.exists() and out_mp3.stat().st_size > 500:
        boundaries = json.loads(out_meta.read_text(encoding="utf-8"))
        dur = ffprobe_duration(out_mp3)
        print(f"  Scene {scene_num}: {dur:.2f}s (cached, {len(boundaries)} boundaries) [rate={rate}]", flush=True)
        return out_mp3, boundaries, dur

    boundaries = []
    last_err = None
    backoffs = [3, 6, 10, 15, 22, 30]
    for attempt in range(1, 7):
        boundaries = []
        audio_bytes = bytearray()
        b_mode = "WordBoundary" if attempt <= 5 else "SentenceBoundary"
        try:
            comm = edge_tts.Communicate(text=text, voice=VOICE, rate=rate, boundary=b_mode)
            async for chunk in comm.stream():
                if chunk["type"] == "audio":
                    audio_bytes += chunk["data"]
                elif chunk["type"] in ("WordBoundary", "SentenceBoundary"):
                    start_s = chunk["offset"] / 10_000_000.0
                    dur_s = chunk["duration"] / 10_000_000.0
                    boundaries.append({
                        "text": chunk["text"],
                        "start": start_s,
                        "end": start_s + dur_s,
                    })
            if len(audio_bytes) > 500:
                out_mp3.write_bytes(audio_bytes)
                out_meta.write_text(json.dumps(boundaries), encoding="utf-8")
                last_err = None
                break
        except Exception as e:
            last_err = e
            wait_s = backoffs[attempt - 1]
            print(f"    Retry {attempt}/6 for Scene {scene_num} ({b_mode}), waiting {wait_s}s: {e}", flush=True)
            await asyncio.sleep(wait_s)
    if last_err is not None:
        raise last_err
    await asyncio.sleep(2.0)  # polite pacing between TTS requests
    dur = ffprobe_duration(out_mp3)
    print(f"  Scene {scene_num}: {dur:.2f}s ({len(boundaries)} boundaries) [rate={rate}]", flush=True)
    return out_mp3, boundaries, dur


def norm_word(w: str) -> str:
    return re.sub(r"[^a-z0-9]", "", w.lower())


def group_subtitles(words: list[dict], max_chars: int = 72) -> list[dict]:
    if not words:
        return []
    chunks = []
    cur_words = []
    cur_len = 0
    for w in words:
        wt = w["text"]
        add_len = len(wt) + (1 if cur_words else 0)
        force_break = False
        if cur_words:
            prev_text = cur_words[-1]["text"]
            if cur_len + add_len > max_chars:
                force_break = True
            elif cur_len >= 42 and prev_text[-1:] in ".?!":
                force_break = True
            elif cur_len >= 52 and (prev_text[-1:] in ",:;" or prev_text == "—"):
                force_break = True
            elif (w["start"] - cur_words[-1]["end"]) > 0.35 and cur_len >= 24:
                force_break = True
        if force_break:
            chunks.append({
                "start": cur_words[0]["start"],
                "end": cur_words[-1]["end"],
                "text": " ".join(x["text"] for x in cur_words),
            })
            cur_words = []
            cur_len = 0
        cur_words.append(w)
        cur_len += len(wt) + (1 if len(cur_words) > 1 else 0)
    if cur_words:
        chunks.append({
            "start": cur_words[0]["start"],
            "end": cur_words[-1]["end"],
            "text": " ".join(x["text"] for x in cur_words),
        })
    for c in chunks:
        t = re.sub(r"\s+([,.!?;:])", r"\1", c["text"])
        t = t.replace("Survive 72", "Survive72").replace(" - ", "-")
        c["text"] = t.strip()
    return chunks


def align_punctuation(cues: list[dict], ref_tokens: list[str]) -> list[dict]:
    ri = 0
    out = []
    for cue in cues:
        mapped = []
        for cw in cue["text"].split():
            nw = norm_word(cw)
            if not nw:
                continue
            matched = False
            for k in range(5):
                if ri + k >= len(ref_tokens):
                    break
                rt = ref_tokens[ri + k]
                if norm_word(rt) == nw:
                    mapped.append(rt.replace("—", " —") if "—" in rt else rt)
                    ri = ri + k + 1
                    matched = True
                    break
                if k == 0 and ri + 1 < len(ref_tokens) and norm_word(rt + ref_tokens[ri + 1]) == nw:
                    mapped.append((rt + " " + ref_tokens[ri + 1]).replace("—", " —"))
                    ri = ri + 2
                    matched = True
                    break
            if not matched:
                mapped.append(cw)
        new_text = re.sub(r"\s*—\s*", " — ", " ".join(mapped))
        new_text = re.sub(r"\s+([,.!?;:])", r"\1", new_text)
        new_text = re.sub(r"\s+", " ", new_text).strip()
        out.append({"start": cue["start"], "end": cue["end"], "text": new_text})
    return out


def merge_orphans(cues: list[dict], min_chars: int = 18) -> list[dict]:
    merged = [dict(c) for c in cues]
    changed = True
    while changed:
        changed = False
        for i, cue in enumerate(merged):
            if len(cue["text"]) < min_chars:
                gap_prev = cue["start"] - merged[i - 1]["end"] if i > 0 else 999.0
                gap_next = merged[i + 1]["start"] - cue["end"] if i + 1 < len(merged) else 999.0
                if gap_prev <= gap_next and i > 0:
                    merged[i - 1]["text"] = merged[i - 1]["text"].rstrip() + " " + cue["text"].lstrip()
                    merged[i - 1]["end"] = cue["end"]
                    merged.pop(i)
                    changed = True
                    break
                if i + 1 < len(merged):
                    merged[i + 1]["text"] = cue["text"].rstrip() + " " + merged[i + 1]["text"].lstrip()
                    merged[i + 1]["start"] = cue["start"]
                    merged.pop(i)
                    changed = True
                    break
    return merged


def wrap_wide(text: str, max_line: int = 76) -> str:
    if len(text) <= max_line:
        return text
    mid = len(text) // 2
    best, best_d = None, 10**9
    for i, ch in enumerate(text):
        if ch == " ":
            d = abs(i - mid) - (8 if i > 0 and text[i - 1] in ",;:—." else 0)
            if d < best_d:
                best_d, best = d, i
    return text if best is None else text[:best] + r"\N" + text[best + 1:]


def fmt_srt(sec: float) -> str:
    ms = max(0, int(round(sec * 1000)))
    h, ms = divmod(ms, 3_600_000)
    m, ms = divmod(ms, 60_000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def fmt_ass(sec: float) -> str:
    cs = max(0, int(round(sec * 100)))
    h, cs = divmod(cs, 360_000)
    m, cs = divmod(cs, 6_000)
    s, cs = divmod(cs, 100)
    return f"{h}:{m:02d}:{s:02d}.{cs:02d}"


def generate_ambient_bgm(duration_s: float, out_wav: pathlib.Path, sr: int = 48000):
    chords = [
        [146.83, 220.00, 261.63, 329.63],
        [116.54, 174.61, 220.00, 293.66],
        [130.81, 174.61, 220.00, 329.63],
        [130.81, 196.00, 220.00, 293.66],
    ]
    chord_len = 8.0
    n_samples = int(duration_s * sr)
    fade_in, fade_out = 2.0, 3.2
    with wave.open(str(out_wav), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        buf = bytearray()
        for i in range(n_samples):
            t = i / sr
            ci = int(t // chord_len) % len(chords)
            ni = (ci + 1) % len(chords)
            pos = (t % chord_len) / chord_len
            blend = (0.5 - 0.5 * math.cos(math.pi * (pos - 0.75) / 0.25)) if pos > 0.75 else 0.0
            lfo = 0.88 + 0.12 * math.sin(2.0 * math.pi * 0.11 * t)
            left = right = 0.0
            for j, (f1, f2) in enumerate(zip(chords[ci], chords[ni])):
                w = 0.28 if j == 0 else 0.18
                s1_l = math.sin(2.0 * math.pi * (f1 * 0.999) * t) + 0.12 * math.sin(4.0 * math.pi * f1 * t)
                s1_r = math.sin(2.0 * math.pi * (f1 * 1.001) * t) + 0.12 * math.sin(4.0 * math.pi * f1 * t)
                s2_l = math.sin(2.0 * math.pi * (f2 * 0.999) * t)
                s2_r = math.sin(2.0 * math.pi * (f2 * 1.001) * t)
                left += w * ((1.0 - blend) * s1_l + blend * s2_l)
                right += w * ((1.0 - blend) * s1_r + blend * s2_r)
            env = min(1.0, t / fade_in) if t < fade_in else (max(0.0, (duration_s - t) / fade_out) if t > duration_s - fade_out else 1.0)
            gain = 0.065 * lfo * env
            buf += struct.pack(
                "<hh",
                max(-32767, min(32767, int(left * gain * 32767))),
                max(-32767, min(32767, int(right * gain * 32767))),
            )
            if len(buf) >= 4096 * 4:
                wf.writeframes(buf)
                buf.clear()
        if buf:
            wf.writeframes(buf)


async def run(work_dir: pathlib.Path, copy_srt: pathlib.Path | None):
    audio_dir = work_dir / "audio"
    audio_dir.mkdir(parents=True, exist_ok=True)
    narrations = load_narrations()

    chosen_rate = "+5%"
    results = []
    for attempt_rate in ["+5%", "+8%", "+11%"]:
        chosen_rate = attempt_rate
        print(f"Synthesizing 8 scenes with {VOICE} at rate={chosen_rate}...", flush=True)
        results = []
        for snum, txt in narrations:
            mp3, words, dur = await synth_scene(snum, txt, chosen_rate, audio_dir)
            results.append((snum, txt, mp3, words, dur))
        clip_durs = [SCENE_PADS[s][0] + dur + SCENE_PADS[s][1] for s, _, _, _, dur in results]
        total_vid = sum(clip_durs) - XFADE_SEC * (len(results) - 1)
        print(f"Estimated total video duration: {total_vid:.2f}s (target <= 174s)", flush=True)
        if total_vid <= 174.0:
            break

    scenes_meta = []
    all_subs = []
    cur_start = 0.0
    for idx, (snum, txt, mp3, words, dur) in enumerate(results):
        pad_pre, pad_post = SCENE_PADS[snum]
        clip_dur = pad_pre + dur + pad_post
        voice_start = cur_start + pad_pre
        scenes_meta.append({
            "scene": snum,
            "mp3": str(mp3),
            "voice_dur": round(dur, 4),
            "pad_pre": pad_pre,
            "pad_post": pad_post,
            "clip_dur": round(clip_dur, 4),
            "timeline_start": round(cur_start, 4),
            "voice_start": round(voice_start, 4),
            "timeline_end": round(cur_start + clip_dur, 4),
        })
        raw_chunks = group_subtitles(words)
        ref_tokens = re.sub(r"\s+—\s+", "— ", txt).split()
        pol = align_punctuation(raw_chunks, ref_tokens)
        pol = merge_orphans(pol, min_chars=18)
        for c in pol:
            all_subs.append({
                "start": voice_start + c["start"],
                "end": voice_start + c["end"] + 0.14,
                "text": c["text"],
            })
        cur_start += clip_dur - (XFADE_SEC if idx < len(results) - 1 else 0.0)

    total_dur = scenes_meta[-1]["timeline_end"]
    assert total_dur < 179.0, f"Video too long: {total_dur:.2f}s"

    for i in range(len(all_subs) - 1):
        if all_subs[i]["end"] > all_subs[i + 1]["start"] - 0.05:
            all_subs[i]["end"] = max(all_subs[i]["start"] + 0.3, all_subs[i + 1]["start"] - 0.05)

    # Write SRT & ASS directly into docs/demo-video/
    srt_lines = []
    for i, sub in enumerate(all_subs, 1):
        srt_lines += [str(i), f"{fmt_srt(sub['start'])} --> {fmt_srt(sub['end'])}", sub["text"], ""]
    SRT_OUT.write_text("\n".join(srt_lines), encoding="utf-8")

    ass_header = """[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Noto Sans CJK JP,34,&H00FFFFFF,&H000000FF,&H200B1220,&H200B1220,-1,0,0,0,100,100,0,0,3,8,0,2,80,80,22,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    ev_lines = [
        f"Dialogue: 0,{fmt_ass(sub['start'])},{fmt_ass(sub['end'])},Default,,0,0,0,,{wrap_wide(sub['text'], 76)}"
        for sub in all_subs
    ]
    ASS_OUT.write_text(ass_header + "\n".join(ev_lines) + "\n", encoding="utf-8")

    if copy_srt:
        copy_srt.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(SRT_OUT, copy_srt)

    bgm_wav = work_dir / "bgm.wav"
    print(f"Generating subtle ambient BGM ({total_dur:.2f}s)...", flush=True)
    generate_ambient_bgm(total_dur + 0.5, bgm_wav)

    inputs = ["-i", str(bgm_wav)]
    filter_parts = [f"[0:a]atrim=0:{total_dur:.3f},asetpts=PTS-STARTPTS[bgm]"]
    mix_labels = ["[bgm]"]
    for i, sm in enumerate(scenes_meta, 1):
        inputs += ["-i", sm["mp3"]]
        delay_ms = int(round(sm["voice_start"] * 1000))
        filter_parts.append(
            f"[{i}:a]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,"
            f"adelay={delay_ms}|{delay_ms},volume=1.18[v{i}]"
        )
        mix_labels.append(f"[v{i}]")

    filter_parts.append(
        "".join(mix_labels)
        + f"amix=inputs={len(mix_labels)}:duration=first:dropout_transition=0:normalize=0,"
        + "volume=1.45,alimiter=limit=0.95[out]"
    )

    master_m4a = work_dir / "master_audio_loud.m4a"
    subprocess.run(
        [
            "ffmpeg", "-y", "-hide_banner", "-loglevel", "warning",
            *inputs,
            "-filter_complex", ";".join(filter_parts),
            "-map", "[out]",
            "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
            str(master_m4a),
        ],
        check=True,
    )

    timings_out = {
        "voice": VOICE,
        "rate": chosen_rate,
        "xfade_sec": XFADE_SEC,
        "total_duration": round(total_dur, 4),
        "scenes": scenes_meta,
        "subtitle_count": len(all_subs),
    }
    (work_dir / "scene_timings.json").write_text(json.dumps(timings_out, indent=2), encoding="utf-8")
    short_cues = [s for s in all_subs if len(s["text"]) < 18]
    print(f"Done! total_duration={total_dur:.2f}s, cues={len(all_subs)}, short_orphans={len(short_cues)}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--work-dir", type=pathlib.Path, default=DEFAULT_WORK_DIR)
    parser.add_argument("--copy-srt", type=pathlib.Path, default=None)
    args = parser.parse_args()
    asyncio.run(run(args.work_dir.resolve(), args.copy_srt.resolve() if args.copy_srt else None))


if __name__ == "__main__":
    main()
