"""
Builds THE GRAND CHETTINAD MANSION (`public/models/grand-restroverse.glb`):
1. Street-facing Chunnam lime-plastered facade (Mugappu)
2. Raised granite plinth & shaded Thinnai verandah with seating ledges
3. Main carved Burma teakwood double doors (EntranceDoor_L / EntranceDoor_R)
4. Formal Marble Reception & Entrance Hall + Heritage Takeaway Counter
5. Sunken Open-to-Sky Mutram Courtyard with visible 30cm Athangudi tiles & Pluvarium drain
6. Colonnaded Circulation & Interior Chettinad Dining Hall (multiple teak tables & brass vessels)
7. Sunlit Second Courtyard beyond the rear Burma teak colonnade.
"""

from __future__ import annotations
import math
from typing import List, Tuple
import numpy as np
from gltf_builder import GLTFBuilder, euler_to_quat
from mesh_utils import (
    compute_smooth_normals,
    make_arch_frame,
    make_box,
    make_capsule_limb,
    make_cylinder,
    make_lathe,
    make_uv_sphere,
    merge_meshes,
    transform_mesh,
)
from textures import (
    create_athangudi_tile_texture,
    create_chettinad_sign_texture,
    create_chettinad_teak_texture,
    create_lime_plaster_texture,
    create_marble_floor_texture,
    create_menu_board_texture,
    create_terracotta_roof_texture,
)


def _add_node_with_parts(
    b: GLTFBuilder,
    name: str,
    parts_with_mats: List[Tuple[Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray], int]],
    parent: int,
    translation: Tuple[float, float, float] = (0.0, 0.0, 0.0),
    rotation: Tuple[float, float, float] = (0.0, 0.0, 0.0),
) -> int:
    prims = [b.create_primitive(v, n, idx, mat, uvs=uv) for (v, n, idx, uv), mat in parts_with_mats]
    m_idx = b.add_mesh(f"{name}Mesh", prims)
    return b.add_node(name, translation=list(translation), rotation=euler_to_quat(*rotation), mesh=m_idx, parent=parent)


def _make_sloped_roof_slab(
    width: float,
    depth: float,
    thickness: float,
    tilt_x: float,
    center: Tuple[float, float, float],
):
    box = make_box((width, thickness, depth), (0, 0, 0), uv_scale=(0.45, 0.45))
    v, n = transform_mesh(box[0], box[1], translate=center, rotate_xyz=(tilt_x, 0.0, 0.0))
    return v, n, box[2], box[3]


def _make_chettinad_teak_pillar(x: float, base_y: float, z: float, height: float = 3.35):
    granite_base = merge_meshes([
        make_box((0.44, 0.22, 0.44), (x, base_y + 0.11, z)),
        make_box((0.34, 0.14, 0.34), (x, base_y + 0.29, z)),
    ])
    shaft_h = height - 0.56
    pillar_profile = [
        (0.0, 0.0),
        (0.15, 0.0),
        (0.15, 0.18),
        (0.10, 0.28),
        (0.128, 0.44),
        (0.098, 0.58),
        (0.092, shaft_h * 0.48),
        (0.114, shaft_h * 0.52),
        (0.090, shaft_h * 0.56),
        (0.086, shaft_h - 0.28),
        (0.125, shaft_h - 0.16),
        (0.108, shaft_h - 0.07),
        (0.155, shaft_h),
        (0.0, shaft_h),
    ]
    teak_shaft = make_lathe(pillar_profile, sectors=20, center=(x, base_y + 0.36, z))
    corbel = merge_meshes([
        make_box((0.66, 0.18, 0.24), (x, base_y + height - 0.10, z)),
        make_box((0.24, 0.18, 0.46), (x, base_y + height - 0.10, z)),
    ])
    return granite_base, merge_meshes([teak_shaft, corbel])


def _make_brass_lamp(x: float, y: float, z: float, scale: float = 1.0):
    profile = [
        (0.0, 0.0),
        (0.16 * scale, 0.0),
        (0.14 * scale, 0.04 * scale),
        (0.042 * scale, 0.12 * scale),
        (0.025 * scale, 0.48 * scale),
        (0.048 * scale, 0.54 * scale),
        (0.022 * scale, 0.60 * scale),
        (0.022 * scale, 0.96 * scale),
        (0.13 * scale, 1.02 * scale),
        (0.145 * scale, 1.07 * scale),
        (0.036 * scale, 1.05 * scale),
        (0.026 * scale, 1.22 * scale),
        (0.048 * scale, 1.28 * scale),
        (0.0, 1.38 * scale),
    ]
    brass_body = make_lathe(profile, sectors=16, center=(x, y, z))
    flame = make_uv_sphere(radius=0.024 * scale, rings=8, sectors=10, scale=(0.8, 1.55, 0.8), center=(x, y + 1.11 * scale, z))
    return brass_body, flame


def _make_dining_table_set(x: float, base_y: float, z: float):
    teak = [
        make_box((1.48, 0.07, 0.90), (x, base_y + 0.75, z)),
        make_cylinder(0.04, 0.032, 0.75, sectors=10, center=(x - 0.62, base_y, z - 0.35)),
        make_cylinder(0.04, 0.032, 0.75, sectors=10, center=(x + 0.62, base_y, z - 0.35)),
        make_cylinder(0.04, 0.032, 0.75, sectors=10, center=(x - 0.62, base_y, z + 0.35)),
        make_cylinder(0.04, 0.032, 0.75, sectors=10, center=(x + 0.62, base_y, z + 0.35)),
    ]
    for cx_off, cz_off in [(-0.42, -0.66), (0.42, -0.66), (-0.42, 0.66), (0.42, 0.66)]:
        cx, cz = x + cx_off, z + cz_off
        teak.append(make_box((0.40, 0.045, 0.40), (cx, base_y + 0.45, cz)))
        for lx in (-0.16, 0.16):
            for lz in (-0.16, 0.16):
                teak.append(make_cylinder(0.018, 0.015, 0.45, sectors=8, center=(cx + lx, base_y, cz + lz)))
        back_z = cz - 0.17 if cz_off < 0 else cz + 0.17
        teak.append(make_box((0.40, 0.45, 0.04), (cx, base_y + 0.70, back_z)))
    brass = merge_meshes([
        make_lathe([(0.0, 0.0), (0.13, 0.0), (0.15, 0.025), (0.0, 0.025)], sectors=16, center=(x - 0.18, base_y + 0.785, z)),
        make_lathe([(0.0, 0.0), (0.04, 0.0), (0.055, 0.06), (0.035, 0.12), (0.048, 0.145), (0.0, 0.145)], sectors=14, center=(x + 0.22, base_y + 0.785, z + 0.05)),
    ])
    leaf = make_uv_sphere(radius=0.20, rings=6, sectors=12, scale=(1.45, 0.04, 0.85), center=(x - 0.18, base_y + 0.815, z))
    return merge_meshes(teak), brass, leaf


def _make_palm_foliage():
    """Natural arching courtyard palm/fern fronds instead of topiary spheres."""
    parts = [make_cylinder(0.04, 0.025, 0.65, sectors=8, center=(0.0, 0.42, 0.0))]
    for i in range(8):
        ang = i * (2.0 * math.pi / 8.0)
        dx = math.cos(ang)
        dz = math.sin(ang)
        h_tip = 1.05 + (i % 2) * 0.18
        p0 = (0.0, 0.95, 0.0)
        p1 = (dx * 0.25, h_tip + 0.18, dz * 0.25)
        p2 = (dx * 0.48, h_tip - 0.08, dz * 0.48)
        parts.append(make_capsule_limb(p0, p1, 0.035, 0.055, rings=5, sectors=8))
        parts.append(make_capsule_limb(p1, p2, 0.055, 0.012, rings=5, sectors=8))
    return merge_meshes(parts)


def _make_sheer_curtain(width: float = 0.72, height: float = 2.6):
    rows, cols = 14, 10
    verts, uvs, idxs = [], [], []
    for r in range(rows + 1):
        vt = r / rows
        y = -vt * height
        for c in range(cols + 1):
            ut = c / cols
            x = (ut - 0.5) * width
            z = 0.03 * math.sin(ut * math.pi * 5.0) * (0.4 + 0.6 * vt)
            verts.append((x, y, z))
            uvs.append((ut, vt))
    for r in range(rows):
        for c in range(cols):
            a = r * (cols + 1) + c
            b_ = a + (cols + 1)
            idxs.extend([a, b_, a + 1, a + 1, b_, b_ + 1])
    v_arr = np.array(verts, dtype=np.float32)
    i_arr = np.array(idxs, dtype=np.uint32)
    n_arr = compute_smooth_normals(v_arr, i_arr)
    return v_arr, n_arr, i_arr, np.array(uvs, dtype=np.float32)


def build_grand_restroverse(filepath: str) -> None:
    b = GLTFBuilder("Restroverse Complete 5-Phase Chettinad Mansion 5.0")

    tex_athangudi = b.add_texture_from_image(create_athangudi_tile_texture())
    tex_marble = b.add_texture_from_image(create_marble_floor_texture())
    tex_teak = b.add_texture_from_image(create_chettinad_teak_texture())
    tex_plaster = b.add_texture_from_image(create_lime_plaster_texture())
    tex_roof = b.add_texture_from_image(create_terracotta_roof_texture())
    tex_sign = b.add_texture_from_image(create_chettinad_sign_texture(), clamp=True)
    tex_menu = b.add_texture_from_image(create_menu_board_texture(), clamp=True)

    mat_athangudi = b.add_material("AthangudiCementTiles", (1.0, 1.0, 1.0, 1.0), metallic=0.0, roughness=0.40, base_texture=tex_athangudi)
    mat_marble = b.add_material("FormalMarbleFloor", (1.0, 1.0, 1.0, 1.0), metallic=0.02, roughness=0.32, base_texture=tex_marble)
    mat_red_oxide = b.add_material("RedOxideFloor", (0.48, 0.20, 0.16, 1.0), metallic=0.0, roughness=0.36)
    mat_granite = b.add_material("DressedGranite", (0.46, 0.43, 0.40, 1.0), metallic=0.0, roughness=0.82)
    mat_teak = b.add_material("BurmaTeakwood", (1.0, 1.0, 1.0, 1.0), metallic=0.02, roughness=0.44, base_texture=tex_teak)
    mat_plaster = b.add_material("ChunnamLimePlaster", (1.0, 1.0, 1.0, 1.0), metallic=0.0, roughness=0.78, base_texture=tex_plaster)
    mat_ochre_trim = b.add_material("MutedTerracottaTrim", (0.68, 0.36, 0.26, 1.0), metallic=0.0, roughness=0.76)
    mat_roof = b.add_material("MangaloreClayRoof", (1.0, 1.0, 1.0, 1.0), metallic=0.0, roughness=0.78, base_texture=tex_roof)
    mat_brass = b.add_material("AntiqueBrass", (0.76, 0.60, 0.30, 1.0), metallic=0.86, roughness=0.30)
    mat_flame = b.add_material("OilLampFlame", (1.0, 0.84, 0.45, 1.0), metallic=0.0, roughness=0.1, emissive=(0.95, 0.66, 0.20))
    mat_sign = b.add_material("RestroverseCarvedSign", (1.0, 1.0, 1.0, 1.0), metallic=0.05, roughness=0.38, base_texture=tex_sign)
    mat_menu = b.add_material("HeritageMenuBoard", (1.0, 1.0, 1.0, 1.0), metallic=0.0, roughness=0.55, base_texture=tex_menu)
    mat_foliage = b.add_material("CourtyardFoliage", (0.18, 0.38, 0.18, 1.0), metallic=0.0, roughness=0.62)
    mat_leaf = b.add_material("BananaLeaf", (0.24, 0.52, 0.20, 1.0), metallic=0.02, roughness=0.38)
    mat_curtain = b.add_material("IvoryCottonCurtain", (0.95, 0.92, 0.86, 0.88), metallic=0.0, roughness=0.90, alpha_mode="BLEND", double_sided=True)

    root = b.add_node("ChettinadMansionRoot", root=True)

    # =========================================================================
    # 1. FLOORING, PLINTH (HOLLOWED AROUND SUNKEN MUTRAM!), STEPS & DRAINAGE
    # =========================================================================
    street_stone = make_box((28.0, 0.30, 34.0), (0.0, -0.15, -2.0), uv_scale=(0.25, 0.25))

    # Realistic 30cm Athangudi tile module
    athangudi_forecourt = make_box((5.8, 0.025, 3.2), (0.0, 0.012, 3.95), uv_scale=(0.82, 0.82))
    athangudi_thinnai = make_box((15.2, 0.03, 2.8), (0.0, 0.395, 1.25), uv_scale=(0.82, 0.82))
    athangudi_col_l = make_box((4.2, 0.03, 6.2), (-5.7, 0.395, -5.6), uv_scale=(0.82, 0.82))
    athangudi_col_r = make_box((4.2, 0.03, 6.2), (5.7, 0.395, -5.6), uv_scale=(0.82, 0.82))
    athangudi_dining = make_box((15.2, 0.03, 4.8), (0.0, 0.395, -10.9), uv_scale=(0.82, 0.82))
    # Sunken Mutram open courtyard floor sits cleanly exposed at y = 0.255 (with granite slab beneath at y=0.12)!
    athangudi_mutram = make_box((7.2, 0.03, 5.8), (0.0, 0.255, -5.6), uv_scale=(0.82, 0.82))

    # Formal Marble Entrance / Reception Hall (z: -0.25 .. -2.55)
    marble_hall = make_box((15.0, 0.03, 2.35), (0.0, 0.395, -1.40), uv_scale=(0.45, 0.45))
    red_oxide_parts = [
        make_box((5.8, 0.032, 0.28), (0.0, 0.398, 2.52)),
        make_box((15.0, 0.032, 0.24), (0.0, 0.398, -0.22)),
    ]

    # Plinth built in 4 slabs AROUND the sunken Mutram so Mutram Athangudi tiles are NEVER buried!
    granite_parts = [
        street_stone,
        make_box((15.8, 0.38, 5.2), (0.0, 0.19, 0.0)),      # Front plinth (Thinnai + Reception Hall: z -2.6..2.6)
        make_box((15.8, 0.38, 4.9), (0.0, 0.19, -10.95)),  # Rear plinth (Dining Hall: z -8.5..-13.4)
        make_box((4.2, 0.38, 6.0), (-5.8, 0.19, -5.6)),    # Left colonnade plinth
        make_box((4.2, 0.38, 6.0), (5.8, 0.19, -5.6)),     # Right colonnade plinth
        make_box((7.4, 0.24, 6.0), (0.0, 0.12, -5.6)),     # Sunken Mutram foundation slab (top at y=0.24!)
        # Granite entrance steps
        make_box((5.6, 0.19, 0.72), (0.0, 0.095, 2.82)),
        make_box((5.4, 0.19, 0.45), (0.0, 0.285, 2.50)),
        # Raised masonry Thinnai seating platforms
        make_box((4.1, 0.42, 1.35), (-4.9, 0.60, 1.05)),
        make_box((4.1, 0.42, 1.35), (4.9, 0.60, 1.05)),
        # Sunken Mutram perimeter granite drainage curb
        make_box((7.6, 0.16, 0.22), (0.0, 0.33, -2.65)),
        make_box((7.6, 0.16, 0.22), (0.0, 0.33, -8.55)),
        make_box((0.22, 0.16, 5.9), (-3.68, 0.33, -5.6)),
        make_box((0.22, 0.16, 5.9), (3.68, 0.33, -5.6)),
        # Central traditional Mutram rainwater drain stone (Pluvarium)
        make_box((0.58, 0.025, 0.58), (0.0, 0.275, -5.6)),
        # Second Courtyard stone paving beyond dining hall
        make_box((14.0, 0.26, 5.4), (0.0, 0.13, -16.0)),
    ]

    _add_node_with_parts(
        b,
        "PlinthAthangudiAndMarble",
        [
            (merge_meshes(granite_parts), mat_granite),
            (athangudi_forecourt, mat_athangudi),
            (athangudi_thinnai, mat_athangudi),
            (athangudi_col_l, mat_athangudi),
            (athangudi_col_r, mat_athangudi),
            (athangudi_dining, mat_athangudi),
            (athangudi_mutram, mat_athangudi),
            (marble_hall, mat_marble),
            (merge_meshes(red_oxide_parts), mat_red_oxide),
        ],
        parent=root,
    )

    # =========================================================================
    # 2. STREET FACADE, THINNAI PILLARS, RECEPTION & TAKEAWAY COUNTER
    # =========================================================================
    plaster_parts = []
    ochre_parts = []
    teak_parts = []
    roof_parts = []
    brass_parts = []
    flame_parts = []

    plaster_parts.append(make_box((2.15, 4.10, 0.42), (-2.32, 2.43, -0.15)))
    plaster_parts.append(make_box((2.15, 4.10, 0.42), (2.32, 2.43, -0.15)))
    plaster_parts.append(make_box((2.8, 4.25, 0.42), (-6.3, 2.50, -0.15)))
    plaster_parts.append(make_box((2.8, 4.25, 0.42), (6.3, 2.50, -0.15)))
    plaster_parts.append(make_box((15.8, 1.75, 0.44), (0.0, 4.75, -0.15)))
    plaster_parts.append(make_box((16.0, 0.72, 0.48), (0.0, 5.75, -0.15)))
    ochre_parts.append(make_box((16.1, 0.14, 0.52), (0.0, 6.14, -0.15)))

    for wx in (-4.1, 4.1):
        teak_parts.append(make_box((1.72, 2.15, 0.48), (wx, 2.28, -0.15)))
        for bi in range(-3, 4):
            teak_parts.append(make_cylinder(0.024, 0.024, 1.85, sectors=8, center=(wx + bi * 0.20, 1.35, 0.04)))
        plaster_parts.append(make_arch_frame(1.92, 0.90, 0.16, 0.50, segments=14, center=(wx, 3.25, -0.15)))

    for mx in (-2.05, 2.05):
        plaster_parts.append(make_arch_frame(0.68, 0.88, 0.10, 0.12, segments=12, center=(mx, 1.98, 0.06)))
        bl, fl = _make_brass_lamp(mx, 2.02, 0.08, scale=0.32)
        brass_parts.append(bl)
        flame_parts.append(fl)

    teak_parts.append(make_box((0.28, 3.40, 0.52), (-1.36, 2.08, -0.12)))
    teak_parts.append(make_box((0.28, 3.40, 0.52), (1.36, 2.08, -0.12)))
    teak_parts.append(make_box((3.10, 0.38, 0.58), (0.0, 3.68, -0.10)))

    # 6 Front Thinnai Turned Burma Teak Pillars (positioned cleanly at +-1.48 so Chef Bruno at +1.98 is NEVER occluded!)
    for px in (-6.2, -3.8, -1.48, 1.48, 3.8, 6.2):
        gb, tk = _make_chettinad_teak_pillar(px, 0.38, 2.25, height=3.45)
        plaster_parts.append(gb)
        teak_parts.append(tk)

    teak_parts.append(make_box((15.6, 0.28, 0.36), (0.0, 3.88, 2.25)))
    teak_parts.append(make_box((15.6, 0.12, 2.95), (0.0, 4.12, 1.05)))
    roof_parts.append(_make_sloped_roof_slab(16.2, 3.3, 0.16, 0.34, (0.0, 4.62, 1.15)))

    teak_parts.append(make_box((4.10, 1.02, 0.15), (0.0, 4.42, 2.52)))
    brass_parts.append(make_box((4.20, 1.10, 0.11), (0.0, 4.42, 2.49)))
    sign_face = make_box((3.92, 0.92, 0.03), (0.0, 4.42, 2.60))

    for lx in (-2.55, 2.55):
        bl, fl = _make_brass_lamp(lx, 0.0, 3.05, scale=0.95)
        brass_parts.append(bl)
        flame_parts.append(fl)

    # Reception Console Table (Left Mugappu Hall, x = -3.0, z = -1.45)
    teak_parts.append(make_box((1.35, 0.06, 0.48), (-3.0, 1.22, -1.45)))
    teak_parts.append(make_cylinder(0.03, 0.025, 0.82, sectors=8, center=(-3.55, 0.39, -1.45)))
    teak_parts.append(make_cylinder(0.03, 0.025, 0.82, sectors=8, center=(-2.45, 0.39, -1.45)))
    brass_parts.append(make_lathe([(0.0, 1.25), (0.07, 1.25), (0.09, 1.33), (0.05, 1.42), (0.07, 1.46), (0.0, 1.46)], sectors=14, center=(-3.0, 0.0, -1.45)))

    # Dedicated Heritage Takeaway Counter (Right Entrance Hall Wing, x = +4.4, z = -1.45)
    teak_parts.append(make_box((2.40, 1.02, 0.68), (4.4, 0.90, -1.45)))
    plaster_parts.append(make_box((2.48, 0.06, 0.76), (4.4, 1.44, -1.45)))  # Marble/stone counter top
    # Brass spice canisters & takeaway tiffin carrier (Adukku) on counter
    brass_parts.append(make_lathe([(0.0, 1.47), (0.09, 1.47), (0.09, 1.72), (0.05, 1.75), (0.0, 1.75)], sectors=14, center=(3.9, 0.0, -1.45)))
    brass_parts.append(make_lathe([(0.0, 1.47), (0.08, 1.47), (0.08, 1.68), (0.04, 1.71), (0.0, 1.71)], sectors=14, center=(4.8, 0.0, -1.45)))
    bl_c, fl_c = _make_brass_lamp(5.3, 1.47, -1.45, scale=0.35)
    brass_parts.append(bl_c)
    flame_parts.append(fl_c)

    _add_node_with_parts(
        b,
        "StreetFacadeAndThinnai",
        [
            (merge_meshes(plaster_parts), mat_plaster),
            (merge_meshes(ochre_parts), mat_ochre_trim),
            (merge_meshes(teak_parts), mat_teak),
            (merge_meshes(roof_parts), mat_roof),
            (merge_meshes(brass_parts), mat_brass),
            (merge_meshes(flame_parts), mat_flame),
            (sign_face, mat_sign),
        ],
        parent=root,
    )

    # =========================================================================
    # 3. CARVED BURMA TEAKWOOD DOUBLE DOORS
    # =========================================================================
    def build_carved_teak_door(side: int):
        xc = 0.605 if side == -1 else -0.605
        hx = 1.12 if side == -1 else -1.12
        wood_d = [
            make_box((1.21, 3.12, 0.10), (xc, 1.56, 0.0)),
            make_box((0.86, 0.82, 0.14), (xc, 0.64, 0.0)),
            make_box((0.86, 0.82, 0.14), (xc, 1.60, 0.0)),
            make_box((0.86, 0.72, 0.14), (xc, 2.54, 0.0)),
        ]
        brass_d = []
        for row_y in (0.64, 1.60, 2.54):
            for col_off in (-0.24, 0.24):
                brass_d.append(make_uv_sphere(radius=0.028, rings=8, sectors=10, scale=(1.0, 1.0, 0.5), center=(xc + col_off, row_y, 0.072)))
        brass_d.append(make_lathe([(0.0, 0.0), (0.065, 0.018), (0.065, 0.045), (0.0, 0.045)], sectors=14, center=(hx, 1.30, 0.08)))
        brass_d.append(make_capsule_limb((hx, 1.12, 0.08), (hx, 1.40, 0.08), 0.014, 0.014, rings=4, sectors=8))
        brass_d.append(make_capsule_limb((hx, 1.12, -0.08), (hx, 1.40, -0.08), 0.014, 0.014, rings=4, sectors=8))
        return [(merge_meshes(wood_d), mat_teak), (merge_meshes(brass_d), mat_brass)]

    door_l_node = _add_node_with_parts(b, "EntranceDoor_L", build_carved_teak_door(-1), parent=root, translation=(-1.22, 0.38, -0.12))
    door_r_node = _add_node_with_parts(b, "EntranceDoor_R", build_carved_teak_door(1), parent=root, translation=(1.22, 0.38, -0.12))

    # =========================================================================
    # 4. OPEN-SKY MUTRAM, COLONNADES, DINING HALL & SECOND COURTYARD
    # =========================================================================
    in_plaster = [
        make_box((0.40, 4.9, 13.6), (-7.6, 2.83, -6.7)),
        make_box((0.40, 4.9, 13.6), (7.6, 2.83, -6.7)),
        # Clean rectangular Burma-teak-framed colonnade portal to Second Courtyard (no awkward arch gaps!)
        make_box((5.0, 4.8, 0.42), (-5.1, 2.78, -13.2)),
        make_box((5.0, 4.8, 0.42), (5.1, 2.78, -13.2)),
        make_box((5.4, 1.3, 0.42), (0.0, 4.53, -13.2)),
        make_box((15.0, 4.6, 0.42), (0.0, 2.60, -18.6)),
    ]
    in_teak = [
        # Authentic flat carved Burma teak portal beam & flanking columns at z = -13.2
        make_box((5.6, 0.30, 0.48), (0.0, 3.74, -13.2)),
    ]
    in_roof = []
    in_brass = []
    in_flame = []
    in_leaf = []

    for cx in (-2.45, 2.45):
        gb, tk = _make_chettinad_teak_pillar(cx, 0.38, -13.2, height=3.36)
        in_plaster.append(gb)
        in_teak.append(tk)

    # Colonnade Burma Teak Pillars surrounding the Open-Sky Mutram Courtyard
    for cz in (-2.6, -5.6, -8.6):
        for cx in (-3.6, 3.6):
            gb, tk = _make_chettinad_teak_pillar(cx, 0.38, cz, height=3.45)
            in_plaster.append(gb)
            in_teak.append(tk)
    in_teak.append(make_box((0.28, 0.28, 6.4), (-3.6, 3.88, -5.6)))
    in_teak.append(make_box((0.28, 0.28, 6.4), (3.6, 3.88, -5.6)))
    in_teak.append(make_box((7.6, 0.28, 0.28), (0.0, 3.88, -2.6)))
    in_teak.append(make_box((7.6, 0.28, 0.28), (0.0, 3.88, -8.6)))

    # Inward-sloping Mangalore terracotta roof eaves framing open sky above Mutram
    in_roof.append(_make_sloped_roof_slab(15.6, 2.6, 0.16, -0.34, (0.0, 4.30, -1.45)))
    in_roof.append(_make_sloped_roof_slab(15.6, 4.7, 0.16, 0.34, (0.0, 4.30, -10.8)))
    for side in (-1, 1):
        box_lr = make_box((4.2, 0.16, 6.8), (0, 0, 0), uv_scale=(0.45, 0.45))
        rv, rn = transform_mesh(box_lr[0], box_lr[1], translate=(side * 5.6, 4.32, -5.6), rotate_xyz=(0.0, 0.0, side * 0.34))
        in_roof.append((rv, rn, box_lr[2], box_lr[3]))

    # Central traditional Mutram rainwater drain grate (Pluvarium)
    in_brass.append(make_box((0.46, 0.02, 0.46), (0.0, 0.29, -5.6)))

    for cx, cz in [(-3.0, -2.8), (3.0, -2.8)]:
        bl, fl = _make_brass_lamp(cx, 0.39, cz, scale=0.88)
        in_brass.append(bl)
        in_flame.append(fl)

    # Interior Chettinad Dining Hall Tables (Phase 3 tables!)
    for tx, tz in [(-4.8, -10.6), (-1.6, -10.6), (1.6, -10.6), (4.8, -10.6), (-5.4, -5.6), (5.4, -5.6)]:
        t_wood, t_brass, t_leaf = _make_dining_table_set(tx, 0.40, tz)
        in_teak.append(t_wood)
        in_brass.append(t_brass)
        in_leaf.append(t_leaf)

    # Distant Second Courtyard Pillars
    for cx in (-3.2, 3.2):
        gb, tk = _make_chettinad_teak_pillar(cx, 0.26, -16.0, height=3.4)
        in_plaster.append(gb)
        in_teak.append(tk)

    _add_node_with_parts(
        b,
        "MutramAndDiningHall",
        [
            (merge_meshes(in_plaster), mat_plaster),
            (merge_meshes(in_teak), mat_teak),
            (merge_meshes(in_roof), mat_roof),
            (merge_meshes(in_brass), mat_brass),
            (merge_meshes(in_flame), mat_flame),
            (merge_meshes(in_leaf), mat_leaf),
        ],
        parent=root,
    )

    # =========================================================================
    # 5. HERITAGE WELCOME EASEL & SCULPTURAL PALM PLANTERS
    # =========================================================================
    easel_wood = merge_meshes([
        make_capsule_limb((-0.34, 0.0, 0.0), (-0.02, 1.48, -0.05), 0.022, 0.022, rings=4, sectors=8),
        make_capsule_limb((0.34, 0.0, 0.0), (0.02, 1.48, -0.05), 0.022, 0.022, rings=4, sectors=8),
        make_capsule_limb((0.0, 0.0, -0.45), (0.0, 1.42, -0.08), 0.020, 0.020, rings=4, sectors=8),
        make_box((0.68, 0.88, 0.05), (0.0, 0.94, 0.02)),
    ])
    easel_face = make_box((0.60, 0.80, 0.02), (0.0, 0.94, 0.05))
    _add_node_with_parts(
        b,
        "WelcomeMenuEasel",
        [(easel_wood, mat_teak), (easel_face, mat_menu)],
        parent=root,
        translation=(-3.35, 0.0, 2.95),
        rotation=(0.0, 0.34, 0.0),
    )

    pot_mesh = merge_meshes([
        make_cylinder(0.24, 0.30, 0.48, sectors=16, center=(0.0, 0.0, 0.0)),
        make_cylinder(0.33, 0.34, 0.07, sectors=16, center=(0.0, 0.46, 0.0)),
    ])
    palm_mesh = _make_palm_foliage()
    planter_coords = [
        (-4.85, 0.0, 2.95),
        (4.85, 0.0, 2.95),
        (-2.85, 0.27, -7.8),
        (2.85, 0.27, -7.8),
    ]
    foliage_nodes: List[int] = []
    for idx_p, pcoord in enumerate(planter_coords):
        p_node = _add_node_with_parts(b, f"Planter_{idx_p}", [(pot_mesh, mat_granite)], parent=root, translation=pcoord)
        f_node = _add_node_with_parts(b, f"Foliage_{idx_p}", [(palm_mesh, mat_foliage)], parent=p_node)
        foliage_nodes.append(f_node)

    curtain_mesh = _make_sheer_curtain()
    curtain_nodes: List[int] = []
    for idx_c, (cx, cz) in enumerate([(-3.6, -4.1), (3.6, -4.1)]):
        cn = _add_node_with_parts(b, f"Curtain_{idx_c}", [(curtain_mesh, mat_curtain)], parent=root, translation=(cx, 3.72, cz), rotation=(0.0, 1.5708, 0.0))
        curtain_nodes.append(cn)

    b.add_animation("DoorsOpen", [
        {
            "node": door_l_node,
            "path": "rotation",
            "times": [0.0, 0.4, 1.1, 1.6],
            "values": np.array([
                euler_to_quat(0.0, 0.0, 0.0),
                euler_to_quat(0.0, 0.45, 0.0),
                euler_to_quat(0.0, 1.38, 0.0),
                euler_to_quat(0.0, 1.52, 0.0),
            ], dtype=np.float32),
        },
        {
            "node": door_r_node,
            "path": "rotation",
            "times": [0.0, 0.4, 1.1, 1.6],
            "values": np.array([
                euler_to_quat(0.0, 0.0, 0.0),
                euler_to_quat(0.0, -0.45, 0.0),
                euler_to_quat(0.0, -1.38, 0.0),
                euler_to_quat(0.0, -1.52, 0.0),
            ], dtype=np.float32),
        },
    ])

    breeze_tracks = []
    for i, fn in enumerate(foliage_nodes):
        phase = 0.022 if i % 2 == 0 else -0.022
        breeze_tracks.append({
            "node": fn,
            "path": "rotation",
            "times": [0.0, 1.5, 3.0, 4.5, 6.0],
            "values": np.array([
                euler_to_quat(0.0, 0.0, 0.0),
                euler_to_quat(phase, 0.015, phase * 1.1),
                euler_to_quat(0.0, 0.0, 0.0),
                euler_to_quat(-phase, -0.015, -phase * 1.1),
                euler_to_quat(0.0, 0.0, 0.0),
            ], dtype=np.float32),
        })
    for i, cn in enumerate(curtain_nodes):
        sway = 0.055 if i % 2 == 0 else -0.055
        breeze_tracks.append({
            "node": cn,
            "path": "rotation",
            "times": [0.0, 1.5, 3.0, 4.5, 6.0],
            "values": np.array([
                euler_to_quat(0.0, 1.5708, 0.0),
                euler_to_quat(0.0, 1.5708, sway),
                euler_to_quat(0.0, 1.5708, 0.0),
                euler_to_quat(0.0, 1.5708, -sway * 0.6),
                euler_to_quat(0.0, 1.5708, 0.0),
            ], dtype=np.float32),
        })
    b.add_animation("FoliageBreeze", breeze_tracks)

    b.export_glb(filepath)
    print(f"Exported Complete 5-Phase Chettinad Mansion GLB -> {filepath}")


if __name__ == "__main__":
    build_grand_restroverse("c:/Users/Admin/Desktop/New folder/restroverse/public/models/grand-restroverse.glb")
