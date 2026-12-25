"""
RESTROVERSE — Batch Builder for All 26 Original Dish Posters & Animated MP4 Videos
Applies curated smart-crops & cohesive warm Chettinad color grading to all 26
distinct photographs, saves sharp 640x480 PNG posters (`public/images/menu/<id>.png`),
and encodes seamless 3-second (512x384 H.264 MP4) culinary motion clips
(`public/videos/menu/<id>.mp4`).
"""
from __future__ import annotations
import os
import sys
import tempfile
from PIL import Image, ImageEnhance

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
from generate_dish_videos import compile_dish_assets, COOL_OR_DRY_IDS

ART = r"C:\Users\Admin\.gemini\antigravity\brain\5cd99150-22d9-4957-99a3-5049caae4b0c"
DL = os.path.join(ROOT, "scripts", "_dish_masters")

# Exact per-dish source map + optional fractional crop box (left, top, right, bottom)
# and warm color/contrast boost factor for non-studio shots
SOURCES = {
    "chettinad-chicken": (os.path.join(ART, "chettinad_chicken_1796908307860.jpg"), None, False),
    "chicken-chukka": (os.path.join(ART, "pepper_chicken_1796908348412.jpg"), None, False),
    "nattu-kozhi-kuzhambu": (os.path.join(DL, "nattu-kozhi-kuzhambu.jpg"), (0.14, 0.06, 0.94, 0.90), True),
    "mutton-chukka": (os.path.join(ART, "chettinad_mutton_chukka_1796914052597.jpg"), None, False),
    "mutton-uppu-kari": (os.path.join(DL, "mutton-uppu-kari.jpg"), (0.04, 0.08, 0.96, 0.92), True),
    "mutton-kola-urundai": (os.path.join(ART, "mutton_kola_urundai_1796913978361.jpg"), None, False),
    "chettinad-fish-curry": (os.path.join(ART, "fish_curry_1796913976963.jpg"), None, False),
    "nandu-kuzhambu": (os.path.join(ART, "nandu_kuzhambu_1796913985736.jpg"), None, False),
    "saiva-virundhu": (os.path.join(DL, "saiva-virundhu.jpg"), (0.02, 0.14, 0.98, 0.94), True),
    "aachiyar-nonveg-virundhu": (os.path.join(DL, "aachiyar-nonveg-virundhu.jpg"), None, True),
    "kathirikai-kara-kuzhambu": (os.path.join(DL, "kathirikai-kara-kuzhambu.jpg"), (0.16, 0.10, 0.85, 0.85), True),
    "avial-kootu-platter": (os.path.join(DL, "avial-kootu-platter.jpg"), (0.16, 0.12, 0.84, 0.88), True),
    "chettinad-veg-kurma": (os.path.join(ART, "veg_roast_1796908356148.jpg"), None, False),
    "mappillai-samba-meal": (os.path.join(DL, "mappillai-samba-meal.jpg"), (0.0, 0.15, 1.0, 0.90), True),
    "ragi-kambu-koozh": (os.path.join(DL, "ragi-kambu-koozh.jpg"), (0.0, 0.05, 1.0, 0.95), False),
    "ulundhu-kali": (os.path.join(DL, "ulundhu-kali.jpg"), (0.04, 0.02, 0.96, 0.98), True),
    "kandarappam-seeyam": (os.path.join(DL, "kandarappam-seeyam.jpg"), (0.14, 0.10, 0.86, 0.90), True),
    "kal-dosai": (os.path.join(ART, "breads_1796908347838.jpg"), (0.18, 0.34, 0.84, 0.94), False),
    "idiyappam-ven-pongal": (os.path.join(DL, "idiyappam-ven-pongal.jpg"), (0.12, 0.03, 0.88, 0.96), True),
    "seeraga-samba-biryani": (os.path.join(DL, "seeraga-samba-biryani.jpg"), (0.03, 0.08, 0.97, 0.88), True),
    "variety-rice-trio": (os.path.join(DL, "variety-rice-trio.jpg"), (0.12, 0.08, 0.88, 0.92), True),
    "kai-murukku-adhirasam": (os.path.join(DL, "kai-murukku-adhirasam.jpg"), None, True),
    "kavuni-arisi": (os.path.join(DL, "kavuni-arisi.png"), None, False),
    "brass-filter-coffee": (os.path.join(DL, "brass-filter-coffee.png"), None, False),
    "sukku-malli-coffee": (os.path.join(DL, "sukku-malli-coffee.jpg"), (0.12, 0.05, 0.88, 0.92), True),
    "aadi-maavadu-special": (os.path.join(DL, "aadi-maavadu-special.jpg"), (0.12, 0.15, 0.86, 0.94), True),
}


def _prep_image(src_path: str, crop_box, warm_grade: bool, tmp_dir: str, dish_id: str) -> str:
    img = Image.open(src_path).convert("RGB")
    if crop_box is not None:
        w, h = img.size
        img = img.crop((int(w * crop_box[0]), int(h * crop_box[1]), int(w * crop_box[2]), int(h * crop_box[3])))
    if warm_grade:
        img = ImageEnhance.Color(img).enhance(1.12)
        img = ImageEnhance.Contrast(img).enhance(1.08)
        img = ImageEnhance.Sharpness(img).enhance(1.10)
    out_tmp = os.path.join(tmp_dir, f"{dish_id}_prepped.png")
    img.save(out_tmp)
    return out_tmp


def main():
    print(f"Building posters + animated MP4 videos for all {len(SOURCES)} Chettinad dishes...")
    with tempfile.TemporaryDirectory() as tmp:
        for i, (dish_id, (src, crop, warm)) in enumerate(SOURCES.items(), 1):
            if not os.path.exists(src):
                raise FileNotFoundError(f"Missing source for {dish_id}: {src}")
            prepped = _prep_image(src, crop, warm, tmp, dish_id)
            p, v = compile_dish_assets(dish_id, prepped, hot_steam=(dish_id not in COOL_OR_DRY_IDS))
            print(f"[{i:02d}/{len(SOURCES)}] {dish_id:26s} poster={os.path.getsize(p)//1024:3d}KB  video={os.path.getsize(v)//1024:3d}KB")


if __name__ == "__main__":
    main()
