#!/usr/bin/env python3
"""Generate en-US-AndrewNeural narration, ambient BGM, sentence-aligned SRT/ASS subtitles, and mixed master audio."""

import argparse
import asyncio
import hashlib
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
    1: (0.45, 0.75),
    2: (0.30, 0.55),
    3: (0.30, 0.85),
    4: (0.30, 0.85),
    5: (0.30, 0.70),
    6: (0.30, 0.65),
    7: (0.30, 0.60),
    8: (0.30, 1.50),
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


def display_tok(tok: str) -> str:
    return tok.replace("—", " —") if "—" in tok else tok


def align_word_punctuation(words: list[dict], ref_text: str) -> list[dict]:
    """Attach exact punctuation from script.md onto individual WordBoundary entries before chunking."""
    if not words:
        return []
    # Fallback only when edge-tts returned SentenceBoundary chunks (most items are multi-word)
    if sum(" " in w["text"].strip() for w in words) > len(words) // 2:
        return [dict(w) for w in words]

    ref_tokens = re.sub(r"\s+—\s+", "— ", ref_text).split()
    ri = 0
    wi = 0
    out = []
    while wi < len(words):
        w = words[wi]
        nw = norm_word(w["text"])
        if not nw:
            wi += 1
            continue
        matched = False
        # First check exact single-token or double-token merge in ref_tokens
        for k in range(5):
            if ri + k >= len(ref_tokens):
                break
            rt = ref_tokens[ri + k]
            nrt = norm_word(rt)
            if nrt == nw:
                out.append({"text": display_tok(rt), "start": w["start"], "end": w["end"]})
                ri = ri + k + 1
                wi += 1
                matched = True
                break
            # Two consecutive edge-tts words matching one ref token (e.g. "Survive"+"72", "34"+"meter")
            if k == 0 and wi + 1 < len(words):
                nw2 = norm_word(w["text"] + words[wi + 1]["text"])
                if nw2 == nrt:
                    out.append({"text": display_tok(rt), "start": w["start"], "end": words[wi + 1]["end"]})
                    ri = ri + 1
                    wi += 2
                    matched = True
                    break
            # Three consecutive edge-tts words matching one ref token (rare hyphenated terms)
            if k == 0 and wi + 2 < len(words):
                nw3 = norm_word(w["text"] + words[wi + 1]["text"] + words[wi + 2]["text"])
                if nw3 == nrt:
                    out.append({"text": display_tok(rt), "start": w["start"], "end": words[wi + 2]["end"]})
                    ri = ri + 1
                    wi += 3
                    matched = True
                    break
            # One edge-tts word matching two consecutive ref tokens
            if k == 0 and ri + 1 < len(ref_tokens) and norm_word(rt + ref_tokens[ri + 1]) == nw:
                out.append({
                    "text": display_tok(rt) + " " + display_tok(ref_tokens[ri + 1]),
                    "start": w["start"],
                    "end": w["end"],
                })
                ri = ri + 2
                wi += 1
                matched = True
                break
        if not matched:
            out.append({"text": w["text"], "start": w["start"], "end": w["end"]})
            wi += 1
    return out


def is_sentence_end(text: str) -> bool:
    t = text.rstrip().rstrip("\"'”’)")
    return bool(t) and t[-1] in ".?!"


def is_clause_end(text: str) -> bool:
    t = text.rstrip()
    return bool(t) and (t[-1] in ",;:" or t.endswith("—"))


def clean_cue_text(text: str) -> str:
    t = re.sub(r"\s*—\s*", " — ", text)
    t = re.sub(r"\s+([,.!?;:])", r"\1", t)
    t = re.sub(r"\s+", " ", t).strip()
    t = t.replace("Survive 72", "Survive72").replace(" - ", "-")
    # Remove dangling em-dash only at the very end/start of a split subtitle cue
    t = re.sub(r"\s*—\s*$", "", t)
    t = re.sub(r"^—\s*", "", t)
    return t.strip()


def group_subtitles(words: list[dict], max_chars: int = 74) -> list[dict]:
    """Group punctuated words into readable cues that respect sentence and clause boundaries."""
    if not words:
        return []
    chunks = []
    cur_words: list[dict] = []
    cur_len = 0

    def emit(ws: list[dict]):
        if not ws:
            return
        chunks.append({
            "start": ws[0]["start"],
            "end": ws[-1]["end"],
            "text": clean_cue_text(" ".join(x["text"] for x in ws)),
        })

    for w in words:
        wt = w["text"]
        add_len = len(wt) + (1 if cur_words else 0)
        if cur_words:
            prev_text = cur_words[-1]["text"]
            if is_sentence_end(prev_text):
                # Always break cleanly at sentence boundaries
                emit(cur_words)
                cur_words = []
                cur_len = 0
            elif cur_len + add_len > max_chars:
                # Prefer breaking at an earlier clause boundary (>= 34 chars) instead of stranding 1-2 words
                split_idx = None
                acc = 0
                for j, cw in enumerate(cur_words[:-1]):
                    acc += len(cw["text"]) + (1 if j > 0 else 0)
                    if is_clause_end(cw["text"]) and acc >= 34:
                        split_idx = j + 1
                if split_idx is not None:
                    emit(cur_words[:split_idx])
                    cur_words = cur_words[split_idx:]
                    cur_len = len(clean_cue_text(" ".join(x["text"] for x in cur_words)))
                else:
                    emit(cur_words)
                    cur_words = []
                    cur_len = 0
            elif is_clause_end(prev_text) and cur_len >= 40:
                emit(cur_words)
                cur_words = []
                cur_len = 0
            elif (w["start"] - cur_words[-1]["end"]) > 0.35 and cur_len >= 24:
                emit(cur_words)
                cur_words = []
                cur_len = 0

        cur_words.append(w)
        cur_len = len(clean_cue_text(" ".join(x["text"] for x in cur_words)))

    if cur_words:
        emit(cur_words)
    return chunks


def merge_orphans(cues: list[dict], min_chars: int = 18, max_len: int = 76) -> list[dict]:
    """Merge very short orphan cues without crossing sentence-ending punctuation whenever possible."""
    merged = [dict(c) for c in cues if c["text"].strip()]
    changed = True
    while changed:
        changed = False
        for i, cue in enumerate(merged):
            if len(cue["text"]) >= min_chars:
                continue
            can_prev = i > 0 and not is_sentence_end(merged[i - 1]["text"])
            can_next = i + 1 < len(merged) and not is_sentence_end(cue["text"])
            prev_len = (len(merged[i - 1]["text"]) + 1 + len(cue["text"])) if can_prev else 999
            next_len = (len(cue["text"]) + 1 + len(merged[i + 1]["text"])) if can_next else 999

            # Merge with same-sentence neighbor first if within max_len
            if can_prev and prev_len <= max_len and (not can_next or prev_len <= next_len):
                merged[i - 1]["text"] = clean_cue_text(merged[i - 1]["text"] + " " + cue["text"])
                merged[i - 1]["end"] = cue["end"]
                merged.pop(i)
                changed = True
                break
            if can_next and next_len <= max_len:
                merged[i + 1]["text"] = clean_cue_text(cue["text"] + " " + merged[i + 1]["text"])
                merged[i + 1]["start"] = cue["start"]
                merged.pop(i)
                changed = True
                break
            # Only for ultra-tiny trailing fragments (< 10 chars) allow fallback merge
            if len(cue["text"]) < 10 and i > 0 and len(merged[i - 1]["text"]) + 1 + len(cue["text"]) <= 84:
                merged[i - 1]["text"] = clean_cue_text(merged[i - 1]["text"] + " " + cue["text"])
                merged[i - 1]["end"] = cue["end"]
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


def find_word_start(words: list[dict], predicate, fallback: float, after: float = 0.0) -> float:
    for i, w in enumerate(words):
        if w["start"] >= after and predicate(words, i):
            return float(w["start"])
    return fallback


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

    chosen_rate = "+7%"
    results = []
    for attempt_rate in ["+7%", "+8%", "+10%"]:
        chosen_rate = attempt_rate
        print(f"Synthesizing 8 scenes with {VOICE} at rate={chosen_rate}...", flush=True)
        results = []
        for snum, txt in narrations:
            mp3, words, dur = await synth_scene(snum, txt, chosen_rate, audio_dir)
            results.append((snum, txt, mp3, words, dur))
        clip_durs = [SCENE_PADS[s][0] + dur + SCENE_PADS[s][1] for s, _, _, _, dur in results]
        total_vid = sum(clip_durs) - XFADE_SEC * (len(results) - 1)
        print(f"Estimated total video duration: {total_vid:.2f}s (target <= 175.5s)", flush=True)
        if total_vid <= 175.5:
            break

    scenes_meta = []
    all_subs = []
    s1_transitions = {}
    cur_start = 0.0
    for idx, (snum, txt, mp3, words, dur) in enumerate(results):
        pad_pre, pad_post = SCENE_PADS[snum]
        clip_dur = pad_pre + dur + pad_post
        voice_start = cur_start + pad_pre

        if snum == 1:
            v_gap = find_word_start(
                words,
                lambda ws, i: norm_word(ws[i]["text"]) == "officials",
                fallback=dur * 0.38,
            )
            v_us = find_word_start(
                words,
                lambda ws, i: (
                    norm_word(ws[i]["text"]) == "the"
                    and i + 1 < len(ws)
                    and norm_word(ws[i + 1]["text"]) in ("us", "u")
                ),
                fallback=dur * 0.60,
                after=v_gap + 0.5,
            )
            v_intro = find_word_start(
                words,
                lambda ws, i: (
                    norm_word(ws[i]["text"]) == "built"
                    and i + 1 < len(ws)
                    and norm_word(ws[i + 1]["text"]) == "for"
                ),
                fallback=dur * 0.82,
                after=v_us + 0.5,
            )
            s1_transitions = {
                "t_gap": round(pad_pre + v_gap, 4),
                "t_us": round(pad_pre + v_us, 4),
                "t_intro": round(pad_pre + v_intro, 4),
            }
            print(f"  Scene 1 visual beat transitions: {s1_transitions}", flush=True)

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
        aligned_words = align_word_punctuation(words, txt)
        raw_chunks = group_subtitles(aligned_words, max_chars=74)
        pol = merge_orphans(raw_chunks, min_chars=18, max_len=76)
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
    target_bgm_dur = total_dur + 0.5
    if bgm_wav.exists() and abs(ffprobe_duration(bgm_wav) - target_bgm_dur) < 0.1:
        print(f"Reusing existing ambient BGM ({target_bgm_dur:.2f}s)...", flush=True)
    else:
        print(f"Generating original ambient BGM ({total_dur:.2f}s)...", flush=True)
        generate_ambient_bgm(target_bgm_dur, bgm_wav)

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
        "s1_transitions": s1_transitions,
        "scenes": scenes_meta,
        "subtitle_count": len(all_subs),
    }
    (work_dir / "scene_timings.json").write_text(json.dumps(timings_out, indent=2), encoding="utf-8")
    short_cues = [s for s in all_subs if len(s["text"]) < 18]
    print(f"Done! total_duration={total_dur:.2f}s, rate={chosen_rate}, cues={len(all_subs)}, short_orphans={len(short_cues)}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--work-dir", type=pathlib.Path, default=DEFAULT_WORK_DIR)
    parser.add_argument("--copy-srt", type=pathlib.Path, default=None)
    args = parser.parse_args()
    asyncio.run(run(args.work_dir.resolve(), args.copy_srt.resolve() if args.copy_srt else None))


if __name__ == "__main__":
    main()
