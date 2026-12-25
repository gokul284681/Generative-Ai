"""
RESTROVERSE — Original Dish Image & Animated Culinary Video Compiler
Converts original dish photographs into:
  1. Optimized 640x480 poster images (`public/images/menu/<dish_id>.png`)
  2. Seamless 4-second (96 frames @ 24fps, 480x360 H.264 MP4) animated menu videos
     (`public/videos/menu/<dish_id>.mp4`) featuring smooth breathing camera zoom,
     warm sunlight leaf-dapple shimmer, and rising culinary steam for hot dishes.
"""
from __future__ import annotations
import math
import os
import sys
import numpy as np
from PIL import Image
import imageio.v2 as imageio

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG_OUT_DIR = os.path.join(ROOT_DIR, "public", "images", "menu")
VID_OUT_DIR = os.path.join(ROOT_DIR, "public", "videos", "menu")
os.makedirs(IMG_OUT_DIR, exist_ok=True)
os.makedirs(VID_OUT_DIR, exist_ok=True)

COOL_OR_DRY_IDS = {
    "mutton-kola-urundai",
    "ragi-kambu-koozh",
    "kandarappam-seeyam",
    "kai-murukku-adhirasam",
    "kavuni-arisi",
    "aadi-maavadu-special",
}


def _center_crop_resize(img: Image.Image, target_w: int, target_h: int) -> Image.Image:
    w, h = img.size
    target_ratio = target_w / target_h
    cur_ratio = w / h
    if cur_ratio > target_ratio:
        new_w = int(h * target_ratio)
        left = (w - new_w) // 2
        img = img.crop((left, 0, left + new_w, h))
    else:
        new_h = int(w / target_ratio)
        top = (h - new_h) // 2
        img = img.crop((0, top, w, top + new_h))
    return img.resize((target_w, target_h), Image.Resampling.LANCZOS)


def compile_dish_assets(dish_id: str, src_image_path: str, hot_steam: bool = True) -> tuple[str, str]:
    img = Image.open(src_image_path).convert("RGB")

    # 1. Save sharp 640x480 poster PNG
    poster_img = _center_crop_resize(img, 640, 480)
    poster_path = os.path.join(IMG_OUT_DIR, f"{dish_id}.png")
    poster_img.save(poster_path, format="PNG", optimize=True)

    # 2. Prepare high-res oversampled canvas for smooth bilinear sub-pixel zoom/pan (512x384 divisible by 16!)
    hi_w, hi_h = 576, 432
    vid_w, vid_h = 512, 384
    base_hi = np.asarray(_center_crop_resize(img, hi_w, hi_h), dtype=np.float32)

    # Precompute spatial grids in target resolution for steam & sunlight sheen
    yy, xx = np.mgrid[0:vid_h, 0:vid_w].astype(np.float32)
    nx = xx / vid_w
    ny = yy / vid_h
    cx_dist = ((nx - 0.5) * 2.0) ** 2 + ((ny - 0.48) * 2.0) ** 2
    vignette = np.clip(1.0 - 0.14 * cx_dist, 0.78, 1.0)[..., None]

    # Rising steam plumes mask (seeded per dish)
    rng = np.random.default_rng(abs(hash(dish_id)) % (2**31))
    puffs = []
    for _ in range(7):
        puffs.append(
            (
                rng.uniform(0.28, 0.72),  # x0
                rng.uniform(0.0, 1.0),    # phase
                rng.uniform(0.08, 0.14),  # sx
                rng.uniform(0.14, 0.22),  # sy
                rng.uniform(1.0, 2.0),    # freq
            )
        )

    vid_path = os.path.join(VID_OUT_DIR, f"{dish_id}.mp4")
    fps = 24
    total_frames = 72  # 3.0 seconds seamless loop

    writer = imageio.get_writer(
        vid_path,
        fps=fps,
        codec="libx264",
        pixelformat="yuv420p",
        macro_block_size=16,
        ffmpeg_params=["-crf", "24", "-preset", "fast", "-movflags", "+faststart"],
    )

    try:
        for f_idx in range(total_frames):
            t = f_idx / total_frames  # 0 .. <1 periodic
            ang = 2.0 * math.pi * t

            # Seamless zoom 1.00 -> 1.06 -> 1.00 and gentle elliptical pan
            zoom = 1.0 + 0.055 * (0.5 - 0.5 * math.cos(ang))
            pan_x = (hi_w - vid_w / zoom) * (0.5 + 0.30 * math.sin(ang))
            pan_y = (hi_h - vid_h / zoom) * (0.5 + 0.25 * math.cos(ang) - 0.25)

            crop_w = vid_w / zoom
            crop_h = vid_h / zoom
            x0 = max(0.0, min(hi_w - crop_w - 1.0, pan_x))
            y0 = max(0.0, min(hi_h - crop_h - 1.0, pan_y))

            # Vectorized bilinear resize crop
            xs = x0 + (xx / (vid_w - 1)) * crop_w
            ys = y0 + (yy / (vid_h - 1)) * crop_h
            xi = np.floor(xs).astype(np.int32)
            yi = np.floor(ys).astype(np.int32)
            fx = (xs - xi)[..., None]
            fy = (ys - yi)[..., None]

            c00 = base_hi[yi, xi]
            c10 = base_hi[yi, np.minimum(xi + 1, hi_w - 1)]
            c01 = base_hi[np.minimum(yi + 1, hi_h - 1), xi]
            c11 = base_hi[np.minimum(yi + 1, hi_h - 1), np.minimum(xi + 1, hi_w - 1)]
            frame = (c00 * (1 - fx) + c10 * fx) * (1 - fy) + (c01 * (1 - fx) + c11 * fx) * fy

            # Warm Chettinad sunlight breeze shimmer across dish spices / gloss
            sun_wave = 0.5 + 0.5 * np.sin(ang + nx * 3.8 + ny * 2.2)
            warmth = 1.0 + 0.045 * np.sin(ang + nx * 3.1)[..., None]
            frame = frame * vignette
            frame[..., 0] *= warmth[..., 0]
            frame[..., 1] *= (1.0 + 0.02 * sun_wave)

            if hot_steam:
                steam_acc = np.zeros((vid_h, vid_w), dtype=np.float32)
                for px, pphase, sx, sy, freq in puffs:
                    pt = (t + pphase) % 1.0
                    cy = 0.68 - pt * 0.65
                    cx = px + 0.035 * math.sin(2.0 * math.pi * pt * freq + pphase * 6.28)
                    fade = math.sin(math.pi * pt) ** 1.35
                    g = np.exp(-(((nx - cx) / sx) ** 2 + ((ny - cy) / sy) ** 2))
                    steam_acc += g * fade * 0.22
                steam_mask = np.clip(steam_acc, 0.0, 0.26)[..., None]
                # Warm creamy culinary vapor tint
                vapor_color = np.array([250.0, 244.0, 232.0], dtype=np.float32)
                frame = frame * (1.0 - steam_mask) + vapor_color * steam_mask

            writer.append_data(np.clip(frame, 0, 255).astype(np.uint8))
    finally:
        writer.close()

    return poster_path, vid_path


if __name__ == "__main__":
    # Usage: python generate_dish_videos.py <dish_id> <src_image_path>
    if len(sys.argv) >= 3:
        d_id = sys.argv[1]
        src = sys.argv[2]
        p, v = compile_dish_assets(d_id, src, hot_steam=(d_id not in COOL_OR_DRY_IDS))
        print(f"OK {d_id}: poster={os.path.getsize(p)//1024}KB video={os.path.getsize(v)//1024}KB")
