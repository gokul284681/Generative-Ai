"""
Redesigned Chef Bruno 3D character GLB asset (`public/models/chef-bruno.glb`).
Features continuous lofted sleeves/trousers (zero mannequin joint seams),
expressive large eyes, sculpted hair curls under toque, burgundy chef
neckerchief, full-bib RESTROVERSE apron, 5-fingered hands, 26-bone rig,
5 facial morph targets, and 10 baked animation clips.
"""

from __future__ import annotations
import math
from typing import Dict, List, Tuple
import numpy as np
from gltf_builder import GLTFBuilder, euler_to_quat
from mesh_utils import (
    compute_smooth_normals,
    make_capsule_limb,
    make_cylinder,
    make_lathe,
    make_uv_sphere,
    merge_meshes,
    transform_mesh,
)
from textures import (
    create_angavastram_texture,
    create_apron_texture,
    create_chef_fabric_texture,
    create_eye_texture,
    create_skin_texture,
)


JOINT_SPECS: List[Tuple[str, Tuple[float, float, float], int]] = [
    ("Root", (0.0, 0.0, 0.0), -1),                 # 0
    ("Hips", (0.0, 0.92, 0.0), 0),                 # 1
    ("Spine", (0.0, 1.06, 0.0), 1),                # 2
    ("Chest", (0.0, 1.28, 0.0), 2),                # 3
    ("Neck", (0.0, 1.50, 0.0), 3),                 # 4
    ("Head", (0.0, 1.62, 0.0), 4),                 # 5
    ("Hat", (0.0, 1.81, -0.01), 5),                # 6
    ("Eye_L", (0.050, 1.690, 0.116), 5),           # 7
    ("Eye_R", (-0.050, 1.690, 0.116), 5),          # 8
    ("Shoulder_L", (0.14, 1.44, 0.0), 3),          # 9
    ("UpperArm_L", (0.24, 1.41, 0.0), 9),          # 10
    ("Forearm_L", (0.26, 1.17, 0.0), 10),          # 11
    ("Hand_L", (0.26, 0.93, 0.01), 11),            # 12
    ("Fingers_L", (0.26, 0.85, 0.015), 12),        # 13
    ("Shoulder_R", (-0.14, 1.44, 0.0), 3),         # 14
    ("UpperArm_R", (-0.24, 1.41, 0.0), 14),        # 15
    ("Forearm_R", (-0.26, 1.17, 0.0), 15),         # 16
    ("Hand_R", (-0.26, 0.93, 0.01), 16),           # 17
    ("Fingers_R", (-0.26, 0.85, 0.015), 17),       # 18
    ("Thigh_L", (0.10, 0.88, 0.0), 1),             # 19
    ("Shin_L", (0.10, 0.46, 0.0), 19),             # 20
    ("Foot_L", (0.10, 0.06, 0.02), 20),            # 21
    ("Thigh_R", (-0.10, 0.88, 0.0), 1),            # 22
    ("Shin_R", (-0.10, 0.46, 0.0), 22),            # 23
    ("Foot_R", (-0.10, 0.06, 0.02), 23),           # 24
    ("Apron_Flap", (0.0, 0.88, 0.135), 1),         # 25
]


def _rigid_weights(n_verts: int, joint_idx: int) -> Tuple[np.ndarray, np.ndarray]:
    j = np.zeros((n_verts, 4), dtype=np.uint16)
    w = np.zeros((n_verts, 4), dtype=np.float32)
    j[:, 0] = joint_idx
    w[:, 0] = 1.0
    return j, w


def _blend_two_joints_y(verts: np.ndarray, j_low: int, y_low: float, j_high: int, y_high: float):
    t = np.clip((verts[:, 1] - y_low) / max(y_high - y_low, 1e-4), 0.0, 1.0)
    t = t * t * (3.0 - 2.0 * t)
    j = np.zeros((verts.shape[0], 4), dtype=np.uint16)
    w = np.zeros((verts.shape[0], 4), dtype=np.float32)
    j[:, 0] = j_high
    j[:, 1] = j_low
    w[:, 0] = t
    w[:, 1] = 1.0 - t
    return j, w


def _blend_chain_y(verts: np.ndarray, stops: List[Tuple[int, float]]):
    n = verts.shape[0]
    j = np.zeros((n, 4), dtype=np.uint16)
    w = np.zeros((n, 4), dtype=np.float32)
    ys = verts[:, 1]
    for vi in range(n):
        y = float(ys[vi])
        if y <= stops[0][1]:
            j[vi, 0] = stops[0][0]
            w[vi, 0] = 1.0
        elif y >= stops[-1][1]:
            j[vi, 0] = stops[-1][0]
            w[vi, 0] = 1.0
        else:
            for k in range(len(stops) - 1):
                j0, y0 = stops[k]
                j1, y1 = stops[k + 1]
                if y0 <= y <= y1:
                    t = (y - y0) / max(y1 - y0, 1e-5)
                    t = t * t * (3.0 - 2.0 * t)
                    j[vi, 0] = j1
                    j[vi, 1] = j0
                    w[vi, 0] = t
                    w[vi, 1] = 1.0 - t
                    break
    return j, w


def _make_lofted_tube(
    waypoints: List[Tuple[Tuple[float, float, float], float, Tuple[int, int, float]]],
    sectors: int = 20,
    fold_amp: float = 0.0,
) -> Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """
    Create a single seamless lofted organic tube through waypoints:
    each waypoint = ((x, y, z), radius, (jointA, jointB, weightA))
    Zero seams or mannequin caps!
    """
    verts, uvs, j_list, w_list = [], [], [], []
    n_pts = len(waypoints)
    for idx_w, (pos, rad, (ja, jb, wa)) in enumerate(waypoints):
        p = np.array(pos, dtype=np.float32)
        if idx_w == 0:
            tangent = np.array(waypoints[1][0], dtype=np.float32) - p
        elif idx_w == n_pts - 1:
            tangent = p - np.array(waypoints[-2][0], dtype=np.float32)
        else:
            tangent = np.array(waypoints[idx_w + 1][0], dtype=np.float32) - np.array(waypoints[idx_w - 1][0], dtype=np.float32)
        tlen = float(np.linalg.norm(tangent))
        tangent = tangent / max(tlen, 1e-6)

        ref = np.array([0.0, 0.0, 1.0], dtype=np.float32)
        if abs(float(np.dot(tangent, ref))) > 0.92:
            ref = np.array([1.0, 0.0, 0.0], dtype=np.float32)
        n1 = np.cross(ref, tangent)
        n1 /= np.linalg.norm(n1)
        n2 = np.cross(tangent, n1)

        v_coord = idx_w / max(n_pts - 1, 1)
        for s in range(sectors + 1):
            u = s / sectors
            ang = u * 2.0 * math.pi
            fold = fold_amp * math.sin(v_coord * math.pi * 5.0) * math.cos(ang * 3.0) if fold_amp else 0.0
            r_eff = rad + fold
            pt = p + (n1 * math.cos(ang) + n2 * math.sin(ang)) * r_eff
            verts.append((float(pt[0]), float(pt[1]), float(pt[2])))
            uvs.append((u, v_coord))
            j_list.append((ja, jb, 0, 0))
            w_list.append((wa, 1.0 - wa, 0.0, 0.0))

    v_arr = np.array(verts, dtype=np.float32)
    idxs = []
    stride = sectors + 1
    for r in range(n_pts - 1):
        for s in range(sectors):
            a = r * stride + s
            b = a + stride
            idxs.extend([a, b, a + 1, a + 1, b, b + 1])
    i_arr = np.array(idxs, dtype=np.uint32)
    n_arr = compute_smooth_normals(v_arr, i_arr)
    return (
        v_arr,
        n_arr,
        i_arr,
        np.array(uvs, dtype=np.float32),
        np.array(j_list, dtype=np.uint16),
        np.array(w_list, dtype=np.float32),
    )


def _build_seamless_sleeve(side: int):
    """Single seamless lofted sleeve from inside chest shoulder out to wrist cuff."""
    shoulder_j = 9 if side == 1 else 14
    upper_j = 10 if side == 1 else 15
    fore_j = 11 if side == 1 else 16
    hand_j = 12 if side == 1 else 17

    pts = [
        ((0.13 * side, 1.42, 0.0), 0.088, (3, shoulder_j, 0.55)),
        ((0.19 * side, 1.42, 0.0), 0.076, (shoulder_j, upper_j, 0.45)),
        ((0.24 * side, 1.38, 0.0), 0.068, (upper_j, shoulder_j, 0.85)),
        ((0.25 * side, 1.28, 0.0), 0.064, (upper_j, fore_j, 0.88)),
        ((0.26 * side, 1.17, 0.0), 0.058, (upper_j, fore_j, 0.50)),
        ((0.26 * side, 1.06, 0.005), 0.055, (fore_j, upper_j, 0.88)),
        ((0.26 * side, 0.96, 0.010), 0.054, (fore_j, hand_j, 0.85)),
        ((0.26 * side, 0.935, 0.010), 0.059, (fore_j, hand_j, 0.70)),  # Folded cuff flare
        ((0.26 * side, 0.925, 0.010), 0.042, (fore_j, hand_j, 0.65)),  # Inner cuff tuck
    ]
    return _make_lofted_tube(pts, sectors=20, fold_amp=0.0025)


def _build_seamless_trouser_leg(side: int):
    thigh_j = 19 if side == 1 else 22
    shin_j = 20 if side == 1 else 23
    foot_j = 21 if side == 1 else 24
    sx = 0.10 * side
    pts = [
        ((sx * 0.95, 0.92, 0.0), 0.108, (1, thigh_j, 0.60)),
        ((sx, 0.82, 0.0), 0.098, (thigh_j, 1, 0.85)),
        ((sx, 0.65, 0.0), 0.086, (thigh_j, shin_j, 0.90)),
        ((sx, 0.46, 0.0), 0.078, (thigh_j, shin_j, 0.50)),
        ((sx, 0.28, 0.0), 0.072, (shin_j, thigh_j, 0.88)),
        ((sx, 0.10, 0.005), 0.068, (shin_j, foot_j, 0.88)),
        ((sx, 0.07, 0.005), 0.045, (foot_j, shin_j, 0.75)),
    ]
    return _make_lofted_tube(pts, sectors=20, fold_amp=0.002)


def _build_hand_mesh(side: int):
    """Sculpted 5-fingered warm expressive hand with seamless wrist cuff transition."""
    hand_j = 12 if side == 1 else 17
    fing_j = 13 if side == 1 else 18
    cx = 0.26 * side
    cy = 0.895
    cz = 0.01

    parts_palm = [
        make_capsule_limb((cx, cy + 0.04, cz), (cx, cy + 0.005, cz), 0.036, 0.038, rings=4, sectors=14, cap_ends=False),
        make_uv_sphere(radius=0.043, rings=12, sectors=16, scale=(0.82, 1.0, 0.46), center=(cx, cy, cz)),
    ]
    # Thumb
    t0 = (cx - 0.032 * side, cy + 0.01, cz + 0.014)
    t1 = (cx - 0.052 * side, cy - 0.022, cz + 0.032)
    t2 = (cx - 0.060 * side, cy - 0.048, cz + 0.042)
    parts_palm.append(make_capsule_limb(t0, t1, 0.014, 0.012, rings=5, sectors=10))
    parts_palm.append(make_capsule_limb(t1, t2, 0.012, 0.0095, rings=5, sectors=10))

    palm_m = merge_meshes(parts_palm)
    pj, pw = _rigid_weights(palm_m[0].shape[0], hand_j)

    parts_f = []
    offsets_x = [-0.024 * side, -0.008 * side, 0.008 * side, 0.023 * side]
    lengths = [0.058, 0.064, 0.058, 0.046]
    radii = [0.010, 0.010, 0.0095, 0.0085]
    for ox, fl, fr in zip(offsets_x, lengths, radii):
        p_base = (cx + ox, cy - 0.034, cz + 0.002)
        p_mid = (cx + ox, cy - 0.034 - fl * 0.52, cz + 0.010)
        p_tip = (cx + ox, cy - 0.034 - fl, cz + 0.020)
        parts_f.append(make_capsule_limb(p_base, p_mid, fr, fr * 0.9, rings=5, sectors=10))
        parts_f.append(make_capsule_limb(p_mid, p_tip, fr * 0.9, fr * 0.72, rings=5, sectors=10))

    fing_m = merge_meshes(parts_f)
    fj, fw = _blend_two_joints_y(fing_m[0], fing_j, cy - 0.082, hand_j, cy - 0.034)

    v, n, i, uv = merge_meshes([palm_m, fing_m])
    return v, n, i, uv, np.vstack([pj, fj]), np.vstack([pw, fw])


def _build_head_with_morphs():
    """
    Pixar-inspired expressive Chef Bruno head + nose + ears + open upper/lower eyelids
    + warm smiling lips, with 5 smooth facial morph targets.
    """
    head_cy = 1.695
    head_cz = 0.005

    def sculpt_cranium(pts: np.ndarray) -> np.ndarray:
        out = pts.copy()
        x, y, z = out[:, 0], out[:, 1], out[:, 2]
        # Warm rosy apple cheeks
        cheek_mask = np.exp(-((y + 0.024) / 0.046) ** 2) * np.clip(z / 0.09, 0.0, 1.0)
        out[:, 0] += np.sign(x) * cheek_mask * 0.016
        out[:, 2] += cheek_mask * 0.014
        # Friendly rounded chin & jaw
        chin_mask = np.exp(-((y + 0.105) / 0.042) ** 2) * np.exp(-(x / 0.048) ** 2) * np.clip(z / 0.07, 0.0, 1.0)
        out[:, 2] += chin_mask * 0.018
        # Gentle eye socket recess so large eyeballs sit cleanly
        for ex in (-0.050, 0.050):
            sock = np.exp(-(((x - ex) / 0.030) ** 2 + ((y - 0.002) / 0.025) ** 2)) * np.clip(z / 0.08, 0.0, 1.0)
            out[:, 2] -= sock * 0.016
        return out

    cranium = make_uv_sphere(
        radius=0.134,
        rings=36,
        sectors=44,
        scale=(0.95, 1.12, 0.99),
        center=(0.0, head_cy, head_cz),
        deform_fn=sculpt_cranium,
    )

    # Smooth continuous neck blended directly up into head jaw (zero dark ring!)
    neck = make_capsule_limb((0.0, 1.46, -0.005), (0.0, 1.63, 0.0), 0.064, 0.062, rings=8, sectors=20, cap_ends=False)

    # Charming rounded nose
    nose = make_uv_sphere(
        radius=0.027,
        rings=16,
        sectors=20,
        scale=(0.95, 1.08, 1.12),
        center=(0.0, head_cy - 0.024, head_cz + 0.137),
    )

    ear_l = make_uv_sphere(radius=0.029, rings=12, sectors=16, scale=(0.45, 1.15, 0.72), center=(0.128, head_cy - 0.006, head_cz - 0.008))
    ear_r = make_uv_sphere(radius=0.029, rings=12, sectors=16, scale=(0.45, 1.15, 0.72), center=(-0.128, head_cy - 0.006, head_cz - 0.008))

    # Open resting eyelids positioned cleanly ABOVE and BELOW the bright irises!
    lid_parts = []
    for side in (1, -1):
        ex = 0.050 * side
        ey = 1.690
        ez = 0.116
        # Upper lid resting open at eyebrow base (+0.026 above eye center)
        ulid = make_uv_sphere(
            radius=0.030,
            rings=10,
            sectors=16,
            scale=(1.05, 0.42, 0.98),
            center=(ex, ey + 0.025, ez + 0.002),
        )
        lid_parts.append(ulid)
        # Subtle lower lid cheek rim (-0.024 below eye center)
        llid = make_uv_sphere(
            radius=0.028,
            rings=8,
            sectors=14,
            scale=(1.04, 0.30, 0.92),
            center=(ex, ey - 0.024, ez + 0.001),
        )
        lid_parts.append(llid)

    # Friendly sculpted lips
    lip_u = make_uv_sphere(radius=0.025, rings=10, sectors=16, scale=(1.55, 0.34, 0.55), center=(0.0, head_cy - 0.072, head_cz + 0.118))
    lip_l = make_uv_sphere(radius=0.024, rings=10, sectors=16, scale=(1.42, 0.36, 0.52), center=(0.0, head_cy - 0.085, head_cz + 0.115))

    parts = [cranium, neck, nose, ear_l, ear_r, *lid_parts, lip_u, lip_l]
    v, n, idx, uv = merge_meshes(parts)
    n_verts = v.shape[0]
    j, w = _blend_two_joints_y(v, 4, 1.49, 5, 1.62)

    c_end = cranium[0].shape[0] + neck[0].shape[0] + nose[0].shape[0] + ear_l[0].shape[0] + ear_r[0].shape[0]
    lid_start = c_end
    lid_end = lid_start + sum(p[0].shape[0] for p in lid_parts)
    lip_start = lid_end

    dp_smile = np.zeros_like(v)
    dp_blink = np.zeros_like(v)
    dp_brow = np.zeros_like(v)
    dp_mouth = np.zeros_like(v)
    dp_cheek = np.zeros_like(v)

    for vi in range(n_verts):
        vx, vy, vz = v[vi]
        if vz > 0.06:
            dist_mouth = math.sqrt((vx / 0.056) ** 2 + ((vy - (head_cy - 0.078)) / 0.032) ** 2)
            if dist_mouth < 1.25 or vi >= lip_start:
                corner = abs(vx) / 0.04
                w_m = math.exp(-dist_mouth * 1.35)
                dp_smile[vi, 1] += (0.008 + 0.012 * min(corner, 1.35)) * max(w_m, 0.72 if vi >= lip_start else 0.0)
                dp_smile[vi, 0] += np.sign(vx) * 0.007 * max(w_m, 0.45)
                dp_smile[vi, 2] -= 0.004 * w_m

            for cx in (-0.062, 0.062):
                dc = ((vx - cx) / 0.046) ** 2 + ((vy - (head_cy - 0.034)) / 0.036) ** 2
                wc = math.exp(-dc * 1.55)
                dp_smile[vi, 1] += 0.007 * wc
                dp_smile[vi, 2] += 0.005 * wc
                dp_cheek[vi, 1] += 0.010 * wc
                dp_cheek[vi, 2] += 0.007 * wc

            db = ((abs(vx) - 0.048) / 0.040) ** 2 + ((vy - (head_cy + 0.040)) / 0.026) ** 2
            wb = math.exp(-db * 1.45)
            dp_brow[vi, 1] += 0.013 * wb
            dp_brow[vi, 2] += 0.003 * wb

            if vy < head_cy - 0.076:
                dm = math.exp(-((vx / 0.05) ** 2 + ((vy - (head_cy - 0.09)) / 0.04) ** 2))
                dp_mouth[vi, 1] -= 0.019 * dm
                dp_mouth[vi, 2] -= 0.004 * dm

    offset = lid_start
    for pi, lp in enumerate(lid_parts):
        cnt = lp[0].shape[0]
        is_upper = (pi % 2 == 0)
        if is_upper:
            dp_blink[offset : offset + cnt, 1] = -0.032
            dp_blink[offset : offset + cnt, 2] = +0.007
        else:
            dp_blink[offset : offset + cnt, 1] = +0.010
            dp_blink[offset : offset + cnt, 2] = +0.003
        offset += cnt

    return v, n, idx, uv, j, w, [
        {"POSITION": dp_smile},
        {"POSITION": dp_blink},
        {"POSITION": dp_brow},
        {"POSITION": dp_mouth},
        {"POSITION": dp_cheek},
    ]


def build_chef_bruno(filepath: str) -> None:
    b = GLTFBuilder("Restroverse Chef Bruno Redesign 2.0")

    tex_skin = b.add_texture_from_image(create_skin_texture(), clamp=True)
    tex_coat = b.add_texture_from_image(create_chef_fabric_texture())
    tex_apron = b.add_texture_from_image(create_apron_texture(), clamp=True)
    tex_angavastram = b.add_texture_from_image(create_angavastram_texture(), clamp=True)
    tex_eye = b.add_texture_from_image(create_eye_texture(), clamp=True)

    mat_skin = b.add_material("ChefSkin", (1.0, 1.0, 1.0, 1.0), metallic=0.0, roughness=0.52, base_texture=tex_skin)
    mat_coat = b.add_material("ChefCoat", (1.0, 1.0, 1.0, 1.0), metallic=0.0, roughness=0.76, base_texture=tex_coat)
    mat_apron = b.add_material("RestroverseApron", (1.0, 1.0, 1.0, 1.0), metallic=0.02, roughness=0.70, base_texture=tex_apron, double_sided=True)
    mat_angavastram = b.add_material("ChettinadAngavastram", (1.0, 1.0, 1.0, 1.0), metallic=0.08, roughness=0.45, base_texture=tex_angavastram, double_sided=True)
    mat_cravat = b.add_material("ChefNeckerchief", (0.52, 0.10, 0.14, 1.0), metallic=0.04, roughness=0.62)
    mat_eye = b.add_material("ChefEye", (1.0, 1.0, 1.0, 1.0), metallic=0.05, roughness=0.08, base_texture=tex_eye)
    mat_hair = b.add_material("ChefHair", (0.26, 0.14, 0.08, 1.0), metallic=0.04, roughness=0.60)
    mat_gold = b.add_material("GoldButtons", (0.95, 0.76, 0.30, 1.0), metallic=0.88, roughness=0.20)
    mat_pants = b.add_material("ChefTrousers", (0.14, 0.14, 0.17, 1.0), metallic=0.0, roughness=0.74)
    mat_shoes = b.add_material("ChefShoes", (0.09, 0.06, 0.05, 1.0), metallic=0.14, roughness=0.26)
    mat_wood_spoon = b.add_material("TastingSpoon", (0.62, 0.38, 0.18, 1.0), metallic=0.0, roughness=0.45)

    # 1. Skeleton Hierarchy
    joint_nodes: List[int] = []
    world_pos = [np.array(spec[1], dtype=np.float32) for spec in JOINT_SPECS]
    for idx_j, (jname, wpos, parent_j) in enumerate(JOINT_SPECS):
        if parent_j == -1:
            local_t = list(wpos)
            p_node = None
            is_root = True
        else:
            p_pos = world_pos[parent_j]
            local_t = [float(wpos[0] - p_pos[0]), float(wpos[1] - p_pos[1]), float(wpos[2] - p_pos[2])]
            p_node = joint_nodes[parent_j]
            is_root = False
        joint_nodes.append(b.add_node(jname, translation=local_t, parent=p_node, root=is_root))

    ibms = np.zeros((len(JOINT_SPECS), 4, 4), dtype=np.float32)
    for idx_j, (_, wpos, _) in enumerate(JOINT_SPECS):
        m = np.eye(4, dtype=np.float32)
        m[0, 3], m[1, 3], m[2, 3] = -wpos[0], -wpos[1], -wpos[2]
        ibms[idx_j] = m
    root_node = joint_nodes[0]
    skin_idx = b.add_skin("ChefBrunoRig", joint_nodes, ibms, skeleton_root=root_node)

    body_prims = []

    # 2. Chef Coat (Torso with natural tail flare + seamless sleeves + pleated toque)
    torso_profile = [
        (0.0, 0.78),
        (0.198, 0.79),  # Coat lower hem flare
        (0.192, 0.88),
        (0.196, 1.00),
        (0.212, 1.16),
        (0.218, 1.32),
        (0.205, 1.42),
        (0.155, 1.48),
        (0.088, 1.51),
        (0.086, 1.555),  # Mandarin collar
        (0.0, 1.555),
    ]
    torso_m = make_lathe(torso_profile, sectors=36, ripple_amp=0.004, ripple_freq=8, y_ripple_start=0.80)
    tv = torso_m[0].copy()
    tv[:, 2] *= 0.74
    tn = compute_smooth_normals(tv, torso_m[2])
    tj, tw = _blend_chain_y(tv, [(1, 0.86), (2, 1.06), (3, 1.30), (4, 1.50)])

    # Seamless Lofted Sleeves (zero ball/cylinder gaps!)
    sl_v, sl_n, sl_i, sl_uv, sl_j, sl_w = _build_seamless_sleeve(1)
    sr_v, sr_n, sr_i, sr_uv, sr_j, sr_w = _build_seamless_sleeve(-1)

    # Tall pleated Toque Blanche Chef Hat sitting snugly above sculpted hair
    hat_profile = [
        (0.0, 1.77),
        (0.132, 1.77),
        (0.136, 1.845),
        (0.134, 1.865),
        (0.175, 1.955),
        (0.168, 2.045),
        (0.120, 2.09),
        (0.0, 2.10),
    ]
    hat_m = make_lathe(hat_profile, sectors=40, ripple_amp=0.014, ripple_freq=16, y_ripple_start=1.865)
    hv, hn = transform_mesh(hat_m[0], hat_m[1], translate=(0.0, 0.0, -0.012), rotate_xyz=(-0.08, 0.0, 0.03))
    hj, hw = _rigid_weights(hv.shape[0], 6)

    coat_v, coat_n, coat_i, coat_uv = merge_meshes([
        (tv, tn, torso_m[2], torso_m[3]),
        (sl_v, sl_n, sl_i, sl_uv),
        (sr_v, sr_n, sr_i, sr_uv),
        (hv, hn, hat_m[2], hat_m[3]),
    ])
    coat_j = np.vstack([tj, sl_j, sr_j, hj])
    coat_w = np.vstack([tw, sl_w, sr_w, hw])
    body_prims.append(b.create_primitive(coat_v, coat_n, coat_i, mat_coat, uvs=coat_uv, joints=coat_j, weights=coat_w))

    # 3. Stylish Chef Neckerchief (Cravat) tucked at collar
    cravat_ring = make_lathe(
        [(0.082, 1.495), (0.104, 1.515), (0.102, 1.545), (0.082, 1.55)],
        sectors=24,
    )
    cravat_knot = make_uv_sphere(radius=0.030, rings=10, sectors=12, scale=(1.1, 0.9, 0.7), center=(0.0, 1.505, 0.090))
    cravat_tail = make_capsule_limb((0.0, 1.50, 0.095), (0.018, 1.41, 0.132), 0.022, 0.014, rings=6, sectors=10)
    crav_m = merge_meshes([cravat_ring, cravat_knot, cravat_tail])
    crav_j, crav_w = _rigid_weights(crav_m[0].shape[0], 4)
    body_prims.append(b.create_primitive(crav_m[0], crav_m[1], crav_m[2], mat_cravat, uvs=crav_m[3], joints=crav_j, weights=crav_w))

    # 4. Full-Bib RESTROVERSE Branded Apron (Chest Bib + Waist Skirt + Waist Sash)
    ap_rows, ap_cols = 24, 24
    ap_v, ap_uv = [], []
    for r in range(ap_rows + 1):
        v_t = r / ap_rows  # 0 bottom (0.48) -> 1 top bib (1.39)
        y = 0.48 + v_t * 0.91
        half_ang = 0.52 if v_t > 0.56 else (1.08 - 0.56 * (v_t / 0.56))
        rad_x = 0.222 if v_t < 0.56 else 0.198
        rad_z = 0.166 if v_t < 0.56 else 0.156
        for c in range(ap_cols + 1):
            u_t = c / ap_cols
            ang = (u_t - 0.5) * 2.0 * half_ang
            fold_z = 0.005 * math.sin(u_t * math.pi * 5.0) * (1.0 - v_t)
            x = math.sin(ang) * rad_x
            z = math.cos(ang) * rad_z + fold_z
            ap_v.append((x, y, z))
            # v=0 is top of texture (RESTROVERSE crest on chest bib!), v=1 is bottom
            ap_uv.append((u_t, 1.0 - v_t))
    ap_v_arr = np.array(ap_v, dtype=np.float32)
    ap_idx = []
    for r in range(ap_rows):
        for c in range(ap_cols):
            a = r * (ap_cols + 1) + c
            b_ = a + (ap_cols + 1)
            ap_idx.extend([a, a + 1, b_, a + 1, b_ + 1, b_])
    ap_i_arr = np.array(ap_idx, dtype=np.uint32)
    ap_n_arr = compute_smooth_normals(ap_v_arr, ap_i_arr)
    ap_j, ap_w = _blend_chain_y(ap_v_arr, [(25, 0.58), (1, 0.88), (2, 1.08), (3, 1.34)])
    body_prims.append(b.create_primitive(ap_v_arr, ap_n_arr, ap_i_arr, mat_apron, uvs=ap_uv, joints=ap_j, weights=ap_w))

    # 4b. Traditional Chettinad Gold-Bordered Silk Angavastram draped over Left Shoulder
    # Curved cloth ribbon arching from back-left waist -> over left shoulder -> down front-left chest
    ang_rows, ang_cols = 20, 8
    ang_v, ang_uv = [], []
    for r in range(ang_rows + 1):
        t = r / ang_rows  # 0 back -> 0.5 shoulder -> 1 front
        # Smooth arch over shoulder at (x = 0.135, y = 1.48)
        if t < 0.5:
            u_arc = t / 0.5
            y_c = 1.02 + u_arc * 0.48
            z_c = -0.155 * (1.0 - u_arc)
            tilt_n = (0.0, 0.2, -1.0)
        else:
            u_arc = (t - 0.5) / 0.5
            y_c = 1.50 - u_arc * 0.52
            z_c = 0.165 * u_arc
            tilt_n = (0.0, 0.2, 1.0)
        # Shoulder hump lift
        shoulder_lift = math.sin(t * math.pi) * 0.035
        y_c += shoulder_lift
        x_c = 0.135 - 0.015 * math.sin(t * math.pi)
        half_w = 0.068
        for c in range(ang_cols + 1):
            u_w = c / ang_cols
            xo = (u_w - 0.5) * 2.0 * half_w
            zo = 0.008 * math.sin(u_w * math.pi) * (1.0 if t >= 0.5 else -1.0)
            ang_v.append((x_c + xo, y_c, z_c + zo))
            ang_uv.append((u_w, t))
    ang_v_arr = np.array(ang_v, dtype=np.float32)
    ang_idx = []
    for r in range(ang_rows):
        for c in range(ang_cols):
            a = r * (ang_cols + 1) + c
            b_ = a + (ang_cols + 1)
            ang_idx.extend([a, a + 1, b_, a + 1, b_ + 1, b_])
    ang_i_arr = np.array(ang_idx, dtype=np.uint32)
    ang_n_arr = compute_smooth_normals(ang_v_arr, ang_i_arr)
    ang_j, ang_w = _blend_chain_y(ang_v_arr, [(1, 0.96), (2, 1.12), (3, 1.38)])
    body_prims.append(b.create_primitive(ang_v_arr, ang_n_arr, ang_i_arr, mat_angavastram, uvs=ang_uv, joints=ang_j, weights=ang_w))

    # 5. Double-Breasted Gold Buttons (upper chest & coat edge) + Hat Crown Emblem
    btn_parts, btn_j_l, btn_w_l = [], [], []
    for row_y in (1.06, 1.16, 1.26, 1.36):
        for bx in (-0.095, 0.095):
            bm = make_uv_sphere(radius=0.011, rings=8, sectors=12, scale=(1.0, 1.0, 0.55), center=(bx, row_y, 0.145))
            btn_parts.append(bm)
            bj, bw = _blend_chain_y(bm[0], [(2, 1.06), (3, 1.28)])
            btn_j_l.append(bj)
            btn_w_l.append(bw)
    bv, bn, bi, buv = merge_meshes(btn_parts)
    body_prims.append(b.create_primitive(bv, bn, bi, mat_gold, uvs=buv, joints=np.vstack(btn_j_l), weights=np.vstack(btn_w_l)))

    # Tasting spoon in apron pocket
    sp_handle = make_capsule_limb((0.085, 0.72, 0.172), (0.115, 0.88, 0.178), 0.007, 0.009, rings=5, sectors=10)
    sp_bowl = make_uv_sphere(radius=0.018, rings=8, sectors=12, scale=(0.8, 1.2, 0.4), center=(0.117, 0.89, 0.179))
    sp_m = merge_meshes([sp_handle, sp_bowl])
    sp_j, sp_w = _rigid_weights(sp_m[0].shape[0], 1)
    body_prims.append(b.create_primitive(sp_m[0], sp_m[1], sp_m[2], mat_wood_spoon, uvs=sp_m[3], joints=sp_j, weights=sp_w))

    # 6. Sculpted 5-Fingered Hands
    hl_v, hl_n, hl_i, hl_uv, hl_j, hl_w = _build_hand_mesh(1)
    hr_v, hr_n, hr_i, hr_uv, hr_j, hr_w = _build_hand_mesh(-1)
    skin_v, skin_n, skin_i, skin_uv = merge_meshes([(hl_v, hl_n, hl_i, hl_uv), (hr_v, hr_n, hr_i, hr_uv)])
    body_prims.append(b.create_primitive(skin_v, skin_n, skin_i, mat_skin, uvs=skin_uv, joints=np.vstack([hl_j, hr_j]), weights=np.vstack([hl_w, hr_w])))

    # 7. Large Expressive Eyes (iris dead-center on +Z, bright catchlights)
    eye_parts, eye_j_l, eye_w_l = [], [], []
    for side, ej in ((1, 7), (-1, 8)):
        ev, en, ei, _ = make_uv_sphere(radius=0.027, rings=16, sectors=20, center=(0.050 * side, 1.690, 0.116))
        e_uv = np.zeros((ev.shape[0], 2), dtype=np.float32)
        e_uv[:, 0] = np.clip(0.5 + (ev[:, 0] - 0.050 * side) / 0.054, 0.0, 1.0)
        e_uv[:, 1] = np.clip(0.5 - (ev[:, 1] - 1.690) / 0.054, 0.0, 1.0)
        eye_parts.append((ev, en, ei, e_uv))
        j_e, w_e = _rigid_weights(ev.shape[0], ej)
        eye_j_l.append(j_e)
        eye_w_l.append(w_e)
    ev_m, en_m, ei_m, euv_m = merge_meshes(eye_parts)
    body_prims.append(b.create_primitive(ev_m, en_m, ei_m, mat_eye, uvs=euv_m, joints=np.vstack(eye_j_l), weights=np.vstack(eye_w_l)))

    # 8. Sculpted Hair Curls, Expressive Brows, & Charming Mustache
    hair_parts = [
        # Lush crown & back hair peeking warmly beneath toque!
        make_uv_sphere(radius=0.134, rings=16, sectors=22, scale=(1.02, 0.88, 0.92), center=(0.0, 1.735, -0.02)),
        # Sculpted front wavy hair curls at temples & forehead hairline
        make_uv_sphere(radius=0.048, rings=10, sectors=14, scale=(1.25, 0.72, 0.85), center=(0.065, 1.78, 0.085)),
        make_uv_sphere(radius=0.048, rings=10, sectors=14, scale=(1.25, 0.72, 0.85), center=(-0.065, 1.78, 0.085)),
        make_uv_sphere(radius=0.052, rings=10, sectors=14, scale=(1.35, 0.68, 0.85), center=(0.0, 1.79, 0.095)),
        # Sideburns framing cheeks
        make_capsule_limb((0.118, 1.75, 0.028), (0.114, 1.66, 0.032), 0.018, 0.012, rings=6, sectors=10),
        make_capsule_limb((-0.118, 1.75, 0.028), (-0.114, 1.66, 0.032), 0.018, 0.012, rings=6, sectors=10),
        # Raised arched eyebrows cleanly above eye sockets
        make_capsule_limb((0.026, 1.736, 0.122), (0.072, 1.730, 0.110), 0.0085, 0.0065, rings=6, sectors=10, bulge=1.2),
        make_capsule_limb((-0.026, 1.736, 0.122), (-0.072, 1.730, 0.110), 0.0085, 0.0065, rings=6, sectors=10, bulge=1.2),
        # Classic joyful French-chef mustache (sitting above upper lip)
        make_capsule_limb((0.0, 1.644, 0.135), (0.052, 1.638, 0.118), 0.015, 0.007, rings=8, sectors=12, bulge=1.25),
        make_capsule_limb((0.0, 1.644, 0.135), (-0.052, 1.638, 0.118), 0.015, 0.007, rings=8, sectors=12, bulge=1.25),
    ]
    hair_m = merge_meshes(hair_parts)
    hr_j, hr_w = _rigid_weights(hair_m[0].shape[0], 5)
    body_prims.append(b.create_primitive(hair_m[0], hair_m[1], hair_m[2], mat_hair, uvs=hair_m[3], joints=hr_j, weights=hr_w))

    # 9. Seamless Trousers (Pelvis + Continuous Left/Right Trouser Legs)
    pelvis = make_uv_sphere(radius=0.178, rings=12, sectors=20, scale=(1.04, 0.68, 0.78), center=(0.0, 0.88, 0.0))
    pj_p, pw_p = _rigid_weights(pelvis[0].shape[0], 1)
    ll_v, ll_n, ll_i, ll_uv, ll_j, ll_w = _build_seamless_trouser_leg(1)
    lr_v, lr_n, lr_i, lr_uv, lr_j, lr_w = _build_seamless_trouser_leg(-1)
    pants_m = merge_meshes([pelvis, (ll_v, ll_n, ll_i, ll_uv), (lr_v, lr_n, lr_i, lr_uv)])
    body_prims.append(b.create_primitive(pants_m[0], pants_m[1], pants_m[2], mat_pants, uvs=pants_m[3], joints=np.vstack([pj_p, ll_j, lr_j]), weights=np.vstack([pw_p, ll_w, lr_w])))

    # 10. Polished Chef Shoes
    shoe_l = make_uv_sphere(radius=0.070, rings=10, sectors=16, scale=(0.88, 0.65, 1.58), center=(0.10, 0.044, 0.046))
    sl_j, sl_w = _rigid_weights(shoe_l[0].shape[0], 21)
    shoe_r = make_uv_sphere(radius=0.070, rings=10, sectors=16, scale=(0.88, 0.65, 1.58), center=(-0.10, 0.044, 0.046))
    sr_j, sr_w = _rigid_weights(shoe_r[0].shape[0], 24)
    shoes_m = merge_meshes([shoe_l, shoe_r])
    body_prims.append(b.create_primitive(shoes_m[0], shoes_m[1], shoes_m[2], mat_shoes, uvs=shoes_m[3], joints=np.vstack([sl_j, sr_j]), weights=np.vstack([sl_w, sr_w])))

    body_mesh_idx = b.add_mesh("ChefBrunoBodyMesh", body_prims)
    b.add_node("ChefBrunoBody", mesh=body_mesh_idx, skin=skin_idx, parent=root_node)

    # 11. Morph-Targeted Head Mesh
    hv_h, hn_h, hi_h, huv_h, hj_h, hw_h, morphs = _build_head_with_morphs()
    head_prim = b.create_primitive(hv_h, hn_h, hi_h, mat_skin, uvs=huv_h, joints=hj_h, weights=hw_h, morph_targets=morphs)
    head_mesh_idx = b.add_mesh("ChefBrunoHeadMesh", [head_prim], weights=[0.35, 0.0, 0.08, 0.0, 0.18])
    head_mesh_node = b.add_node("ChefBrunoHead", mesh=head_mesh_idx, skin=skin_idx, parent=root_node)

    # 12. Bake All 10 Named Animation Clips
    jmap = {spec[0]: joint_nodes[i] for i, spec in enumerate(JOINT_SPECS)}

    def rot_track(joint_name: str, times: List[float], eulers: List[Tuple[float, float, float]]):
        return {
            "node": jmap[joint_name],
            "path": "rotation",
            "times": times,
            "values": np.array([euler_to_quat(*e) for e in eulers], dtype=np.float32),
        }

    def trans_track(joint_name: str, times: List[float], offsets: List[Tuple[float, float, float]]):
        i = next(idx for idx, s in enumerate(JOINT_SPECS) if s[0] == joint_name)
        p_idx = JOINT_SPECS[i][2]
        base = [
            JOINT_SPECS[i][1][k] - (JOINT_SPECS[p_idx][1][k] if p_idx != -1 else 0.0)
            for k in range(3)
        ]
        vals = np.array([[base[0] + o[0], base[1] + o[1], base[2] + o[2]] for o in offsets], dtype=np.float32)
        return {"node": jmap[joint_name], "path": "translation", "times": times, "values": vals}

    def morph_track(times: List[float], weights_list: List[Tuple[float, float, float, float, float]]):
        return {"node": head_mesh_node, "path": "weights", "times": times, "values": np.array(weights_list, dtype=np.float32)}

    # 1. IdleBreathing
    b.add_animation("IdleBreathing", [
        trans_track("Hips", [0.0, 1.6, 3.2], [(0, 0, 0), (0, 0.012, 0), (0, 0, 0)]),
        rot_track("Chest", [0.0, 1.6, 3.2], [(-0.02, 0, 0), (0.03, 0, 0), (-0.02, 0, 0)]),
        rot_track("Head", [0.0, 1.6, 3.2], [(0.02, 0.03, 0), (-0.01, -0.03, 0), (0.02, 0.03, 0)]),
        rot_track("UpperArm_L", [0.0, 1.6, 3.2], [(0.04, 0, 0.12), (0.0, 0, 0.16), (0.04, 0, 0.12)]),
        rot_track("UpperArm_R", [0.0, 1.6, 3.2], [(0.04, 0, -0.12), (0.0, 0, -0.16), (0.04, 0, -0.12)]),
        rot_track("Forearm_L", [0.0, 1.6, 3.2], [(-0.24, 0, 0), (-0.30, 0, 0), (-0.24, 0, 0)]),
        rot_track("Forearm_R", [0.0, 1.6, 3.2], [(-0.24, 0, 0), (-0.30, 0, 0), (-0.24, 0, 0)]),
        morph_track([0.0, 1.4, 1.52, 1.66, 3.2], [
            (0.42, 0.0, 0.10, 0.0, 0.22),
            (0.45, 0.0, 0.12, 0.0, 0.24),
            (0.45, 1.0, 0.12, 0.0, 0.24),
            (0.45, 0.0, 0.12, 0.0, 0.24),
            (0.42, 0.0, 0.10, 0.0, 0.22),
        ]),
    ])

    # 2. LookingAround
    b.add_animation("LookingAround", [
        rot_track("Spine", [0.0, 1.0, 2.0, 3.0, 4.0], [(0, 0, 0), (0, 0.08, 0), (0, 0, 0), (0, -0.08, 0), (0, 0, 0)]),
        rot_track("Head", [0.0, 1.0, 2.0, 3.0, 4.0], [(0, 0, 0), (-0.04, 0.30, 0.04), (0.02, 0, 0), (-0.03, -0.30, -0.04), (0, 0, 0)]),
        rot_track("Eye_L", [0.0, 1.0, 2.0, 3.0, 4.0], [(0, 0, 0), (0, 0.20, 0), (0, 0, 0), (0, -0.20, 0), (0, 0, 0)]),
        rot_track("Eye_R", [0.0, 1.0, 2.0, 3.0, 4.0], [(0, 0, 0), (0, 0.20, 0), (0, 0, 0), (0, -0.20, 0), (0, 0, 0)]),
        morph_track([0.0, 2.0, 4.0], [(0.38, 0, 0.15, 0, 0.18), (0.50, 0, 0.25, 0, 0.24), (0.38, 0, 0.15, 0, 0.18)]),
    ])

    # 3. LookingAtCamera
    b.add_animation("LookingAtCamera", [
        rot_track("Chest", [0.0, 1.2, 2.4], [(0.02, 0, 0), (0.05, 0, 0), (0.02, 0, 0)]),
        rot_track("Head", [0.0, 1.2, 2.4], [(0.02, 0, 0), (-0.02, 0, 0), (0.02, 0, 0)]),
        rot_track("UpperArm_L", [0.0, 2.4], [(0.05, 0, 0.14), (0.05, 0, 0.14)]),
        rot_track("UpperArm_R", [0.0, 2.4], [(0.05, 0, -0.14), (0.05, 0, -0.14)]),
        morph_track([0.0, 1.2, 2.4], [(0.58, 0, 0.18, 0, 0.30), (0.68, 0, 0.24, 0.04, 0.36), (0.58, 0, 0.18, 0, 0.30)]),
    ])

    # 4. FriendlyWaving
    b.add_animation("FriendlyWaving", [
        rot_track("Spine", [0.0, 0.55, 1.1, 1.65, 2.2], [(0, 0, 0), (0, -0.05, -0.03), (0, 0.02, 0.02), (0, -0.05, -0.03), (0, 0, 0)]),
        rot_track("Head", [0.0, 0.55, 1.1, 1.65, 2.2], [(-0.04, 0, 0.05), (-0.06, -0.04, 0.07), (-0.03, 0.04, -0.04), (-0.06, -0.04, 0.07), (-0.04, 0, 0.05)]),
        rot_track("UpperArm_R", [0.0, 0.35, 1.85, 2.2], [(-0.3, 0, -0.35), (-0.95, 0.2, -1.65), (-0.95, 0.2, -1.65), (-0.3, 0, -0.35)]),
        rot_track("Forearm_R", [0.0, 0.35, 0.72, 1.1, 1.48, 1.85, 2.2], [
            (-0.4, 0, 0), (-1.1, 0, -0.35), (-1.1, 0, 0.40), (-1.1, 0, -0.35), (-1.1, 0, 0.40), (-1.1, 0, -0.25), (-0.4, 0, 0),
        ]),
        rot_track("Hand_R", [0.0, 0.72, 1.1, 1.48, 2.2], [(0, 0, 0), (0, 0, -0.22), (0, 0, 0.22), (0, 0, -0.22), (0, 0, 0)]),
        rot_track("UpperArm_L", [0.0, 1.1, 2.2], [(-0.15, 0, 0.18), (-0.22, 0, 0.22), (-0.15, 0, 0.18)]),
        rot_track("Forearm_L", [0.0, 1.1, 2.2], [(-0.42, 0, 0), (-0.50, 0, 0), (-0.42, 0, 0)]),
        morph_track([0.0, 0.4, 1.8, 2.2], [
            (0.50, 0, 0.15, 0.0, 0.25),
            (0.95, 0, 0.45, 0.20, 0.65),
            (0.95, 0, 0.45, 0.18, 0.65),
            (0.50, 0, 0.15, 0.0, 0.25),
        ]),
    ])

    # 5. WelcomingGesture
    b.add_animation("WelcomingGesture", [
        rot_track("Spine", [0.0, 0.8, 1.8, 2.6], [(0, 0, 0), (0.14, 0, 0), (0.12, 0, 0), (0, 0, 0)]),
        rot_track("Head", [0.0, 0.8, 1.8, 2.6], [(0, 0, 0), (-0.10, 0, 0), (-0.08, 0, 0), (0, 0, 0)]),
        rot_track("UpperArm_L", [0.0, 0.75, 1.85, 2.6], [(-0.1, 0, 0.16), (-0.85, 0.45, 0.68), (-0.85, 0.45, 0.68), (-0.1, 0, 0.16)]),
        rot_track("Forearm_L", [0.0, 0.75, 1.85, 2.6], [(-0.2, 0, 0), (-0.55, 0.3, 0.15), (-0.55, 0.3, 0.15), (-0.2, 0, 0)]),
        rot_track("UpperArm_R", [0.0, 0.75, 1.85, 2.6], [(-0.1, 0, -0.16), (-0.85, -0.45, -0.68), (-0.85, -0.45, -0.68), (-0.1, 0, -0.16)]),
        rot_track("Forearm_R", [0.0, 0.75, 1.85, 2.6], [(-0.2, 0, 0), (-0.55, -0.3, -0.15), (-0.55, -0.3, -0.15), (-0.2, 0, 0)]),
        morph_track([0.0, 0.75, 1.85, 2.6], [
            (0.45, 0, 0.1, 0, 0.2),
            (0.94, 0, 0.38, 0.14, 0.62),
            (0.94, 0, 0.38, 0.14, 0.62),
            (0.45, 0, 0.1, 0, 0.2),
        ]),
    ])

    # 6. PointingEntrance
    b.add_animation("PointingEntrance", [
        rot_track("Spine", [0.0, 0.5, 1.5, 2.0], [(0, 0, 0), (0.04, -0.18, 0), (0.04, -0.18, 0), (0.02, -0.12, 0)]),
        rot_track("Head", [0.0, 0.5, 1.1, 1.6, 2.0], [(0, 0, 0), (0, -0.22, 0.04), (0, 0.05, 0), (0, -0.18, 0.03), (0, 0, 0)]),
        rot_track("UpperArm_R", [0.0, 0.45, 1.55, 2.0], [(-0.2, 0, -0.2), (-0.95, -0.35, -0.95), (-0.98, -0.35, -0.98), (-0.88, -0.32, -0.88)]),
        rot_track("Forearm_R", [0.0, 0.45, 1.55, 2.0], [(-0.3, 0, 0), (-0.25, 0, -0.10), (-0.22, 0, -0.10), (-0.25, 0, -0.10)]),
        rot_track("UpperArm_L", [0.0, 0.45, 2.0], [(-0.1, 0, 0.15), (-0.35, 0, 0.22), (-0.30, 0, 0.20)]),
        rot_track("Forearm_L", [0.0, 0.45, 2.0], [(-0.25, 0, 0), (-0.85, 0, -0.3), (-0.80, 0, -0.25)]),
        morph_track([0.0, 0.5, 2.0], [(0.55, 0, 0.2, 0, 0.28), (0.90, 0, 0.52, 0.12, 0.52), (0.85, 0, 0.42, 0.08, 0.45)]),
    ])

    # 7. ExcitedReaction
    b.add_animation("ExcitedReaction", [
        trans_track("Hips", [0.0, 0.25, 0.5, 0.85, 1.2, 1.8], [(0, 0, 0), (0, -0.04, 0), (0, 0.045, 0), (0, -0.02, 0), (0, 0.035, 0), (0, 0, 0)]),
        rot_track("Chest", [0.0, 0.5, 1.2, 1.8], [(0, 0, 0), (-0.08, 0, 0), (-0.06, 0, 0), (0, 0, 0)]),
        rot_track("Hat", [0.0, 0.3, 0.6, 1.0, 1.8], [(0, 0, 0), (0.08, 0, 0), (-0.10, 0, 0.04), (0.04, 0, -0.03), (0, 0, 0)]),
        rot_track("UpperArm_L", [0.0, 0.45, 1.25, 1.8], [(-0.1, 0, 0.18), (-1.4, 0.2, 1.15), (-1.35, 0.2, 1.1), (-0.1, 0, 0.18)]),
        rot_track("UpperArm_R", [0.0, 0.45, 1.25, 1.8], [(-0.1, 0, -0.18), (-1.4, -0.2, -1.15), (-1.35, -0.2, -1.1), (-0.1, 0, -0.18)]),
        rot_track("Forearm_L", [0.0, 0.45, 1.25, 1.8], [(-0.2, 0, 0), (-0.95, 0, -0.2), (-0.85, 0, -0.15), (-0.2, 0, 0)]),
        rot_track("Forearm_R", [0.0, 0.45, 1.25, 1.8], [(-0.2, 0, 0), (-0.95, 0, 0.2), (-0.85, 0, 0.15), (-0.2, 0, 0)]),
        morph_track([0.0, 0.4, 1.3, 1.8], [
            (0.55, 0, 0.2, 0, 0.3),
            (1.0, 0, 0.72, 0.38, 0.85),
            (1.0, 0, 0.62, 0.30, 0.80),
            (0.55, 0, 0.2, 0, 0.3),
        ]),
    ])

    # 8. Smiling
    b.add_animation("Smiling", [
        rot_track("Head", [0.0, 1.0, 2.0], [(0, 0, 0.02), (-0.04, 0.04, -0.02), (0, 0, 0.02)]),
        morph_track([0.0, 0.6, 1.4, 2.0], [
            (0.58, 0, 0.15, 0.0, 0.32),
            (0.96, 0, 0.35, 0.06, 0.72),
            (0.96, 0, 0.35, 0.06, 0.72),
            (0.58, 0, 0.15, 0.0, 0.32),
        ]),
    ])

    # 9. Blinking
    b.add_animation("Blinking", [
        morph_track([0.0, 0.12, 0.20, 0.35], [
            (0.45, 0.0, 0.12, 0.0, 0.25),
            (0.45, 1.0, 0.12, 0.0, 0.35),
            (0.45, 1.0, 0.12, 0.0, 0.35),
            (0.45, 0.0, 0.12, 0.0, 0.25),
        ]),
    ])

    # 10. TransitionGesture
    b.add_animation("TransitionGesture", [
        rot_track("Spine", [0.0, 0.6, 1.5, 2.4], [(0, 0, 0), (0.12, -0.30, 0), (0.18, -0.45, 0), (0.14, -0.40, 0)]),
        rot_track("Head", [0.0, 0.6, 1.5, 2.4], [(0, 0, 0), (-0.08, 0.18, 0), (-0.12, 0.28, 0.04), (-0.08, 0.25, 0.04)]),
        rot_track("UpperArm_R", [0.0, 0.55, 1.4, 2.4], [(-0.2, 0, -0.2), (-0.9, -0.3, -0.8), (-0.75, -0.85, -0.55), (-0.75, -0.85, -0.55)]),
        rot_track("Forearm_R", [0.0, 0.55, 1.4, 2.4], [(-0.3, 0, 0), (-0.45, 0, 0), (-0.25, -0.2, 0), (-0.25, -0.2, 0)]),
        rot_track("UpperArm_L", [0.0, 0.6, 1.6, 2.4], [(-0.1, 0, 0.15), (-0.4, 0.4, 0.15), (-0.55, 0.65, 0.1), (-0.55, 0.65, 0.1)]),
        rot_track("Forearm_L", [0.0, 0.6, 1.6, 2.4], [(-0.2, 0, 0), (-1.1, 0.4, 0), (-1.25, 0.5, 0), (-1.25, 0.5, 0)]),
        morph_track([0.0, 0.6, 2.4], [
            (0.6, 0, 0.2, 0, 0.3),
            (1.0, 0, 0.48, 0.18, 0.72),
            (0.95, 0, 0.42, 0.12, 0.65),
        ]),
    ])

    # 11. VanakkamGreeting (Traditional respectful hands-together greeting + gentle bow + warm smile)
    b.add_animation("VanakkamGreeting", [
        rot_track("Spine", [0.0, 0.65, 1.75, 2.5], [(0, 0, 0), (0.14, 0, 0), (0.14, 0, 0), (0, 0, 0)]),
        rot_track("Head", [0.0, 0.65, 1.75, 2.5], [(0, 0, 0), (0.08, 0, 0), (0.06, 0, 0), (0, 0, 0)]),
        rot_track("UpperArm_L", [0.0, 0.55, 1.85, 2.5], [(0.04, 0, 0.14), (-0.65, -0.45, 0.28), (-0.65, -0.45, 0.28), (0.04, 0, 0.14)]),
        rot_track("Forearm_L", [0.0, 0.55, 1.85, 2.5], [(-0.24, 0, 0), (-1.45, -0.55, -0.48), (-1.45, -0.55, -0.48), (-0.24, 0, 0)]),
        rot_track("Hand_L", [0.0, 0.55, 1.85, 2.5], [(0, 0, 0), (0.15, 0.35, -0.25), (0.15, 0.35, -0.25), (0, 0, 0)]),
        rot_track("UpperArm_R", [0.0, 0.55, 1.85, 2.5], [(0.04, 0, -0.14), (-0.65, 0.45, -0.28), (-0.65, 0.45, -0.28), (0.04, 0, -0.14)]),
        rot_track("Forearm_R", [0.0, 0.55, 1.85, 2.5], [(-0.24, 0, 0), (-1.45, 0.55, 0.48), (-1.45, 0.55, 0.48), (-0.24, 0, 0)]),
        rot_track("Hand_R", [0.0, 0.55, 1.85, 2.5], [(0, 0, 0), (0.15, -0.35, 0.25), (0.15, -0.35, 0.25), (0, 0, 0)]),
        morph_track([0.0, 0.6, 1.85, 2.5], [
            (0.45, 0, 0.12, 0, 0.25),
            (0.95, 0, 0.42, 0.08, 0.68),
            (0.95, 0, 0.42, 0.08, 0.68),
            (0.45, 0, 0.12, 0, 0.25),
        ]),
    ])

    b.export_glb(filepath)
    print(f"Exported Redesigned Chef Bruno GLB -> {filepath}")


if __name__ == "__main__":
    build_chef_bruno("c:/Users/Admin/Desktop/New folder/restroverse/public/models/chef-bruno.glb")
