# Survive72 Contest Demo Video Assets

Reproducible script, vector hazard maps, screenshots, slides, subtitles, submission description, and build scripts for the under-3-minute English demo video submitted to the **AWS Amplify Your Ideas Competition** (`Social Good`, `#AWSAmplifyCompetition`).

## Contents

- `script.md` — Finalized v3 8-scene English narration, storyboard, sources, and timing table.
- `submission-description.md` — Copy-paste upload description starting with `#AWSAmplifyCompetition` + compliance checklist.
- `survive72_demo.srt` / `survive72_demo.ass` — Punctuated English subtitles aligned to `en-US-AndrewNeural` on sentence boundaries.
- `assets/` — Self-contained public-domain vector maps (`map_jp.svg`, `map_us.svg`) derived from Natural Earth and US Census data.
- `screenshots/` — 12 high-resolution (`1920×1080`) captures from `https://survive72.amplify.app/` (including live RLS share page).
- `slides/` — 6 custom `1920×1080` slides (Japan Nankai map, Preparedness Gap, US Seismic Risks map, Architecture, Agent Toolkit & Cost, Closing) with a 104px bottom subtitle safe zone.
- `scripts/`
  - `gen_map_svgs.mjs` — Optional Node script to regenerate `assets/map_jp.svg` and `assets/map_us.svg` from `world-atlas`, `us-atlas`, `topojson-client`, and `d3-geo`.
  - `capture_live.py` — Captures screenshots and raw WebM recordings via Playwright.
  - `render_slides.py` — Renders all 6 HTML/CSS/SVG slides to PNG via headless Chrome (uses committed `assets/` with zero npm dependency).
  - `build_audio.py` — Synthesizes `en-US-AndrewNeural` voiceover (`edge-tts`), original ambient BGM, sentence-aligned `.srt`/`.ass` subtitles, and normalized master audio (plus Scene 1 word-boundary transition timestamps).
  - `assemble_video.py` — Composites clips, full-width browser URL bars, slides, xfades, burned-in subtitles, and audio into a `1920×1080` 30fps H.264/AAC `.mp4`.

> Generated binary media (`.mp4`, `.webm`, `.wav`, `.mp3`, `.m4a`, `.work/`) are intentionally kept out of Git.

## Prerequisites

- Python 3.12+ with `playwright` and `edge-tts` (`pip install playwright edge-tts`)
- Google Chrome / Chromium
- `ffmpeg` and `ffprobe` (with `libx264`, `aac`, and `libass`)
- `fonts-noto-cjk` (or update the font name in `render_slides.py` and `build_audio.py`)
- *(Optional, only to regenerate `assets/*.svg`)* Node.js with `world-atlas`, `us-atlas`, `topojson-client`, and `d3-geo` installed in a separate deps folder

## Reproduce the Video

```bash
# 0. (Optional) Regenerate public-domain SVG maps
node docs/demo-video/scripts/gen_map_svgs.mjs \
  --deps-dir /tmp/map_deps \
  --out-dir docs/demo-video/assets

# 1. Capture live screenshots & WebM clips from production (optional if reusing committed PNGs)
python3 docs/demo-video/scripts/capture_live.py --work-dir docs/demo-video/.work

# 2. Render all 6 custom 1920x1080 slides (uses assets/*.svg and screenshots/01_intro.png)
python3 docs/demo-video/scripts/render_slides.py --work-dir docs/demo-video/.work

# 3. Synthesize narration, original ambient BGM, and SRT/ASS subtitles
python3 docs/demo-video/scripts/build_audio.py --work-dir docs/demo-video/.work

# 4. Assemble final MP4 (< 3:00)
python3 docs/demo-video/scripts/assemble_video.py \
  --work-dir docs/demo-video/.work \
  --out-mp4 docs/demo-video/.work/survive72_demo.mp4
```
