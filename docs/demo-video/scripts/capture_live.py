#!/usr/bin/env python3
"""Capture live 1280x720@1.5x (1920x1080 PNG) screenshots and WebM video clips from Survive72."""

import argparse
import json
import pathlib
import time
from playwright.sync_api import sync_playwright

DEMO_DIR = pathlib.Path(__file__).resolve().parents[1]
DEFAULT_BASE_URL = "https://survive72.amplify.app"
DEFAULT_SHARE_URL = "https://survive72.amplify.app/share/b274d0d8-9daf-4a4c-b1ae-6fea9aa50225"
DEFAULT_WORK_DIR = DEMO_DIR / ".work"
SHOTS_DIR = DEMO_DIR / "screenshots"

VIEWPORT = {"width": 1280, "height": 720}
VIDEO_SIZE = {"width": 1280, "height": 720}
SCALE = 1.5  # 1280x720 * 1.5 = 1920x1080 crisp screenshots


def smooth_scroll_to(page, y: int, duration_ms: int = 700):
    page.evaluate(
        """async ([targetY, dur]) => {
            const startY = window.scrollY;
            const delta = targetY - startY;
            const start = performance.now();
            await new Promise(resolve => {
                function step(now) {
                    const t = Math.min(1, (now - start) / dur);
                    const eased = t < 0.5 ? 2*t*t : 1 - Math.pow(-2*t + 2, 2)/2;
                    window.scrollTo(0, startY + delta * eased);
                    if (t < 1) requestAnimationFrame(step);
                    else resolve();
                }
                requestAnimationFrame(step);
            });
        }""",
        [y, duration_ms],
    )


def smooth_scroll_into_view(page, selector: str, offset: int = -72, duration_ms: int = 650):
    target_y = page.evaluate(
        """([sel, off]) => {
            const el = document.querySelector(sel);
            if (!el) return null;
            const rect = el.getBoundingClientRect();
            return Math.max(0, Math.round(rect.top + window.scrollY + off));
        }""",
        [selector, offset],
    )
    if target_y is not None:
        smooth_scroll_to(page, target_y, duration_ms)


def mark(marks: dict, key: str, t0: float):
    val = round(time.monotonic() - t0, 3)
    marks[key] = val
    print(f"[MARK] {key}: {val:.2f}s", flush=True)


def run(base_url: str, share_url: str, work_dir: pathlib.Path, chrome_path: str | None):
    video_dir = work_dir / "raw_video"
    SHOTS_DIR.mkdir(parents=True, exist_ok=True)
    video_dir.mkdir(parents=True, exist_ok=True)

    marks = {}
    launch_kwargs = {"headless": True, "args": ["--disable-dev-shm-usage", "--no-sandbox"]}
    if chrome_path:
        launch_kwargs["executable_path"] = chrome_path

    with sync_playwright() as p:
        browser = p.chromium.launch(**launch_kwargs)

        # ---- Main flow (1 continuous recording to conserve area-lookup quota) ----
        ctx = browser.new_context(
            viewport=VIEWPORT,
            device_scale_factor=SCALE,
            locale="en-US",
            record_video_dir=str(video_dir),
            record_video_size=VIDEO_SIZE,
        )
        page = ctx.new_page()
        page.set_default_timeout(20000)

        t0 = time.monotonic()
        mark(marks, "run_start", t0)

        # Scene 1: Intro
        print("Opening production Intro...", flush=True)
        page.goto(base_url, wait_until="networkidle", timeout=30000)
        page.locator("#view-intro").wait_for(state="visible", timeout=20000)
        intro_text = page.locator("#intro-start-btn").text_content() or ""
        if "スタート" in intro_text:
            page.click("#lang-toggle-btn")
            page.wait_for_timeout(300)
        mark(marks, "scene1_intro_start", t0)
        page.wait_for_timeout(1200)
        page.screenshot(path=str(SHOTS_DIR / "01_intro.png"))
        page.wait_for_timeout(2200)
        mark(marks, "scene1_intro_end", t0)

        # Scene 2: Setup -> Zero-PII Guard -> Live Lookup (Chofu) -> US Preset (Seattle) -> Starter Kit
        mark(marks, "scene2_start", t0)
        page.click("#intro-start-btn")
        page.locator("#view-setup").wait_for(state="visible")
        page.wait_for_timeout(900)

        area_input = page.locator("#area-input")
        area_input.click()
        area_input.fill("")
        page.wait_for_timeout(250)
        area_input.type("182-0026 Chofu 1-2-3", delay=60)
        page.locator("#pii-guard-notice").wait_for(state="visible", timeout=5000)
        page.wait_for_timeout(900)
        page.screenshot(path=str(SHOTS_DIR / "02_pii_guard_chofu.png"))
        page.wait_for_timeout(1000)

        page.click("#area-lookup-btn")
        page.wait_for_timeout(400)
        try:
            page.locator("#area-loading-overlay").wait_for(state="hidden", timeout=25000)
        except Exception:
            pass
        page.wait_for_timeout(1200)
        page.screenshot(path=str(SHOTS_DIR / "03_chofu_nankai_lookup.png"))
        page.wait_for_timeout(1200)

        page.click("#preset-btn-98109")
        try:
            page.locator("#area-loading-overlay").wait_for(state="hidden", timeout=20000)
        except Exception:
            pass
        page.locator("#scenario-btn-cascadia_csz").wait_for(state="visible", timeout=10000)
        page.wait_for_timeout(1500)
        page.screenshot(path=str(SHOTS_DIR / "04_seattle_cascadia.png"))
        page.wait_for_timeout(1200)

        page.click("#preset-btn-182-0026")
        try:
            page.locator("#area-loading-overlay").wait_for(state="hidden", timeout=20000)
        except Exception:
            pass
        page.locator("#scenario-btn-nankai_trough").wait_for(state="visible", timeout=10000)
        page.wait_for_timeout(600)

        smooth_scroll_into_view(page, "#deck-grid", offset=-120, duration_ms=1100)
        page.wait_for_timeout(1000)
        page.screenshot(path=str(SHOTS_DIR / "05_setup_starter_kit.png"))
        page.wait_for_timeout(1200)
        mark(marks, "scene2_end", t0)

        # Scene 3: Play starter kit -> Official disaster dispatches -> Hour 36 failure
        mark(marks, "scene3_start", t0)
        smooth_scroll_into_view(page, "#start-challenge-btn", offset=-420, duration_ms=500)
        page.wait_for_timeout(400)
        page.click("#start-challenge-btn")
        page.wait_for_url("**/play", timeout=15000)
        page.locator('[data-testid="gauge-sanitation"]').wait_for(state="visible")
        smooth_scroll_to(page, 0, 250)
        page.wait_for_timeout(1200)

        page.click("#choice-B")
        page.wait_for_timeout(450)
        page.click("#confirm-choice-btn")
        page.locator("#timeline-event-card").wait_for(state="visible")
        page.wait_for_timeout(1400)
        page.click("#timeline-next-btn")
        page.wait_for_timeout(1600)
        page.screenshot(path=str(SHOTS_DIR / "06_play_disaster_dispatch.png"))
        page.click("#timeline-next-btn")
        page.wait_for_timeout(1500)
        page.click("#timeline-next-btn")
        page.wait_for_timeout(1200)
        page.click("#timeline-skip-btn")
        page.wait_for_timeout(600)

        page.click("#choice-B")
        page.wait_for_timeout(350)
        page.click("#confirm-choice-btn")
        page.locator("#timeline-event-card").wait_for(state="visible")
        page.wait_for_timeout(1300)
        page.click("#timeline-next-btn")
        page.wait_for_timeout(1200)
        page.click("#timeline-skip-btn")
        page.wait_for_timeout(600)

        page.click("#choice-B")
        page.wait_for_timeout(350)
        page.click("#confirm-choice-btn")
        page.locator("#timeline-event-card").wait_for(state="visible")
        for _ in range(7):
            if page.locator("#outcome-failure-card").is_visible():
                break
            page.wait_for_timeout(700)
            if page.locator("#timeline-next-btn").is_visible():
                page.click("#timeline-next-btn")
        page.locator("#outcome-failure-card").wait_for(state="visible", timeout=10000)
        page.wait_for_timeout(800)
        smooth_scroll_to(page, 0, 400)
        page.wait_for_timeout(600)
        smooth_scroll_into_view(page, "#outcome-failure-card", offset=-88, duration_ms=500)
        page.wait_for_timeout(1500)
        page.screenshot(path=str(SHOTS_DIR / "07_play_hour36_failure.png"))
        page.wait_for_timeout(1500)
        mark(marks, "scene3_end", t0)

        # Scene 4: Fix shortfalls -> upgrade 8 cards -> Turns 1-6 montage -> RANK S
        mark(marks, "scene4_start", t0)
        page.click("#fix-and-retry-btn")
        page.locator("#view-setup").wait_for(state="visible", timeout=15000)
        page.locator("#deck-grid").wait_for(state="visible")
        smooth_scroll_into_view(page, "#deck-grid", offset=-90, duration_ms=600)
        page.wait_for_timeout(1100)
        page.screenshot(path=str(SHOTS_DIR / "08_setup_shortfalls_highlighted.png"))
        page.wait_for_timeout(700)

        for sel in [
            "#stock-water-36",
            "#stock-foodMeals-36",
            "#stock-toiletUses-50",
            "#stock-diapers-25",
            "#stock-batteryCap-2",
        ]:
            page.click(sel)
            page.wait_for_timeout(240)
        if not page.locator("#chk-has-light").is_checked():
            page.check("#chk-has-light")
            page.wait_for_timeout(220)
        for sel in [
            "#stock-gasCans-6",
            "#stock-warmthLevel-3",
            "#stock-neighborLevel-3",
        ]:
            page.click(sel)
            page.wait_for_timeout(240)
        page.wait_for_timeout(400)
        smooth_scroll_into_view(page, "#start-challenge-btn", offset=-420, duration_ms=400)
        page.click("#start-challenge-btn")
        page.wait_for_url("**/play", timeout=15000)
        page.wait_for_timeout(500)

        for _ in range(6):
            page.locator("#choice-A").wait_for(state="visible", timeout=10000)
            page.click("#choice-A")
            page.wait_for_timeout(220)
            page.click("#confirm-choice-btn")
            page.wait_for_timeout(450)
            if page.locator("#timeline-skip-btn").is_visible():
                page.click("#timeline-skip-btn")
            page.wait_for_timeout(320)

        page.locator("#outcome-victory-card").wait_for(state="visible", timeout=12000)
        smooth_scroll_to(page, 0, 300)
        page.wait_for_timeout(1400)
        page.screenshot(path=str(SHOTS_DIR / "09_play_rank_s_victory.png"))
        page.wait_for_timeout(1600)
        mark(marks, "scene4_end", t0)

        # Scene 5a: Action Plan checklists & car tips
        mark(marks, "scene5a_start", t0)
        page.click("#open-plan-btn")
        page.wait_for_url("**/plan", timeout=15000)
        page.wait_for_timeout(900)
        smooth_scroll_into_view(page, "#supplemental-list", offset=-90, duration_ms=900)
        page.wait_for_timeout(1000)
        page.check("#supp-water_bag")
        page.check("#supp-radio")
        page.wait_for_timeout(600)
        smooth_scroll_into_view(page, "#car-tips-panel", offset=-110, duration_ms=700)
        page.wait_for_timeout(1200)
        page.screenshot(path=str(SHOTS_DIR / "10_plan_checklists_car.png"))
        page.wait_for_timeout(1000)
        mark(marks, "scene5a_end", t0)

        # Scene 5c: Browser-only Fridge Card
        mark(marks, "scene5c_start", t0)
        smooth_scroll_into_view(page, "#zero-server-badge", offset=-80, duration_ms=800)
        page.wait_for_timeout(700)
        page.fill("#local-meeting-place-input", "Chofu Daiichi Elem. School East Gate")
        page.wait_for_timeout(300)
        page.fill("#local-phone-input", "090-0000-0123 (local demo)")
        page.wait_for_timeout(300)
        page.fill("#local-allergies-input", "Egg allergy · Spare inhaler")
        page.wait_for_timeout(500)
        smooth_scroll_into_view(page, "#printable-fridge-card", offset=-88, duration_ms=800)
        page.wait_for_timeout(1400)
        page.screenshot(path=str(SHOTS_DIR / "12_plan_fridge_card.png"))
        page.wait_for_timeout(1600)
        mark(marks, "scene5c_end", t0)

        main_video_path = page.video.path()
        ctx.close()

        # ---- Separate anonymous context for live RLS Neighbor Share URL ----
        share_ctx = browser.new_context(
            viewport=VIEWPORT,
            device_scale_factor=SCALE,
            locale="en-US",
            record_video_dir=str(video_dir),
            record_video_size=VIDEO_SIZE,
        )
        sp = share_ctx.new_page()
        st0 = time.monotonic()
        print(f"Opening live Share URL: {share_url}", flush=True)
        sp.goto(share_url, wait_until="networkidle", timeout=30000)
        sp.locator("#share-buddy-card").wait_for(state="visible", timeout=25000)
        assert sp.locator("#share-not-found").count() == 0, "Share link returned not found!"
        sp.wait_for_timeout(1800)
        sp.screenshot(path=str(SHOTS_DIR / "11_live_rls_share.png"))
        max_scroll = sp.evaluate("() => Math.max(0, document.body.scrollHeight - window.innerHeight)")
        if max_scroll > 20:
            smooth_scroll_to(sp, max_scroll, 1400)
            sp.wait_for_timeout(1400)
            smooth_scroll_to(sp, 0, 1000)
        sp.wait_for_timeout(1800)
        share_video_path = sp.video.path()
        share_duration = round(time.monotonic() - st0, 3)
        share_ctx.close()
        browser.close()

    meta = {
        "marks": marks,
        "main_video": str(main_video_path),
        "share_video": str(share_video_path),
        "share_duration": share_duration,
    }
    (work_dir / "timestamps.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")
    print(f"Wrote {work_dir / 'timestamps.json'}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", default=DEFAULT_BASE_URL)
    parser.add_argument("--share-url", default=DEFAULT_SHARE_URL)
    parser.add_argument("--work-dir", type=pathlib.Path, default=DEFAULT_WORK_DIR)
    parser.add_argument("--chrome-path", default="/usr/bin/google-chrome")
    args = parser.parse_args()
    chrome = args.chrome_path if pathlib.Path(args.chrome_path).exists() else None
    run(args.base_url, args.share_url, args.work_dir.resolve(), chrome)


if __name__ == "__main__":
    main()
