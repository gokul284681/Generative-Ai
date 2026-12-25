"""
Procedural PBR texture generator for RESTROVERSE: Authentic Chettinad Heritage Edition.
Calibrated for realistic handmade Athangudi cement-oxide tile proportions (~30cm grid),
aged Burma teakwood, smooth ivory Chunnam lime plaster, marble reception floor,
Mangalore terracotta roof tiles, and understated antique signage.
"""

from __future__ import annotations
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont


def _load_font(size: int, bold: bool = True) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = [
        "C:/Windows/Fonts/georgiab.ttf" if bold else "C:/Windows/Fonts/georgia.ttf",
        "C:/Windows/Fonts/timesbd.ttf" if bold else "C:/Windows/Fonts/times.ttf",
        "C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf",
    ]
    for path in candidates:
        try:
            return ImageFont.truetype(path, size)
        except Exception:
            pass
    return ImageFont.load_default()


def create_athangudi_tile_texture(size: int = 1024) -> Image.Image:
    """
    Authentic handmade Athangudi cement-oxide tile sheet (4x4 tiles, ~30cm per tile).
    Controlled heritage palette: muted terracotta brick, mustard ochre, deep Athangudi teal,
    charcoal oxide, and warm chalk-ivory with subtle handmade cement mottling.
    """
    tile = 256
    t_img = Image.new("RGB", (tile, tile), (234, 226, 208))  # Chalk-ivory cement
    draw = ImageDraw.Draw(t_img)

    terracotta = (146, 56, 42)
    ochre = (188, 138, 56)
    teal = (36, 84, 78)
    charcoal = (52, 44, 38)
    ivory = (236, 228, 210)

    # Crisp thin grout & understated perimeter framing
    draw.rectangle([0, 0, tile - 1, tile - 1], outline=(185, 175, 158), width=3)
    draw.rectangle([10, 10, tile - 11, tile - 11], outline=terracotta, width=8)
    draw.rectangle([22, 22, tile - 23, tile - 23], outline=charcoal, width=2)

    # Corner quarter-rosettes (interlock smoothly across tile seams)
    for cx, cy in [(0, 0), (tile, 0), (0, tile), (tile, tile)]:
        draw.ellipse([cx - 50, cy - 50, cx + 50, cy + 50], fill=teal, outline=ivory, width=2)
        draw.ellipse([cx - 28, cy - 28, cx + 28, cy + 28], fill=ochre, outline=charcoal, width=2)

    cx, cy = tile // 2, tile // 2
    # Traditional 8-point Athangudi floral diamond
    diamond = [(cx, cy - 84), (cx + 84, cy), (cx, cy + 84), (cx - 84, cy)]
    draw.polygon(diamond, fill=ivory, outline=terracotta)

    # 8-petal floral lotus motif
    for i in range(8):
        ang = i * (math.pi / 4.0)
        px = cx + math.cos(ang) * 40
        py = cy + math.sin(ang) * 40
        col = terracotta if i % 2 == 0 else teal
        draw.ellipse([px - 17, py - 17, px + 17, py + 17], fill=col, outline=ivory, width=2)

    draw.ellipse([cx - 22, cy - 22, cx + 22, cy + 22], fill=ochre, outline=charcoal, width=2)
    draw.ellipse([cx - 8, cy - 8, cx + 8, cy + 8], fill=terracotta)

    sheet = Image.new("RGB", (size, size))
    for gy in range(0, size, tile):
        for gx in range(0, size, tile):
            sheet.paste(t_img, (gx, gy))

    # Handmade cement-oxide micro-variation (matte natural stone/cement patina)
    rng = np.random.default_rng(108)
    arr = np.array(sheet, dtype=np.float32)
    mottle = rng.normal(0.0, 3.8, size=(size, size, 1))
    yy, xx = np.mgrid[0:size, 0:size]
    tile_tone = (((xx // tile) * 13 + (yy // tile) * 29) % 5 - 2) * 3.0
    arr = np.clip(arr + mottle + tile_tone[..., None], 24, 246).astype(np.uint8)
    return Image.fromarray(arr)


def create_marble_floor_texture(size: int = 512) -> Image.Image:
    """Pale ivory-cream formal marble slabs with subtle warm veining for Entrance Hall."""
    rng = np.random.default_rng(91)
    yy, xx = np.mgrid[0:size, 0:size]
    vein = np.sin(xx * 0.03 + np.sin(yy * 0.02) * 2.4) * 7.0 + rng.normal(0.0, 2.0, (size, size))
    seam = ((xx % 128) < 2) | ((yy % 128) < 2)
    seam_arr = seam.astype(np.float32) * 18.0
    arr = np.zeros((size, size, 3), dtype=np.float32)
    arr[..., 0] = np.clip(234 + vein - seam_arr, 175, 248)
    arr[..., 1] = np.clip(226 + vein * 0.9 - seam_arr, 168, 242)
    arr[..., 2] = np.clip(212 + vein * 0.8 - seam_arr, 155, 232)
    return Image.fromarray(arr.astype(np.uint8))


def create_chettinad_teak_texture(size: int = 512) -> Image.Image:
    """Aged dark Burmese teakwood with realistic fine grain."""
    rng = np.random.default_rng(21)
    yy, xx = np.mgrid[0:size, 0:size]
    plank_id = xx // 64
    plank_tone = ((plank_id * 19) % 5 - 2) * 2.5
    grain = np.sin(xx * 0.58 + np.sin(yy * 0.018) * 0.8) * 4.5 + rng.normal(0.0, 1.8, (size, size))
    seam = ((xx % 64) < 2).astype(np.float32) * 14.0
    arr = np.zeros((size, size, 3), dtype=np.float32)
    arr[..., 0] = np.clip(84 + plank_tone + grain - seam, 38, 114)
    arr[..., 1] = np.clip(48 + plank_tone * 0.5 + grain * 0.55 - seam * 0.6, 22, 68)
    arr[..., 2] = np.clip(26 + plank_tone * 0.3 + grain * 0.35 - seam * 0.4, 12, 40)
    return Image.fromarray(arr.astype(np.uint8))


def create_lime_plaster_texture(size: int = 512) -> Image.Image:
    """Smooth natural ivory & warm cream Chunnam lime plaster with subtle aged variation."""
    rng = np.random.default_rng(55)
    yy, xx = np.mgrid[0:size, 0:size]
    wash = np.sin(xx * 0.02) * np.cos(yy * 0.02) * 4.5 + rng.normal(0.0, 2.4, (size, size))
    arr = np.zeros((size, size, 3), dtype=np.float32)
    arr[..., 0] = np.clip(236 + wash, 212, 248)
    arr[..., 1] = np.clip(226 + wash * 0.9, 202, 240)
    arr[..., 2] = np.clip(206 + wash * 0.8, 182, 224)
    return Image.fromarray(arr.astype(np.uint8))


def create_terracotta_roof_texture(size: int = 512) -> Image.Image:
    """Traditional weathered clay Mangalore roof tiles."""
    rng = np.random.default_rng(77)
    yy, xx = np.mgrid[0:size, 0:size]
    rib = np.sin((xx / 32.0) * np.pi * 2.0) * 14.0
    course = ((yy % 64) < 4).astype(np.float32) * 24.0
    noise = rng.normal(0.0, 3.8, (size, size))
    arr = np.zeros((size, size, 3), dtype=np.float32)
    arr[..., 0] = np.clip(148 + rib + noise - course, 74, 188)
    arr[..., 1] = np.clip(76 + rib * 0.5 + noise * 0.6 - course * 0.6, 36, 108)
    arr[..., 2] = np.clip(52 + rib * 0.3 + noise * 0.4 - course * 0.4, 24, 78)
    return Image.fromarray(arr.astype(np.uint8))


def create_chettinad_sign_texture(width: int = 1024, height: int = 256) -> Image.Image:
    """Restrained carved Burma teak & antique brass RESTROVERSE fascia plaque."""
    img = Image.new("RGB", (width, height), (46, 26, 16))
    arr = np.array(img, dtype=np.float32)
    yy, xx = np.mgrid[0:height, 0:width]
    grain = np.sin(yy * 0.22 + np.sin(xx * 0.02) * 1.0) * 4.5
    arr[..., 0] = np.clip(58 + grain, 34, 76)
    arr[..., 1] = np.clip(33 + grain * 0.5, 18, 46)
    arr[..., 2] = np.clip(19 + grain * 0.3, 10, 28)
    img = Image.fromarray(arr.astype(np.uint8))
    draw = ImageDraw.Draw(img)

    # Restrained antique brass inlay frame
    draw.rectangle([12, 12, width - 13, height - 13], outline=(188, 152, 86), width=4)
    draw.rectangle([24, 24, width - 25, height - 25], outline=(138, 108, 58), width=2)

    title_font = _load_font(88, bold=True)
    sub_font = _load_font(22, bold=False)

    title = "RESTROVERSE"
    bbox = draw.textbbox((0, 0), title, font=title_font)
    tw = bbox[2] - bbox[0]
    tx, ty = (width - tw) // 2, 46
    draw.text((tx + 2, ty + 2), title, font=title_font, fill=(24, 12, 6))
    draw.text((tx, ty), title, font=title_font, fill=(238, 212, 158))

    sub = "CHETTINAD HERITAGE DINING  •  EST. KARAIKUDI"
    sbbox = draw.textbbox((0, 0), sub, font=sub_font)
    sw = sbbox[2] - sbbox[0]
    draw.text(((width - sw) // 2, 168), sub, font=sub_font, fill=(214, 184, 130))
    return img


def create_angavastram_texture(size: int = 512) -> Image.Image:
    """Understated ivory handloom cotton-silk Angavastram with restrained antique border."""
    rng = np.random.default_rng(64)
    yy, xx = np.mgrid[0:size, 0:size]
    weave = np.sin(xx * 0.9) * 2.5 + rng.normal(0.0, 1.8, (size, size))
    arr = np.zeros((size, size, 3), dtype=np.float32)
    arr[..., 0] = np.clip(242 + weave, 224, 252)
    arr[..., 1] = np.clip(235 + weave, 218, 246)
    arr[..., 2] = np.clip(220 + weave, 202, 234)
    img = Image.fromarray(arr.astype(np.uint8))
    draw = ImageDraw.Draw(img)

    # Restrained Chettinad terracotta & antique-brass handloom border (no loud gold/religious motifs)
    draw.rectangle([0, 0, 30, size], fill=(176, 138, 72))
    draw.rectangle([30, 0, 44, size], fill=(122, 44, 34))
    draw.rectangle([size - 30, 0, size, size], fill=(176, 138, 72))
    draw.rectangle([size - 44, 0, size - 30, size], fill=(122, 44, 34))
    draw.rectangle([0, size - 36, size, size], fill=(176, 138, 72))
    draw.rectangle([0, size - 50, size, size - 36], fill=(122, 44, 34))
    return img


def create_apron_texture(size: int = 512) -> Image.Image:
    """Refined Chettinad terracotta-maroon cotton apron with subtle antique-brass border."""
    rng = np.random.default_rng(42)
    yy, xx = np.mgrid[0:size, 0:size]
    weave = 0.022 * np.sin((xx + yy) * 1.4) + 0.010 * rng.normal(size=(size, size))
    folds = 0.035 * np.sin((xx / size) * np.pi * 6.0) * np.clip((yy / size - 0.35) * 1.5, 0, 1)
    base = np.zeros((size, size, 3), dtype=np.float32)
    base[..., 0] = np.clip(114 + (weave + folds) * 130, 74, 140)
    base[..., 1] = np.clip(38 + (weave + folds) * 50, 22, 54)
    base[..., 2] = np.clip(32 + (weave + folds) * 40, 18, 46)
    img = Image.fromarray(base.astype(np.uint8))
    draw = ImageDraw.Draw(img)

    draw.rectangle([18, 18, size - 19, size - 19], outline=(194, 158, 92), width=4)

    font_brand = _load_font(40, bold=True)
    font_sub = _load_font(18, bold=False)
    text = "RESTROVERSE"
    tb = draw.textbbox((0, 0), text, font=font_brand)
    tw = tb[2] - tb[0]
    draw.text(((size - tw) // 2, 78), text, font=font_brand, fill=(242, 222, 178))

    sub = "CHEF BRUNO  •  CHETTINAD"
    sb = draw.textbbox((0, 0), sub, font=font_sub)
    sw = sb[2] - sb[0]
    draw.text(((size - sw) // 2, 130), sub, font=font_sub, fill=(214, 184, 130))

    cx = size // 2
    draw.line([(cx - 90, 68), (cx + 90, 68)], fill=(194, 158, 92), width=2)
    draw.line([(cx - 90, 160), (cx + 90, 160)], fill=(194, 158, 92), width=2)
    draw.rectangle([96, 265, size - 96, 425], outline=(182, 146, 84), width=2)
    return img


def create_chef_fabric_texture(size: int = 256) -> Image.Image:
    rng = np.random.default_rng(9)
    yy, xx = np.mgrid[0:size, 0:size]
    weave = np.sin((xx + yy) * 1.5) * 2.5 + rng.normal(0, 1.5, (size, size))
    arr = np.zeros((size, size, 3), dtype=np.float32)
    arr[..., 0] = np.clip(246 + weave, 232, 255)
    arr[..., 1] = np.clip(243 + weave, 228, 252)
    arr[..., 2] = np.clip(236 + weave, 220, 246)
    return Image.fromarray(arr.astype(np.uint8))


def create_skin_texture(size: int = 256) -> Image.Image:
    arr = np.zeros((size, size, 3), dtype=np.float32)
    arr[..., 0] = 240
    arr[..., 1] = 192
    arr[..., 2] = 158
    yy, xx = np.mgrid[0:size, 0:size]
    for cx in [int(size * 0.36), int(size * 0.64)]:
        cy = int(size * 0.52)
        d2 = ((xx - cx) / (size * 0.13)) ** 2 + ((yy - cy) / (size * 0.11)) ** 2
        blush = np.exp(-d2 * 1.5)
        arr[..., 0] = np.clip(arr[..., 0] + blush * 8, 0, 255)
        arr[..., 1] = np.clip(arr[..., 1] - blush * 15, 0, 255)
        arr[..., 2] = np.clip(arr[..., 2] - blush * 11, 0, 255)
    return Image.fromarray(arr.astype(np.uint8))


def create_eye_texture(size: int = 256) -> Image.Image:
    img = Image.new("RGB", (size, size), (250, 248, 245))
    draw = ImageDraw.Draw(img)
    cx, cy = size // 2, size // 2
    r_limbal = int(size * 0.38)
    r_iris = int(size * 0.35)
    r_mid = int(size * 0.27)
    r_pupil = int(size * 0.17)
    draw.ellipse([cx - r_limbal, cy - r_limbal, cx + r_limbal, cy + r_limbal], fill=(38, 24, 16))
    draw.ellipse([cx - r_iris, cy - r_iris, cx + r_iris, cy + r_iris], fill=(116, 70, 32))
    draw.ellipse([cx - r_mid, cy - r_mid, cx + r_mid, cy + r_mid], fill=(158, 102, 46))
    draw.ellipse([cx - r_pupil, cy - r_pupil, cx + r_pupil, cy + r_pupil], fill=(12, 10, 14))
    draw.ellipse([cx - 28, cy - 30, cx - 6, cy - 8], fill=(255, 255, 255))
    draw.ellipse([cx + 14, cy + 14, cx + 24, cy + 24], fill=(255, 250, 240))
    return img


def create_menu_board_texture(width: int = 384, height: int = 512) -> Image.Image:
    """Restrained Burma teak & ivory heritage welcome board."""
    img = Image.new("RGB", (width, height), (42, 24, 15))
    draw = ImageDraw.Draw(img)
    draw.rectangle([14, 14, width - 15, height - 15], outline=(188, 152, 86), width=4)
    f_head = _load_font(32, bold=True)
    f_body = _load_font(20, bold=False)

    lines = [
        ("RESTROVERSE", f_head, (238, 212, 158), 54),
        ("CHETTINAD MANSION", f_body, (214, 184, 130), 104),
        ("----------------", f_body, (152, 122, 72), 146),
        ("Heritage Dining", f_body, (240, 232, 218), 198),
        ("Athangudi Courtyard", f_body, (240, 232, 218), 240),
        ("Karaikudi Hospitality", f_body, (240, 232, 218), 282),
        ("----------------", f_body, (152, 122, 72), 334),
        ("VANAKKAM", f_body, (238, 212, 158), 388),
        ("GUESTS WELCOME", f_body, (214, 184, 130), 426),
    ]
    for txt, font, col, y in lines:
        bb = draw.textbbox((0, 0), txt, font=font)
        tw = bb[2] - bb[0]
        draw.text(((width - tw) // 2, y), txt, font=font, fill=col)
    return img
