# Survive72 Contest Demo Video Assets

Reproducible script, screenshots, slides, subtitles, and build scripts for the under-3-minute English demo video submitted to **AWS Amplify Your Ideas** (`Social Good`, `#AWSAmplifyCompetition`).

## Contents

- `script.md` — Finalized 8-scene English narration, storyboard, sources, and timing table.
- `survive72_demo.srt` / `survive72_demo.ass` — Punctuated English subtitles aligned to `en-US-AndrewNeural`.
- `screenshots/` — 12 high-resolution (`1920×1080`) captures from `https://survive72.amplify.app/` (including live RLS share page).
- `slides/` — 4 custom `1920×1080` slides (Title, Architecture, Agent Toolkit & Cost, Closing) with a 104px bottom subtitle safe zone.
- `scripts/`
  - `capture_live.py` — Captures screenshots and raw WebM recordings via Playwright.
  - `render_slides.py` — Renders custom HTML/CSS slides to PNG via headless Chrome.
  - `build_audio.py` — Synthesizes `en-US-AndrewNeural` voiceover (`edge-tts`), subtle ambient BGM, `.srt`/`.ass` subtitles, and normalized master audio.
  - `assemble_video.py` — Composites clips, full-width browser URL bars, slides, `0.4s` xfades, burned-in subtitles, and audio into a `1920×1080` 30fps H.264/AAC `.mp4`.

> Generated binary media (`.mp4`, `.webm`, `.wav`, `.mp3`, `.work/`) are intentionally kept out of Git.

## Prerequisites

- Python 3.12+ with `playwright` and `edge-tts` (`pip install playwright edge-tts`)
- Google Chrome / Chromium
- `ffmpeg` and `ffprobe` (with `libx264`, `aac`, and `libass`)
- `fonts-noto-cjk` (or update the font name in `render_slides.py` and `build_audio.py`)

## Reproduce the Video

```bash
# 1. Capture live screenshots & WebM clips from production (optional if reusing committed PNGs)
python3 docs/demo-video/scripts/capture_live.py --work-dir docs/demo-video/.work

# 2. Render custom 1920x1080 slides (requires screenshots/01_intro.png)
python3 docs/demo-video/scripts/render_slides.py --work-dir docs/demo-video/.work

# 3. Synthesize narration, ambient BGM, and SRT/ASS subtitles
python3 docs/demo-video/scripts/build_audio.py --work-dir docs/demo-video/.work

# 4. Assemble final MP4 (< 3:00)
python3 docs/demo-video/scripts/assemble_video.py \
  --work-dir docs/demo-video/.work \
  --out-mp4 docs/demo-video/.work/survive72_demo.mp4
```
