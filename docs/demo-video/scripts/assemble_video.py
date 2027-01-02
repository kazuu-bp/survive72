#!/usr/bin/env python3
"""Assemble the final 1920x1080 30fps Survive72 contest demo MP4."""

import argparse
import json
import pathlib
import subprocess
from playwright.sync_api import sync_playwright

DEMO_DIR = pathlib.Path(__file__).resolve().parents[1]
SHOTS_DIR = DEMO_DIR / "screenshots"
SLIDES_DIR = DEMO_DIR / "slides"
ASS_FILE = DEMO_DIR / "survive72_demo.ass"
DEFAULT_WORK_DIR = DEMO_DIR / ".work"

FPS = 30
W, H = 1920, 1080
BAR_H = 48
WEB_H = H - BAR_H   # 1032
WEB_W = 1834        # exact 16:9 fit rounded even
PAD_X = (W - WEB_W) // 2  # 43


def render_bars(overlays_dir: pathlib.Path, chrome_path: str | None) -> dict[str, pathlib.Path]:
    overlays_dir.mkdir(parents=True, exist_ok=True)
    specs = {
        "bar_live": (
            '<div class="tag live">LIVE</div>'
            '<div class="url">https://survive72.amplify.app/</div>'
            '<div class="right">AWS Amplify &nbsp;·&nbsp; Guest Mode</div>'
        ),
        "bar_share": (
            '<div class="tag rls">POSTGRESQL 17 RLS</div>'
            '<div class="url">https://survive72.amplify.app/share/b274d0d8-9daf-4a4c-b1ae-6fea9aa50225</div>'
            '<div class="right">Public Fields Only</div>'
        ),
        "bar_zero_server": (
            '<div class="tag zero">0 BYTES SENT TO AWS</div>'
            '<div class="url">https://survive72.amplify.app/plan</div>'
            '<div class="right">Browser-Only Print Card</div>'
        ),
    }
    css = f"""
    * {{ box-sizing: border-box; margin: 0; padding: 0; }}
    html, body {{ width: 1920px; height: {BAR_H}px; overflow: hidden; background: #0f172a;
      font-family: "Noto Sans Mono CJK JP", "DejaVu Sans Mono", ui-monospace, monospace; }}
    .bar {{
      width: 1920px; height: {BAR_H}px; display: flex; align-items: center; gap: 18px;
      padding: 0 28px; border-bottom: 1.5px solid #1e293b;
      background: linear-gradient(90deg, #0b1220 0%, #0f172a 50%, #0b1220 100%);
    }}
    .dots {{ display: flex; gap: 8px; margin-right: 6px; }}
    .d {{ width: 11px; height: 11px; border-radius: 50%; }}
    .tag {{
      font-size: 13px; font-weight: 800; letter-spacing: 0.08em; padding: 4px 11px;
      border-radius: 6px; white-space: nowrap;
    }}
    .tag.live {{ background: rgba(15,118,110,0.9); color: #ccfbf1; border: 1px solid #2dd4bf; }}
    .tag.rls {{ background: rgba(15,118,110,0.95); color: #ccfbf1; border: 1px solid #5eead4; }}
    .tag.zero {{ background: rgba(180,83,9,0.9); color: #fef3c7; border: 1px solid #fbbf24; }}
    .url {{
      flex: 1; font-size: 16px; font-weight: 600; color: #e2e8f0;
      background: rgba(30,41,59,0.85); border: 1px solid rgba(148,163,184,0.22);
      border-radius: 8px; padding: 5px 16px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }}
    .right {{ font-size: 14px; font-weight: 600; color: #94a3b8; white-space: nowrap; }}
    """
    dots = '<div class="dots"><span class="d" style="background:#ef4444"></span><span class="d" style="background:#f59e0b"></span><span class="d" style="background:#22c55e"></span></div>'
    launch_kwargs = {"headless": True, "args": ["--no-sandbox"]}
    if chrome_path:
        launch_kwargs["executable_path"] = chrome_path

    out = {}
    with sync_playwright() as p:
        b = p.chromium.launch(**launch_kwargs)
        pg = b.new_page(viewport={"width": 1920, "height": BAR_H}, device_scale_factor=1)
        for name, inner in specs.items():
            hf = overlays_dir / f"{name}.html"
            hf.write_text(f"<!doctype html><html><head><style>{css}</style></head><body><div class='bar'>{dots}{inner}</div></body></html>", encoding="utf-8")
            pg.goto(hf.as_uri())
            op = overlays_dir / f"{name}.png"
            pg.screenshot(path=str(op))
            out[name] = op
        b.close()
    print("Rendered full-width chrome URL bars.")
    return out


def run_ff(args: list[str], label: str):
    print(f"[FFMPEG] {label}...", flush=True)
    subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "warning", *args], check=True)


def make_slide_clip(img: pathlib.Path, dur: float, out: pathlib.Path, zoom_end: float = 1.03, fade_out: float = 0.0):
    frames = max(1, int(round(dur * FPS)))
    z_step = (zoom_end - 1.0) / max(1, frames - 1)
    vf = (
        f"scale=2560:1440:flags=lanczos,"
        f"zoompan=z='1+{z_step:.7f}*on':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':"
        f"d={frames}:s={W}x{H}:fps={FPS},setsar=1,format=yuv420p"
    )
    if fade_out > 0:
        vf += f",fade=t=out:st={max(0.0, dur - fade_out):.3f}:d={fade_out:.3f}"
    run_ff([
        "-i", str(img), "-vf", vf, "-t", f"{dur:.3f}",
        "-c:v", "libx264", "-preset", "fast", "-crf", "19", "-pix_fmt", "yuv420p", "-r", str(FPS),
        "-an", str(out),
    ], out.name)


def make_web_image_clip(img: pathlib.Path, dur: float, out: pathlib.Path, bar: pathlib.Path, zoom_end: float = 1.028):
    frames = max(1, int(round(dur * FPS)))
    z_step = (zoom_end - 1.0) / max(1, frames - 1)
    fc = (
        f"[0:v]scale=2560:1440:flags=lanczos,"
        f"zoompan=z='1+{z_step:.7f}*on':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':"
        f"d={frames}:s={WEB_W}x{WEB_H}:fps={FPS},"
        f"pad={W}:{H}:{PAD_X}:{BAR_H}:#f7f6f2,setsar=1[bg];"
        f"[bg][1:v]overlay=0:0:format=auto,format=yuv420p[out]"
    )
    run_ff([
        "-i", str(img), "-i", str(bar), "-filter_complex", fc, "-map", "[out]",
        "-t", f"{dur:.3f}",
        "-c:v", "libx264", "-preset", "fast", "-crf", "19", "-pix_fmt", "yuv420p", "-r", str(FPS),
        "-an", str(out),
    ], out.name)


def make_web_video_slice(src: pathlib.Path, t_start: float, t_end: float, target_dur: float,
                         out: pathlib.Path, bar: pathlib.Path):
    pts_factor = target_dur / max(0.1, t_end - t_start)
    fc = (
        f"[0:v]trim=start={t_start:.3f}:end={t_end:.3f},setpts=PTS-STARTPTS,"
        f"setpts={pts_factor:.6f}*PTS,"
        f"scale={WEB_W}:{WEB_H}:flags=lanczos,fps={FPS},"
        f"pad={W}:{H}:{PAD_X}:{BAR_H}:#f7f6f2,setsar=1[bg];"
        f"[bg][1:v]overlay=0:0:format=auto,format=yuv420p[out]"
    )
    run_ff([
        "-i", str(src), "-i", str(bar), "-filter_complex", fc, "-map", "[out]",
        "-t", f"{target_dur:.3f}",
        "-c:v", "libx264", "-preset", "fast", "-crf", "19", "-pix_fmt", "yuv420p", "-r", str(FPS),
        "-an", str(out),
    ], out.name)


def xfade_join(clips_and_durs: list[tuple[pathlib.Path, float]], xfade: float, out: pathlib.Path,
               extra_ass: pathlib.Path | None = None):
    inputs = []
    for c, _ in clips_and_durs:
        inputs += ["-i", str(c)]
    filters = []
    cur = "[0:v]"
    offset = clips_and_durs[0][1] - xfade
    for i in range(1, len(clips_and_durs)):
        lbl = f"[xf{i}]"
        filters.append(f"{cur}[{i}:v]xfade=transition=fade:duration={xfade:.3f}:offset={offset:.3f}{lbl}")
        cur = lbl
        if i < len(clips_and_durs) - 1:
            offset += clips_and_durs[i][1] - xfade
    if extra_ass is not None:
        ass_esc = str(extra_ass).replace("\\", "\\\\").replace(":", "\\:")
        filters.append(f"{cur}ass={ass_esc},format=yuv420p[vout]")
    else:
        filters.append(f"{cur}format=yuv420p[vout]")
    run_ff([
        *inputs, "-filter_complex", ";".join(filters), "-map", "[vout]",
        "-c:v", "libx264", "-preset", "fast", "-crf", "19", "-pix_fmt", "yuv420p", "-r", str(FPS),
        "-an", str(out),
    ], out.name)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--work-dir", type=pathlib.Path, default=DEFAULT_WORK_DIR)
    parser.add_argument("--out-mp4", type=pathlib.Path, default=None)
    parser.add_argument("--chrome-path", default="/usr/bin/google-chrome")
    args = parser.parse_args()

    work_dir = args.work_dir.resolve()
    out_mp4 = args.out_mp4.resolve() if args.out_mp4 else (work_dir / "survive72_demo.mp4")
    clips_dir = work_dir / "clips_v3"
    clips_dir.mkdir(parents=True, exist_ok=True)
    chrome = args.chrome_path if pathlib.Path(args.chrome_path).exists() else None

    timings = json.loads((work_dir / "scene_timings.json").read_text(encoding="utf-8"))
    ts = json.loads((work_dir / "timestamps.json").read_text(encoding="utf-8"))
    main_vid = pathlib.Path(ts["main_video"])
    share_vid = pathlib.Path(ts["share_video"])
    marks = ts["marks"]
    sdur = {s["scene"]: s["clip_dur"] for s in timings["scenes"]}
    xf = timings["xfade_sec"]

    bars = render_bars(work_dir / "overlays", chrome)

    # Scene 1: 4 word-synced beats (JP map -> Preparedness Gap -> US map -> live Intro screen)
    s1_xf = 0.50
    s1_tr = timings["s1_transitions"]
    t_gap = float(s1_tr["t_gap"])
    t_us = float(s1_tr["t_us"])
    t_intro = float(s1_tr["t_intro"])
    d1a = t_gap + s1_xf / 2.0
    d1b = (t_us - t_gap) + s1_xf
    d1c = (t_intro - t_us) + s1_xf
    d1d = (sdur[1] - t_intro) + s1_xf / 2.0
    assert min(d1a, d1b, d1c, d1d) >= 2.0, f"Scene 1 beat too short: {(d1a, d1b, d1c, d1d)}"
    s01a, s01b, s01c, s01d, s01 = [
        clips_dir / n for n in ("s01a.mp4", "s01b.mp4", "s01c.mp4", "s01d.mp4", "s01.mp4")
    ]
    make_slide_clip(SLIDES_DIR / "slide_01a_map_jp.png", d1a, s01a, zoom_end=1.028)
    make_slide_clip(SLIDES_DIR / "slide_01b_gap.png", d1b, s01b, zoom_end=1.026)
    make_slide_clip(SLIDES_DIR / "slide_01c_map_us.png", d1c, s01c, zoom_end=1.028)
    make_web_image_clip(SHOTS_DIR / "01_intro.png", d1d, s01d, bars["bar_live"], zoom_end=1.024)
    xfade_join([(s01a, d1a), (s01b, d1b), (s01c, d1c), (s01d, d1d)], s1_xf, s01)

    # Scene 2: Setup live recording
    s02 = clips_dir / "s02.mp4"
    make_web_video_slice(main_vid, marks["scene2_start"], marks["scene2_end"], sdur[2], s02, bars["bar_live"])

    # Scene 3: Disaster dispatches -> Hour 36 failure hold
    s3_xf = 0.40
    d3b = 7.00
    d3a = sdur[3] - d3b + s3_xf
    s03a, s03b, s03 = clips_dir / "s03a.mp4", clips_dir / "s03b.mp4", clips_dir / "s03.mp4"
    make_web_video_slice(main_vid, marks["scene3_start"], marks["scene3_end"] - 2.6, d3a, s03a, bars["bar_live"])
    make_web_image_clip(SHOTS_DIR / "07_play_hour36_failure.png", d3b, s03b, bars["bar_live"], zoom_end=1.028)
    xfade_join([(s03a, d3a), (s03b, d3b)], s3_xf, s03)

    # Scene 4: Upgrade shortfalls -> Turns 1-6 -> RANK S hold
    s4_xf = 0.40
    d4b = 4.60
    d4a = sdur[4] - d4b + s4_xf
    s04a, s04b, s04 = clips_dir / "s04a.mp4", clips_dir / "s04b.mp4", clips_dir / "s04.mp4"
    make_web_video_slice(main_vid, marks["scene4_start"], marks["scene4_end"] - 2.0, d4a, s04a, bars["bar_live"])
    make_web_image_clip(SHOTS_DIR / "09_play_rank_s_victory.png", d4b, s04b, bars["bar_live"], zoom_end=1.025)
    xfade_join([(s04a, d4a), (s04b, d4b)], s4_xf, s04)

    # Scene 5: Action Plan -> live RLS share URL -> browser-only Fridge Card
    s5_xf = 0.35
    d5a, d5b, d5c = 5.40, 10.60, 4.30
    d5d = sdur[5] - (d5a + d5b + d5c - 3 * s5_xf)
    assert d5d >= 2.0, f"Scene 5 fridge card hold too short: {d5d:.2f}s"
    s05a, s05b, s05c, s05d, s05 = [clips_dir / n for n in ("s05a.mp4", "s05b.mp4", "s05c.mp4", "s05d.mp4", "s05.mp4")]
    make_web_video_slice(main_vid, marks["scene5a_start"], marks["scene5a_end"], d5a, s05a, bars["bar_live"])
    make_web_video_slice(share_vid, 0.0, min(10.20, ts["share_duration"]), d5b, s05b, bars["bar_share"])
    make_web_video_slice(main_vid, marks["scene5c_start"], marks["scene5c_end"] - 1.6, d5c, s05c, bars["bar_zero_server"])
    make_web_image_clip(SHOTS_DIR / "12_plan_fridge_card.png", d5d, s05d, bars["bar_zero_server"], zoom_end=1.025)
    xfade_join([(s05a, d5a), (s05b, d5b), (s05c, d5c), (s05d, d5d)], s5_xf, s05)

    # Scenes 6-8: Slides with clean 104px bottom subtitle safe zone
    s06, s07, s08 = clips_dir / "s06.mp4", clips_dir / "s07.mp4", clips_dir / "s08.mp4"
    make_slide_clip(SLIDES_DIR / "slide_06_architecture.png", sdur[6], s06, zoom_end=1.024)
    make_slide_clip(SLIDES_DIR / "slide_07_toolkit_cost.png", sdur[7], s07, zoom_end=1.024)
    make_slide_clip(SLIDES_DIR / "slide_08_closing.png", sdur[8], s08, zoom_end=1.024, fade_out=1.0)

    vid_only = work_dir / "video_subtitled_v3.mp4"
    all_clips = [(c, sdur[i]) for i, c in enumerate((s01, s02, s03, s04, s05, s06, s07, s08), 1)]
    xfade_join(all_clips, xf, vid_only, extra_ass=ASS_FILE)

    out_mp4.parent.mkdir(parents=True, exist_ok=True)
    run_ff([
        "-i", str(vid_only),
        "-i", str(work_dir / "master_audio_loud.m4a"),
        "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p", "-r", str(FPS),
        "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
        "-shortest", "-movflags", "+faststart",
        str(out_mp4),
    ], f"final mux {out_mp4.name}")
    print(f"FINAL VIDEO READY: {out_mp4} ({out_mp4.stat().st_size / (1024*1024):.2f} MB)")


if __name__ == "__main__":
    main()
