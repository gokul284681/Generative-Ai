"""
RESTROVERSE — End-to-End 18-Phase Live Browser Lifecycle Recorder
Uses system Google Chrome via Playwright (`record_video_dir`) to walk through
Phases 1-10 Customer Experience + Phases 11-18 Operations Portal cleanly,
and transcodes the recording via `imageio-ffmpeg` into H.264 MP4 deliverables:
  - public/videos/restroverse-e2e-lifecycle.mp4
  - Artifact dir copy for direct user inspection
"""
from __future__ import annotations
import glob
import os
import shutil
import subprocess
import sys
from playwright.sync_api import sync_playwright
import imageio_ffmpeg

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW_DIR = os.path.join(ROOT, "scripts", "_raw_video")
OUT_MP4 = os.path.join(ROOT, "public", "videos", "restroverse-e2e-lifecycle.mp4")
ARTIFACT_MP4 = r"C:\Users\Admin\.gemini\antigravity\brain\5cd99150-22d9-4957-99a3-5049caae4b0c\restroverse_e2e_lifecycle.mp4"
CHROME_EXE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"


def _click_text(page, pattern: str, exact: bool = False, timeout: int = 8000):
    loc = page.get_by_role("button", name=pattern, exact=exact).first
    loc.wait_for(state="visible", timeout=timeout)
    loc.scroll_into_view_if_needed()
    loc.click()


def run_recording():
    if os.path.exists(RAW_DIR):
        shutil.rmtree(RAW_DIR, ignore_errors=True)
    os.makedirs(RAW_DIR, exist_ok=True)
    os.makedirs(os.path.dirname(OUT_MP4), exist_ok=True)

    with sync_playwright() as p:
        launch_args = [
            "--enable-webgl",
            "--ignore-gpu-blocklist",
            "--autoplay-policy=no-user-gesture-required",
        ]
        browser = p.chromium.launch(
            channel="msedge" if not os.path.exists(CHROME_EXE) else None,
            executable_path=CHROME_EXE if os.path.exists(CHROME_EXE) else None,
            headless=True,
            args=launch_args,
        )
        context = browser.new_context(
            viewport={"width": 1280, "height": 720},
            record_video_dir=RAW_DIR,
            record_video_size={"width": 1280, "height": 720},
        )
        page = context.new_page()

        print("[1/8] Phase 1: Opening Chettinad Mansion Entrance...")
        page.goto("http://localhost:3000", wait_until="domcontentloaded")
        page.wait_for_timeout(3200)

        # Hover EXPLORE AS GUEST so Chef Bruno reacts
        explore_btn = page.get_by_role("button", name="Explore as Guest", exact=False).first
        explore_btn.hover()
        page.wait_for_timeout(1200)
        explore_btn.click()

        print("[2/8] Phase 2: Entering Central Mutram Courtyard & Zones...")
        page.wait_for_timeout(2400)
        try:
            page.get_by_role("button", name="Chettinad Dining Hall", exact=True).click()
            page.wait_for_timeout(1600)
        except Exception:
            pass

        print("[3/8] Phase 3: Dine-In Interactive Floor Plan & Atomic Table Hold...")
        page.get_by_role("button", name="Dine-In (Select Table)", exact=False).first.click()
        page.wait_for_timeout(1400)
        # Pick first available (enabled) table card in floor plan
        avail_tbl = page.locator("button:not([disabled])", has_text="Guests").first
        if avail_tbl.count() > 0:
            avail_tbl.click()
            page.wait_for_timeout(900)
        hold_btn = page.get_by_role("button", name="Hold Table", exact=False)
        if hold_btn.count() > 0 and hold_btn.first.is_visible():
            hold_btn.first.click()
            page.wait_for_timeout(1300)

        print("[4/8] Phase 4: Checking Takeaway & Proceeding to Menu...")
        next_menu_btn = page.get_by_role("button", name="Proceed to Food Menu", exact=False)
        if next_menu_btn.count() > 0 and next_menu_btn.first.is_visible():
            next_menu_btn.first.click()
        else:
            page.get_by_role("button", name="Browse Menu First", exact=False).first.click()
        page.wait_for_timeout(2000)

        # Briefly preview Takeaway toggle & Delivery zones then proceed to Food Menu
        tk_pill = page.get_by_role("button", name="takeaway", exact=True).first
        if tk_pill.count() > 0:
            tk_pill.click()
            page.wait_for_timeout(1200)
            dlv_tab = page.get_by_role("button", name="Delivery", exact=False).first
            if dlv_tab.count() > 0:
                dlv_tab.click()
                page.wait_for_timeout(1000)
                tk_tab = page.get_by_role("button", name="Takeaway", exact=False).first
                if tk_tab.count() > 0:
                    tk_tab.click()
                    page.wait_for_timeout(800)
            page.get_by_role("button", name="Confirm Pickup & Browse Menu", exact=False).first.click()
            page.wait_for_timeout(1200)

        print("[5/8] Phases 5 & 6: Expanded 26-Dish Animated Video Menu & Customizer...")
        video_count = page.locator("video").count()
        print(f"    Live menu <video> elements detected: {video_count}")
        # Explore Forgotten Flavours tab
        ff_tab = page.get_by_role("button", name="Forgotten Flavours", exact=True).first
        ff_tab.click()
        page.wait_for_timeout(2200)
        page.get_by_role("button", name="All", exact=True).first.click()
        page.wait_for_timeout(1400)

        # Smooth scroll through animated dish video cards
        for _ in range(3):
            page.mouse.wheel(0, 420)
            page.wait_for_timeout(900)
        page.mouse.wheel(0, -1500)
        page.wait_for_timeout(800)

        # Open Chettinad Chicken Kuzhambu modal to show Dish Detail Video + Story
        page.locator("article", has_text="Chettinad Chicken Kuzhambu").first.click()
        page.wait_for_timeout(2000)
        extra_pep = page.get_by_role("button", name="Extra Peppery", exact=True)
        if extra_pep.count() > 0:
            extra_pep.first.click()
            page.wait_for_timeout(700)
        page.get_by_role("button", name="Add to Cart", exact=False).first.click()
        page.wait_for_timeout(1500)

        print("[6/8] Phases 7 & 8: Cart Drawer, VANAKKAM10 Coupon & Guest Checkout...")
        promo_btn = page.get_by_role("button", name="VANAKKAM10", exact=False)
        if promo_btn.count() > 0:
            promo_btn.first.click()
            page.wait_for_timeout(1000)
        page.get_by_role("button", name="Proceed to Guest Checkout", exact=False).first.click()
        page.wait_for_timeout(1200)

        inputs = page.locator("form input")
        inputs.nth(0).fill("Sundaram Meenakshi")
        inputs.nth(1).fill("9876543210")
        page.wait_for_timeout(800)
        page.get_by_role("button", name="Continue to Payment", exact=False).first.click()
        page.wait_for_timeout(1400)

        print("[7/8] Phases 9 & 10: Sandbox Payment -> Order Tracking...")
        page.get_by_role("button", name="Complete Sandbox Payment", exact=False).first.click()
        page.wait_for_timeout(2800)

        print("[8/8] Phases 11-18: Unified Staff & Owner Operations Portal (/operations)...")
        page.goto("http://localhost:3000/operations", wait_until="domcontentloaded")
        page.wait_for_timeout(1500)
        page.get_by_role("button", name="Sign In to Operations", exact=False).first.click()
        page.wait_for_timeout(1800)

        # Phase 11 KDS: Advance latest order
        for action_txt in ("Start Prep", "Mark Ready", "Complete"):
            btn = page.get_by_role("button", name=action_txt, exact=False)
            if btn.count() > 0 and btn.first.is_visible():
                btn.first.click()
                page.wait_for_timeout(750)

        # Cycle across Phases 12 through 18 tabs cleanly
        for tab_label in (
            "12. Staff POS",
            "13. Tables",
            "14. Cashier Billing",
            "15. Menu Admin",
            "16. Inventory",
            "17. Workforce",
            "18. BI & AI",
        ):
            tbtn = page.get_by_role("button", name=tab_label, exact=False).first
            tbtn.click()
            page.wait_for_timeout(1200)
            if tab_label == "18. BI & AI":
                q_btn = page.get_by_role("button", name="What are today's total sales?", exact=False)
                if q_btn.count() > 0:
                    q_btn.first.click()
                    page.wait_for_timeout(1800)

        page.wait_for_timeout(1200)
        video_path = page.video.path()
        context.close()
        browser.close()

    # Convert Playwright WebM -> faststart H.264 MP4 via bundled ffmpeg
    ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
    subprocess.run(
        [
            ffmpeg_exe,
            "-y",
            "-i",
            video_path,
            "-c:v",
            "libx264",
            "-preset",
            "medium",
            "-crf",
            "23",
            "-pix_fmt",
            "yuv420p",
            "-movflags",
            "+faststart",
            OUT_MP4,
        ],
        check=True,
    )
    shutil.copy2(OUT_MP4, ARTIFACT_MP4)
    sz_mb = os.path.getsize(OUT_MP4) / (1024 * 1024)
    print(f"[DONE] Lifecycle video saved: {OUT_MP4} ({sz_mb:.2f} MB) & copied to {ARTIFACT_MP4}")


if __name__ == "__main__":
    run_recording()
