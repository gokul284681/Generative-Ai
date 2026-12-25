"""INSUREIQ - The Eternal Saga: Procedural glTF 2.0 (.glb) Binary 3D Asset Compiler.

Generates valid, PBR-textured, multi-node articulated .glb character and environment
assets for Three.js / React Three Fiber when Blender is not installed locally.
Every character has distinct proportions, facial components (eyeballs, eyelids,
eyebrows, jaw, head, ears), body joints, and signature props.
"""

from __future__ import annotations

import json
import math
import struct
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import numpy as np


def _box_mesh(sx: float, sy: float, sz: float) -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
    hx, hy, hz = sx / 2.0, sy / 2.0, sz / 2.0
    faces = [
        # normal, 4 corners
        ((0, 0, 1), [(-hx, -hy, hz), (hx, -hy, hz), (hx, hy, hz), (-hx, hy, hz)]),
        ((0, 0, -1), [(hx, -hy, -hz), (-hx, -hy, -hz), (-hx, hy, -hz), (hx, hy, -hz)]),
        ((1, 0, 0), [(hx, -hy, hz), (hx, -hy, -hz), (hx, hy, -hz), (hx, hy, hz)]),
        ((-1, 0, 0), [(-hx, -hy, -hz), (-hx, -hy, hz), (-hx, hy, hz), (-hx, hy, -hz)]),
        ((0, 1, 0), [(-hx, hy, hz), (hx, hy, hz), (hx, hy, -hz), (-hx, hy, -hz)]),
        ((0, -1, 0), [(-hx, -hy, -hz), (hx, -hy, -hz), (hx, -hy, hz), (-hx, -hy, hz)]),
    ]
    pos, norm, idx = [], [], []
    for n, corners in faces:
        base = len(pos)
        for c in corners:
            pos.append(c)
            norm.append(n)
        idx.extend([base, base + 1, base + 2, base, base + 2, base + 3])
    return np.array(pos, dtype=np.float32), np.array(norm, dtype=np.float32), np.array(idx, dtype=np.uint16)


def _cylinder_mesh(r_bot: float, r_top: float, height: float, segs: int = 14) -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
    pos, norm, idx = [], [], []
    hy = height / 2.0
    for i in range(segs):
        a0 = 2.0 * math.pi * i / segs
        a1 = 2.0 * math.pi * (i + 1) / segs
        ca0, sa0 = math.cos(a0), math.sin(a0)
        ca1, sa1 = math.cos(a1), math.sin(a1)
        nx, nz = math.cos((a0 + a1) / 2.0), math.sin((a0 + a1) / 2.0)
        base = len(pos)
        pos.extend([
            (r_bot * ca0, -hy, r_bot * sa0),
            (r_bot * ca1, -hy, r_bot * sa1),
            (r_top * ca1, hy, r_top * sa1),
            (r_top * ca0, hy, r_top * sa0),
        ])
        norm.extend([(nx, 0.0, nz)] * 4)
        idx.extend([base, base + 1, base + 2, base, base + 2, base + 3])
    # top & bottom caps
    top_center = len(pos)
    pos.append((0.0, hy, 0.0))
    norm.append((0.0, 1.0, 0.0))
    for i in range(segs):
        a0 = 2.0 * math.pi * i / segs
        pos.append((r_top * math.cos(a0), hy, r_top * math.sin(a0)))
        norm.append((0.0, 1.0, 0.0))
    for i in range(segs):
        idx.extend([top_center, top_center + 1 + ((i + 1) % segs), top_center + 1 + i])

    bot_center = len(pos)
    pos.append((0.0, -hy, 0.0))
    norm.append((0.0, -1.0, 0.0))
    for i in range(segs):
        a0 = 2.0 * math.pi * i / segs
        pos.append((r_bot * math.cos(a0), -hy, r_bot * math.sin(a0)))
        norm.append((0.0, -1.0, 0.0))
    for i in range(segs):
        idx.extend([bot_center, bot_center + 1 + i, bot_center + 1 + ((i + 1) % segs)])

    return np.array(pos, dtype=np.float32), np.array(norm, dtype=np.float32), np.array(idx, dtype=np.uint16)


def _sphere_mesh(rx: float, ry: float, rz: float, rings: int = 10, segs: int = 14) -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
    pos, norm, idx = [], [], []
    for r in range(rings + 1):
        phi = math.pi * r / rings
        sp, cp = math.sin(phi), math.cos(phi)
        for s in range(segs + 1):
            theta = 2.0 * math.pi * s / segs
            x = sp * math.cos(theta)
            y = cp
            z = sp * math.sin(theta)
            pos.append((x * rx, y * ry, z * rz))
            l = math.sqrt(x * x + y * y + z * z) or 1.0
            norm.append((x / l, y / l, z / l))
    stride = segs + 1
    for r in range(rings):
        for s in range(segs):
            a = r * stride + s
            b = a + stride
            idx.extend([a, b, a + 1, b, b + 1, a + 1])
    return np.array(pos, dtype=np.float32), np.array(norm, dtype=np.float32), np.array(idx, dtype=np.uint16)


def _torus_arc_mesh(radius: float, tube: float, arc_rad: float, segs: int = 18, tube_segs: int = 8) -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
    pos, norm, idx = [], [], []
    start = -arc_rad / 2.0
    for i in range(segs + 1):
        u = start + arc_rad * (i / segs)
        cu, su = math.cos(u), math.sin(u)
        for j in range(tube_segs + 1):
            v = 2.0 * math.pi * j / tube_segs
            cv, sv = math.cos(v), math.sin(v)
            x = (radius + tube * cv) * cu
            y = (radius + tube * cv) * su
            z = tube * sv
            pos.append((x, y, z))
            norm.append((cv * cu, cv * su, sv))
    stride = tube_segs + 1
    for i in range(segs):
        for j in range(tube_segs):
            a = i * stride + j
            b = a + stride
            idx.extend([a, b, a + 1, b, b + 1, a + 1])
    return np.array(pos, dtype=np.float32), np.array(norm, dtype=np.float32), np.array(idx, dtype=np.uint16)


class GlbBuilder:
    def __init__(self) -> None:
        self.buffer = bytearray()
        self.buffer_views: List[Dict[str, Any]] = []
        self.accessors: List[Dict[str, Any]] = []
        self.materials: List[Dict[str, Any]] = []
        self.meshes: List[Dict[str, Any]] = []
        self.nodes: List[Dict[str, Any]] = []
        self.animations: List[Dict[str, Any]] = []

    def add_material(self, name: str, rgba: Tuple[float, float, float, float], metallic: float = 0.25, roughness: float = 0.45, emissive: Tuple[float, float, float] = (0.0, 0.0, 0.0)) -> int:
        mat: Dict[str, Any] = {
            "name": name,
            "pbrMetallicRoughness": {
                "baseColorFactor": list(rgba),
                "metallicFactor": metallic,
                "roughnessFactor": roughness,
            },
        }
        if any(e > 0 for e in emissive):
            mat["emissiveFactor"] = list(emissive)
        self.materials.append(mat)
        return len(self.materials) - 1

    def _append_bytes(self, data: bytes, target: Optional[int] = None) -> int:
        while len(self.buffer) % 4 != 0:
            self.buffer.append(0)
        offset = len(self.buffer)
        self.buffer.extend(data)
        view: Dict[str, Any] = {"buffer": 0, "byteOffset": offset, "byteLength": len(data)}
        if target is not None:
            view["target"] = target
        self.buffer_views.append(view)
        return len(self.buffer_views) - 1

    def add_mesh(self, name: str, geom: Tuple[np.ndarray, np.ndarray, np.ndarray], material_idx: int) -> int:
        pos, norm, idx = geom
        pos_bv = self._append_bytes(pos.tobytes(), 34962)
        norm_bv = self._append_bytes(norm.tobytes(), 34962)
        idx_bv = self._append_bytes(idx.tobytes(), 34963)

        p_min = pos.min(axis=0).tolist()
        p_max = pos.max(axis=0).tolist()

        pos_acc = len(self.accessors)
        self.accessors.append({
            "bufferView": pos_bv,
            "componentType": 5126,
            "count": len(pos),
            "type": "VEC3",
            "min": [float(x) for x in p_min],
            "max": [float(x) for x in p_max],
        })
        norm_acc = len(self.accessors)
        self.accessors.append({
            "bufferView": norm_bv,
            "componentType": 5126,
            "count": len(norm),
            "type": "VEC3",
        })
        idx_acc = len(self.accessors)
        self.accessors.append({
            "bufferView": idx_bv,
            "componentType": 5123,
            "count": len(idx),
            "type": "SCALAR",
        })

        self.meshes.append({
            "name": name,
            "primitives": [{
                "attributes": {"POSITION": pos_acc, "NORMAL": norm_acc},
                "indices": idx_acc,
                "material": material_idx,
            }],
        })
        return len(self.meshes) - 1

    def add_node(
        self,
        name: str,
        *,
        mesh: Optional[int] = None,
        translation: Tuple[float, float, float] = (0.0, 0.0, 0.0),
        rotation: Tuple[float, float, float, float] = (0.0, 0.0, 0.0, 1.0),
        scale: Tuple[float, float, float] = (1.0, 1.0, 1.0),
        children: Optional[List[int]] = None,
    ) -> int:
        node: Dict[str, Any] = {
            "name": name,
            "translation": list(translation),
            "rotation": list(rotation),
            "scale": list(scale),
        }
        if mesh is not None:
            node["mesh"] = mesh
        if children:
            node["children"] = children
        self.nodes.append(node)
        return len(self.nodes) - 1

    def add_idle_animation(self, name: str, node_idx: int, base_y: float) -> None:
        times = np.array([0.0, 1.5, 3.0], dtype=np.float32)
        translations = np.array([
            [0.0, base_y, 0.0],
            [0.0, base_y + 0.035, 0.0],
            [0.0, base_y, 0.0],
        ], dtype=np.float32)
        t_bv = self._append_bytes(times.tobytes())
        v_bv = self._append_bytes(translations.tobytes())
        t_acc = len(self.accessors)
        self.accessors.append({"bufferView": t_bv, "componentType": 5126, "count": 3, "type": "SCALAR", "min": [0.0], "max": [3.0]})
        v_acc = len(self.accessors)
        self.accessors.append({"bufferView": v_bv, "componentType": 5126, "count": 3, "type": "VEC3"})
        self.animations.append({
            "name": name,
            "samplers": [{"input": t_acc, "output": v_acc, "interpolation": "LINEAR"}],
            "channels": [{"sampler": 0, "target": {"node": node_idx, "path": "translation"}}],
        })

    def write_glb(self, path: Path, root_nodes: List[int]) -> None:
        path.parent.mkdir(parents=True, exist_ok=True)
        while len(self.buffer) % 4 != 0:
            self.buffer.append(0)
        gltf: Dict[str, Any] = {
            "asset": {"version": "2.0", "generator": "INSUREIQ-EternalSaga-GLB-Compiler-1.0"},
            "scene": 0,
            "scenes": [{"nodes": root_nodes}],
            "nodes": self.nodes,
            "meshes": self.meshes,
            "materials": self.materials,
            "accessors": self.accessors,
            "bufferViews": self.buffer_views,
            "buffers": [{"byteLength": len(self.buffer)}],
        }
        if self.animations:
            gltf["animations"] = self.animations

        json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
        while len(json_bytes) % 4 != 0:
            json_bytes += b" "

        total_length = 12 + 8 + len(json_bytes) + 8 + len(self.buffer)
        header = struct.pack("<III", 0x46546C67, 2, total_length)
        json_chunk = struct.pack("<II", len(json_bytes), 0x4E4F534A) + json_bytes
        bin_chunk = struct.pack("<II", len(self.buffer), 0x004E4942) + bytes(self.buffer)
        path.write_bytes(header + json_chunk + bin_chunk)


def _add_animatronic_head(
    b: GlbBuilder,
    *,
    skin_mat: int,
    eye_white_mat: int,
    iris_mat: int,
    gold_mat: int,
    head_rx: float,
    head_ry: float,
    head_rz: float,
    head_y: float,
    has_snout: bool = False,
    has_beak: bool = False,
    has_crown: bool = False,
    ear_size: float = 0.0,
) -> int:
    head_mesh = b.add_mesh("head_cranium", _sphere_mesh(head_rx, head_ry, head_rz), skin_mat)
    jaw_mesh = b.add_mesh("jaw_mesh", _box_mesh(head_rx * 1.05, head_ry * 0.42, head_rz * 0.92), skin_mat)
    eye_mesh = b.add_mesh("eyeball_mesh", _sphere_mesh(0.032, 0.032, 0.032, 6, 8), eye_white_mat)
    iris_mesh = b.add_mesh("iris_mesh", _sphere_mesh(0.017, 0.017, 0.018, 6, 8), iris_mat)
    lid_mesh = b.add_mesh("eyelid_mesh", _box_mesh(0.072, 0.022, 0.048), skin_mat)
    brow_mesh = b.add_mesh("eyebrow_mesh", _box_mesh(0.075, 0.018, 0.028), gold_mat)

    eye_z = head_rz * 0.86
    eye_x = head_rx * 0.44
    eye_y = head_ry * 0.14

    l_iris = b.add_node("left_iris", mesh=iris_mesh, translation=(0.0, 0.0, 0.022))
    r_iris = b.add_node("right_iris", mesh=iris_mesh, translation=(0.0, 0.0, 0.022))
    l_eye = b.add_node("left_eye", mesh=eye_mesh, translation=(-eye_x, eye_y, eye_z), children=[l_iris])
    r_eye = b.add_node("right_eye", mesh=eye_mesh, translation=(eye_x, eye_y, eye_z), children=[r_iris])
    l_lid = b.add_node("left_eyelid", mesh=lid_mesh, translation=(-eye_x, eye_y + 0.026, eye_z + 0.008))
    r_lid = b.add_node("right_eyelid", mesh=lid_mesh, translation=(eye_x, eye_y + 0.026, eye_z + 0.008))
    l_brow = b.add_node("left_eyebrow", mesh=brow_mesh, translation=(-eye_x, eye_y + 0.056, eye_z + 0.014))
    r_brow = b.add_node("right_eyebrow", mesh=brow_mesh, translation=(eye_x, eye_y + 0.056, eye_z + 0.014))
    jaw = b.add_node("jaw", mesh=jaw_mesh, translation=(0.0, -head_ry * 0.56, head_rz * 0.12))

    head_children = [l_eye, r_eye, l_lid, r_lid, l_brow, r_brow, jaw]

    if has_crown:
        crown_mesh = b.add_mesh("crown", _cylinder_mesh(head_rx * 0.85, head_rx * 0.55, 0.19, 10), gold_mat)
        head_children.append(b.add_node("crown_ornament", mesh=crown_mesh, translation=(0.0, head_ry * 0.95, 0.0)))
    if has_snout:
        snout_mesh = b.add_mesh("snout", _sphere_mesh(head_rx * 0.58, head_ry * 0.42, head_rz * 0.58), skin_mat)
        head_children.append(b.add_node("snout_node", mesh=snout_mesh, translation=(0.0, -head_ry * 0.18, head_rz * 0.72)))
    if has_beak:
        beak_mesh = b.add_mesh("beak_upper", _cylinder_mesh(0.06, 0.01, 0.18, 6), gold_mat)
        head_children.append(b.add_node("beak_upper_node", mesh=beak_mesh, translation=(0.0, -0.02, head_rz * 1.1), rotation=(0.707, 0.0, 0.0, 0.707)))
    if ear_size > 0:
        ear_mesh = b.add_mesh("ear", _sphere_mesh(ear_size * 0.5, ear_size, ear_size * 0.35), skin_mat)
        head_children.append(b.add_node("left_ear", mesh=ear_mesh, translation=(-head_rx * 1.02, 0.06, 0.0)))
        head_children.append(b.add_node("right_ear", mesh=ear_mesh, translation=(head_rx * 1.02, 0.06, 0.0)))

    return b.add_node("head", mesh=head_mesh, translation=(0.0, head_y, 0.0), children=head_children)


def build_rama(out_path: Path) -> None:
    b = GlbBuilder()
    indigo = b.add_material("royal_indigo", (0.118, 0.196, 0.451, 1.0), 0.35, 0.42)
    sapphire = b.add_material("sapphire_glow", (0.212, 0.337, 0.659, 1.0), 0.4, 0.3, (0.04, 0.12, 0.28))
    gold = b.add_material("restrained_gold", (0.835, 0.718, 0.486, 1.0), 0.85, 0.22, (0.08, 0.06, 0.02))
    skin = b.add_material("royal_skin", (0.58, 0.45, 0.38, 1.0), 0.05, 0.65)
    eye_w = b.add_material("eye_white", (0.96, 0.97, 1.0, 1.0), 0.0, 0.2)
    iris = b.add_material("celestial_iris", (0.38, 0.55, 0.92, 1.0), 0.2, 0.15, (0.1, 0.22, 0.48))

    plinth = b.add_node("plinth", mesh=b.add_mesh("plinth", _cylinder_mesh(0.65, 0.58, 0.12, 12), indigo), translation=(0.0, 0.06, 0.0))
    leg_m = b.add_mesh("leg", _cylinder_mesh(0.085, 0.10, 0.72, 10), indigo)
    l_leg = b.add_node("left_leg", mesh=leg_m, translation=(-0.15, 0.48, 0.0))
    r_leg = b.add_node("right_leg", mesh=leg_m, translation=(0.15, 0.48, 0.0))

    torso_m = b.add_mesh("torso", _cylinder_mesh(0.20, 0.27, 0.66, 12), indigo)
    chest_m = b.add_mesh("chest_crest", _box_mesh(0.32, 0.24, 0.28), sapphire)
    belt_m = b.add_mesh("gold_belt", _cylinder_mesh(0.22, 0.22, 0.08, 12), gold)

    arm_m = b.add_mesh("upper_arm", _cylinder_mesh(0.068, 0.078, 0.44, 10), skin)
    forearm_m = b.add_mesh("forearm", _cylinder_mesh(0.058, 0.065, 0.38, 10), gold)
    bow_m = b.add_mesh("kodanda_bow", _torus_arc_mesh(0.56, 0.026, math.pi * 0.92), gold)
    arrow_m = b.add_mesh("celestial_arrow", _cylinder_mesh(0.014, 0.014, 0.85, 6), sapphire)
    quiver_m = b.add_mesh("quiver", _cylinder_mesh(0.055, 0.07, 0.54, 8), gold)

    bow_node = b.add_node("kodanda_bow_node", mesh=bow_m, translation=(0.0, -0.34, 0.22))
    l_fore = b.add_node("left_wrist", mesh=forearm_m, translation=(0.0, -0.32, 0.12), children=[bow_node])
    l_arm = b.add_node("left_shoulder", mesh=arm_m, translation=(-0.34, 0.22, 0.0), children=[l_fore])

    arrow_node = b.add_node("celestial_arrow_node", mesh=arrow_m, translation=(0.0, -0.22, 0.24), rotation=(0.707, 0.0, 0.0, 0.707))
    r_fore = b.add_node("right_wrist", mesh=forearm_m, translation=(0.0, -0.32, 0.10), children=[arrow_node])
    r_arm = b.add_node("right_shoulder", mesh=arm_m, translation=(0.34, 0.22, 0.0), children=[r_fore])

    head = _add_animatronic_head(b, skin_mat=skin, eye_white_mat=eye_w, iris_mat=iris, gold_mat=gold, head_rx=0.16, head_ry=0.19, head_rz=0.17, head_y=0.56, has_crown=True)
    quiver = b.add_node("quiver_node", mesh=quiver_m, translation=(0.14, 0.14, -0.22), rotation=(0.0, 0.0, 0.25, 0.968))
    chest = b.add_node("chest_plate", mesh=chest_m, translation=(0.0, 0.12, 0.02))
    belt = b.add_node("waist_belt", mesh=belt_m, translation=(0.0, -0.28, 0.0))

    torso = b.add_node("torso", mesh=torso_m, translation=(0.0, 1.15, 0.0), children=[chest, belt, quiver, l_arm, r_arm, head])
    root = b.add_node("rama_root", children=[plinth, l_leg, r_leg, torso])
    b.add_idle_animation("rama_idle", torso, 1.15)
    b.write_glb(out_path, [root])


def build_hanuman(out_path: Path) -> None:
    b = GlbBuilder()
    ivory = b.add_material("ivory_fur", (0.86, 0.88, 0.95, 1.0), 0.1, 0.7)
    electric = b.add_material("electric_blue", (0.212, 0.337, 0.659, 1.0), 0.35, 0.35, (0.05, 0.14, 0.32))
    gold = b.add_material("gada_gold", (0.835, 0.718, 0.486, 1.0), 0.88, 0.2, (0.09, 0.06, 0.01))
    skin = b.add_material("vanara_face", (0.72, 0.56, 0.46, 1.0), 0.05, 0.6)
    eye_w = b.add_material("eye_white", (0.96, 0.97, 1.0, 1.0), 0.0, 0.2)
    iris = b.add_material("amber_iris", (0.88, 0.64, 0.22, 1.0), 0.2, 0.15, (0.22, 0.14, 0.02))

    plinth = b.add_node("plinth", mesh=b.add_mesh("plinth", _cylinder_mesh(0.68, 0.62, 0.12, 12), electric), translation=(0.0, 0.06, 0.0))
    leg_m = b.add_mesh("leg", _cylinder_mesh(0.105, 0.12, 0.68, 10), ivory)
    l_leg = b.add_node("left_leg", mesh=leg_m, translation=(-0.18, 0.46, 0.0))
    r_leg = b.add_node("right_leg", mesh=leg_m, translation=(0.18, 0.46, 0.0))

    torso_m = b.add_mesh("broad_torso", _cylinder_mesh(0.24, 0.36, 0.70, 12), ivory)
    sash_m = b.add_mesh("electric_sash", _box_mesh(0.46, 0.18, 0.34), electric)
    arm_m = b.add_mesh("muscular_arm", _cylinder_mesh(0.09, 0.105, 0.48, 10), ivory)
    gada_shaft = b.add_mesh("gada_shaft", _cylinder_mesh(0.028, 0.032, 0.65, 8), gold)
    gada_head = b.add_mesh("gada_head", _sphere_mesh(0.14, 0.16, 0.14), gold)

    gada_orb = b.add_node("gada_orb", mesh=gada_head, translation=(0.0, 0.35, 0.0))
    gada = b.add_node("gada_mace", mesh=gada_shaft, translation=(0.0, -0.35, 0.18), rotation=(0.35, 0.0, 0.0, 0.936), children=[gada_orb])
    r_arm = b.add_node("right_shoulder", mesh=arm_m, translation=(0.44, 0.22, 0.0), children=[gada])
    l_arm = b.add_node("left_shoulder", mesh=arm_m, translation=(-0.44, 0.22, 0.0))

    tail_seg = b.add_mesh("tail_seg", _cylinder_mesh(0.035, 0.025, 0.55, 8), ivory)
    tail_tip = b.add_node("tail_tip", mesh=b.add_mesh("tail_tip_m", _sphere_mesh(0.05, 0.06, 0.05), gold), translation=(0.0, 0.30, 0.0))
    tail = b.add_node("tail_base", mesh=tail_seg, translation=(0.0, -0.18, -0.32), rotation=(-0.48, 0.0, 0.0, 0.877), children=[tail_tip])

    head = _add_animatronic_head(b, skin_mat=skin, eye_white_mat=eye_w, iris_mat=iris, gold_mat=gold, head_rx=0.18, head_ry=0.19, head_rz=0.19, head_y=0.58, has_snout=True, has_crown=True, ear_size=0.075)
    sash = b.add_node("sash", mesh=sash_m, translation=(0.0, 0.08, 0.02))
    torso = b.add_node("torso", mesh=torso_m, translation=(0.0, 1.12, 0.0), children=[sash, l_arm, r_arm, tail, head])
    root = b.add_node("hanuman_root", children=[plinth, l_leg, r_leg, torso])
    b.add_idle_animation("hanuman_idle", torso, 1.12)
    b.write_glb(out_path, [root])


def build_lakshmana(out_path: Path) -> None:
    b = GlbBuilder()
    armor = b.add_material("sentinel_emerald_indigo", (0.11, 0.29, 0.42, 1.0), 0.45, 0.32)
    pale = b.add_material("pale_sapphire", (0.569, 0.675, 0.922, 1.0), 0.25, 0.4, (0.04, 0.08, 0.18))
    gold = b.add_material("gold_trim", (0.835, 0.718, 0.486, 1.0), 0.85, 0.22)
    skin = b.add_material("skin", (0.63, 0.50, 0.42, 1.0), 0.05, 0.62)
    eye_w = b.add_material("eye_white", (0.96, 0.97, 1.0, 1.0), 0.0, 0.2)
    iris = b.add_material("ice_iris", (0.38, 0.78, 0.88, 1.0), 0.2, 0.15, (0.06, 0.18, 0.24))

    plinth = b.add_node("plinth", mesh=b.add_mesh("plinth", _cylinder_mesh(0.62, 0.55, 0.12, 8), armor), translation=(0.0, 0.06, 0.0))
    leg_m = b.add_mesh("leg", _cylinder_mesh(0.08, 0.095, 0.74, 8), armor)
    l_leg = b.add_node("left_leg", mesh=leg_m, translation=(-0.14, 0.49, 0.0))
    r_leg = b.add_node("right_leg", mesh=leg_m, translation=(0.14, 0.49, 0.0))

    torso_m = b.add_mesh("torso", _cylinder_mesh(0.18, 0.25, 0.68, 8), armor)
    pauldron_m = b.add_mesh("pauldron", _box_mesh(0.16, 0.10, 0.22), gold)
    arm_m = b.add_mesh("arm", _cylinder_mesh(0.06, 0.07, 0.44, 8), armor)
    shield_m = b.add_mesh("truth_shield", _cylinder_mesh(0.28, 0.28, 0.04, 8), pale)
    scroll_m = b.add_mesh("twin_scroll", _cylinder_mesh(0.04, 0.04, 0.34, 8), gold)

    shield_node = b.add_node("truth_shield", mesh=shield_m, translation=(-0.12, -0.30, 0.18), rotation=(0.707, 0.0, 0.0, 0.707))
    l_arm = b.add_node("left_shoulder", mesh=arm_m, translation=(-0.32, 0.24, 0.0), children=[shield_node])
    scroll_node = b.add_node("calibrator_scroll", mesh=scroll_m, translation=(0.04, -0.32, 0.14))
    r_arm = b.add_node("right_shoulder", mesh=arm_m, translation=(0.32, 0.24, 0.0), children=[scroll_node])

    l_p = b.add_node("left_pauldron", mesh=pauldron_m, translation=(-0.29, 0.34, 0.0))
    r_p = b.add_node("right_pauldron", mesh=pauldron_m, translation=(0.29, 0.34, 0.0))
    head = _add_animatronic_head(b, skin_mat=skin, eye_white_mat=eye_w, iris_mat=iris, gold_mat=gold, head_rx=0.15, head_ry=0.185, head_rz=0.16, head_y=0.56, has_crown=False)
    torso = b.add_node("torso", mesh=torso_m, translation=(0.0, 1.16, 0.0), children=[l_p, r_p, l_arm, r_arm, head])
    root = b.add_node("lakshmana_root", children=[plinth, l_leg, r_leg, torso])
    b.add_idle_animation("lakshmana_idle", torso, 1.16)
    b.write_glb(out_path, [root])


def build_jatayu(out_path: Path) -> None:
    b = GlbBuilder()
    obsidian = b.add_material("obsidian_plumage", (0.08, 0.13, 0.27, 1.0), 0.35, 0.38)
    sapphire = b.add_material("sapphire_feather", (0.384, 0.525, 0.839, 1.0), 0.45, 0.28, (0.04, 0.1, 0.25))
    gold = b.add_material("beak_gold", (0.835, 0.718, 0.486, 1.0), 0.85, 0.2)
    eye_w = b.add_material("eye_white", (0.98, 0.98, 1.0, 1.0), 0.0, 0.15)
    iris = b.add_material("eagle_iris", (0.95, 0.72, 0.18, 1.0), 0.3, 0.1, (0.28, 0.18, 0.02))

    perch = b.add_node("perch", mesh=b.add_mesh("perch", _cylinder_mesh(0.55, 0.45, 0.24, 10), obsidian), translation=(0.0, 0.12, 0.0))
    body_m = b.add_mesh("avian_body", _sphere_mesh(0.28, 0.42, 0.32), obsidian)
    wing_in_m = b.add_mesh("wing_inner", _box_mesh(0.56, 0.06, 0.34), obsidian)
    wing_out_m = b.add_mesh("wing_outer", _box_mesh(0.52, 0.04, 0.24), sapphire)
    feather_m = b.add_mesh("primary_feather", _box_mesh(0.28, 0.025, 0.09), gold)

    lw_feathers = [b.add_node(f"lw_f{i}", mesh=feather_m, translation=(-0.28, 0.0, -0.06 + i * 0.07)) for i in range(3)]
    rw_feathers = [b.add_node(f"rw_f{i}", mesh=feather_m, translation=(0.28, 0.0, -0.06 + i * 0.07)) for i in range(3)]
    l_wing_outer = b.add_node("left_wing_outer", mesh=wing_out_m, translation=(-0.50, 0.04, -0.02), children=lw_feathers)
    r_wing_outer = b.add_node("right_wing_outer", mesh=wing_out_m, translation=(0.50, 0.04, -0.02), children=rw_feathers)
    l_wing = b.add_node("left_wing", mesh=wing_in_m, translation=(-0.44, 0.18, -0.05), children=[l_wing_outer])
    r_wing = b.add_node("right_wing", mesh=wing_in_m, translation=(0.44, 0.18, -0.05), children=[r_wing_outer])

    talon_m = b.add_mesh("talon", _cylinder_mesh(0.05, 0.07, 0.36, 6), gold)
    l_talon = b.add_node("left_talon", mesh=talon_m, translation=(-0.15, 0.40, 0.04))
    r_talon = b.add_node("right_talon", mesh=talon_m, translation=(0.15, 0.40, 0.04))

    head = _add_animatronic_head(b, skin_mat=obsidian, eye_white_mat=eye_w, iris_mat=iris, gold_mat=gold, head_rx=0.16, head_ry=0.16, head_rz=0.19, head_y=0.52, has_beak=True, has_crown=True)
    body = b.add_node("torso", mesh=body_m, translation=(0.0, 0.92, 0.0), children=[l_wing, r_wing, head])
    root = b.add_node("jatayu_root", children=[perch, l_talon, r_talon, body])
    b.add_idle_animation("jatayu_idle", body, 0.92)
    b.write_glb(out_path, [root])


def build_jambavan(out_path: Path) -> None:
    b = GlbBuilder()
    fur = b.add_material("sage_indigo_fur", (0.15, 0.21, 0.38, 1.0), 0.12, 0.72)
    stole = b.add_material("library_pale_blue", (0.569, 0.675, 0.922, 1.0), 0.2, 0.48)
    gold = b.add_material("astrolabe_gold", (0.835, 0.718, 0.486, 1.0), 0.88, 0.22, (0.1, 0.07, 0.02))
    eye_w = b.add_material("eye_white", (0.96, 0.97, 1.0, 1.0), 0.0, 0.2)
    iris = b.add_material("wisdom_iris", (0.62, 0.78, 0.98, 1.0), 0.25, 0.15, (0.1, 0.2, 0.35))

    plinth = b.add_node("plinth", mesh=b.add_mesh("plinth", _cylinder_mesh(0.72, 0.66, 0.14, 12), fur), translation=(0.0, 0.07, 0.0))
    leg_m = b.add_mesh("leg", _cylinder_mesh(0.13, 0.15, 0.58, 10), fur)
    l_leg = b.add_node("left_leg", mesh=leg_m, translation=(-0.22, 0.42, 0.0))
    r_leg = b.add_node("right_leg", mesh=leg_m, translation=(0.22, 0.42, 0.0))

    torso_m = b.add_mesh("sage_torso", _sphere_mesh(0.40, 0.45, 0.34), fur)
    stole_m = b.add_mesh("sage_stole", _box_mesh(0.52, 0.48, 0.16), stole)
    arm_m = b.add_mesh("sage_arm", _cylinder_mesh(0.10, 0.12, 0.48, 10), fur)
    staff_m = b.add_mesh("archive_staff", _cylinder_mesh(0.025, 0.03, 1.45, 8), gold)
    ring_m = b.add_mesh("astrolabe_ring", _torus_arc_mesh(0.14, 0.018, math.pi * 1.98), gold)

    astrolabe = b.add_node("astrolabe_ring", mesh=ring_m, translation=(0.0, 0.76, 0.0))
    staff = b.add_node("archive_staff", mesh=staff_m, translation=(0.12, -0.08, 0.22), children=[astrolabe])
    r_arm = b.add_node("right_shoulder", mesh=arm_m, translation=(0.45, 0.12, 0.0), children=[staff])
    l_arm = b.add_node("left_shoulder", mesh=arm_m, translation=(-0.45, 0.12, 0.0))

    head = _add_animatronic_head(b, skin_mat=fur, eye_white_mat=eye_w, iris_mat=iris, gold_mat=gold, head_rx=0.22, head_ry=0.20, head_rz=0.21, head_y=0.54, has_snout=True, ear_size=0.07)
    stole_n = b.add_node("stole", mesh=stole_m, translation=(0.0, 0.08, 0.24))
    torso = b.add_node("torso", mesh=torso_m, translation=(0.0, 1.02, 0.0), children=[stole_n, l_arm, r_arm, head])
    root = b.add_node("jambavan_root", children=[plinth, l_leg, r_leg, torso])
    b.add_idle_animation("jambavan_idle", torso, 1.02)
    b.write_glb(out_path, [root])


def build_vanara_sena(out_path: Path) -> None:
    b = GlbBuilder()
    fur = b.add_material("scout_sapphire_fur", (0.24, 0.36, 0.68, 1.0), 0.2, 0.55)
    tunic = b.add_material("scout_tunic", (0.118, 0.196, 0.451, 1.0), 0.35, 0.38)
    gold = b.add_material("sigil_gold", (0.835, 0.718, 0.486, 1.0), 0.85, 0.22)
    visor = b.add_material("holo_visor", (0.569, 0.675, 0.922, 1.0), 0.2, 0.15, (0.12, 0.24, 0.52))
    eye_w = b.add_material("eye_white", (0.96, 0.97, 1.0, 1.0), 0.0, 0.2)
    iris = b.add_material("iris", (0.45, 0.72, 0.98, 1.0), 0.2, 0.15)

    plinth = b.add_node("plinth", mesh=b.add_mesh("plinth", _cylinder_mesh(0.45, 0.40, 0.09, 10), tunic), translation=(0.0, 0.045, 0.0))
    leg_m = b.add_mesh("leg", _cylinder_mesh(0.065, 0.08, 0.50, 8), fur)
    l_leg = b.add_node("left_leg", mesh=leg_m, translation=(-0.12, 0.34, 0.0))
    r_leg = b.add_node("right_leg", mesh=leg_m, translation=(0.12, 0.34, 0.0))

    torso_m = b.add_mesh("scout_torso", _cylinder_mesh(0.16, 0.21, 0.48, 10), tunic)
    arm_m = b.add_mesh("scout_arm", _cylinder_mesh(0.052, 0.06, 0.36, 8), fur)
    slate_m = b.add_mesh("data_slate", _box_mesh(0.24, 0.18, 0.025), visor)
    tail_m = b.add_mesh("scout_tail", _cylinder_mesh(0.025, 0.018, 0.45, 6), fur)

    slate = b.add_node("data_slate", mesh=slate_m, translation=(0.0, -0.22, 0.16))
    l_arm = b.add_node("left_shoulder", mesh=arm_m, translation=(-0.25, 0.14, 0.0))
    r_arm = b.add_node("right_shoulder", mesh=arm_m, translation=(0.25, 0.14, 0.0), children=[slate])
    tail = b.add_node("tail_base", mesh=tail_m, translation=(0.0, -0.14, -0.22), rotation=(-0.5, 0.0, 0.0, 0.866))

    head = _add_animatronic_head(b, skin_mat=fur, eye_white_mat=eye_w, iris_mat=iris, gold_mat=gold, head_rx=0.14, head_ry=0.145, head_rz=0.15, head_y=0.42, has_snout=True, ear_size=0.065)
    torso = b.add_node("torso", mesh=torso_m, translation=(0.0, 0.84, 0.0), children=[l_arm, r_arm, tail, head])
    root = b.add_node("vanara_root", children=[plinth, l_leg, r_leg, torso])
    b.add_idle_animation("vanara_idle", torso, 0.84)
    b.write_glb(out_path, [root])


def build_sita(out_path: Path) -> None:
    """Articulated 3D sculpture rig of Goddess Sita matching the carved temple shrine reference."""
    b = GlbBuilder()
    skin = b.add_material("sita_skin", (0.86, 0.72, 0.62, 1.0), 0.1, 0.42)
    silk = b.add_material("sita_crimson_silk", (0.68, 0.14, 0.22, 1.0), 0.28, 0.4)
    gold = b.add_material("sita_gold_ornament", (0.88, 0.74, 0.36, 1.0), 0.9, 0.2, (0.06, 0.04, 0.01))
    stone = b.add_material("temple_plinth_stone", (0.48, 0.39, 0.28, 1.0), 0.12, 0.78)
    lotus_flame = b.add_material("lotus_flame", (1.0, 0.78, 0.28, 1.0), 0.2, 0.2, (0.85, 0.45, 0.08))
    eye_w = b.add_material("eye_white", (0.96, 0.97, 1.0, 1.0), 0.0, 0.2)
    iris = b.add_material("iris", (0.28, 0.18, 0.12, 1.0), 0.2, 0.15)

    plinth = b.add_node("plinth", mesh=b.add_mesh("plinth", _cylinder_mesh(0.56, 0.48, 0.18, 14), stone), translation=(0.0, 0.09, 0.0))
    skirt_m = b.add_mesh("saree_drape", _cylinder_mesh(0.28, 0.17, 0.78, 14), silk)
    skirt = b.add_node("saree_drape", mesh=skirt_m, translation=(0.0, 0.56, 0.0))
    torso_m = b.add_mesh("sita_torso", _cylinder_mesh(0.15, 0.19, 0.44, 12), silk)
    pallu_m = b.add_mesh("pallu_sash", _box_mesh(0.16, 0.46, 0.04), gold)
    pallu = b.add_node("gold_pallu", mesh=pallu_m, translation=(-0.09, 0.03, 0.13), rotation=(0.0, 0.0, 0.18, 0.98))

    arm_m = b.add_mesh("sita_arm", _cylinder_mesh(0.045, 0.055, 0.38, 10), skin)
    lamp_m = b.add_mesh("diya_lamp", _cylinder_mesh(0.08, 0.11, 0.07, 10), gold)
    flame_m = b.add_mesh("diya_flame", _sphere_mesh(0.045, 0.07, 0.045, 8, 10), lotus_flame)
    flame = b.add_node("diya_flame", mesh=flame_m, translation=(0.0, 0.06, 0.0))
    lamp = b.add_node("lotus_lamp", mesh=lamp_m, translation=(0.0, -0.18, 0.16), children=[flame])

    l_arm = b.add_node("left_shoulder", mesh=arm_m, translation=(-0.23, 0.14, 0.0))
    r_arm = b.add_node("right_shoulder", mesh=arm_m, translation=(0.23, 0.14, 0.05), children=[lamp])

    head = _add_animatronic_head(b, skin_mat=skin, eye_white_mat=eye_w, iris_mat=iris, gold_mat=gold, head_rx=0.14, head_ry=0.17, head_rz=0.155, head_y=0.46, has_crown=True)
    torso = b.add_node("torso", mesh=torso_m, translation=(0.0, 1.08, 0.0), children=[pallu, l_arm, r_arm, head])
    root = b.add_node("sita_root", children=[plinth, skirt, torso])
    b.add_idle_animation("sita_idle", torso, 1.08)
    b.write_glb(out_path, [root])


def build_bharata(out_path: Path) -> None:
    """Articulated 3D custodian Bharata holding the golden Paduka governance relic."""
    b = GlbBuilder()
    skin = b.add_material("bharata_skin", (0.76, 0.62, 0.54, 1.0), 0.12, 0.45)
    tunic = b.add_material("nandigram_robe", (0.85, 0.56, 0.24, 1.0), 0.25, 0.5)
    gold = b.add_material("paduka_gold", (0.88, 0.74, 0.36, 1.0), 0.9, 0.2, (0.07, 0.04, 0.01))
    stone = b.add_material("nandigram_stone", (0.28, 0.24, 0.22, 1.0), 0.15, 0.75)
    eye_w = b.add_material("eye_white", (0.96, 0.97, 1.0, 1.0), 0.0, 0.2)
    iris = b.add_material("iris", (0.25, 0.2, 0.15, 1.0), 0.2, 0.15)

    plinth = b.add_node("plinth", mesh=b.add_mesh("plinth", _cylinder_mesh(0.54, 0.46, 0.16, 12), stone), translation=(0.0, 0.08, 0.0))
    leg_m = b.add_mesh("leg", _cylinder_mesh(0.08, 0.095, 0.72, 10), tunic)
    l_leg = b.add_node("left_leg", mesh=leg_m, translation=(-0.13, 0.5, 0.0))
    r_leg = b.add_node("right_leg", mesh=leg_m, translation=(0.13, 0.5, 0.0))
    torso_m = b.add_mesh("bharata_torso", _cylinder_mesh(0.18, 0.22, 0.56, 12), tunic)
    arm_m = b.add_mesh("arm", _cylinder_mesh(0.055, 0.065, 0.42, 10), skin)
    paduka_dais = b.add_node("paduka_cushion", mesh=b.add_mesh("cushion", _box_mesh(0.24, 0.06, 0.18), gold), translation=(0.0, -0.18, 0.2))
    l_arm = b.add_node("left_shoulder", mesh=arm_m, translation=(-0.27, 0.18, 0.04))
    r_arm = b.add_node("right_shoulder", mesh=arm_m, translation=(0.27, 0.18, 0.04), children=[paduka_dais])

    head = _add_animatronic_head(b, skin_mat=skin, eye_white_mat=eye_w, iris_mat=iris, gold_mat=gold, head_rx=0.14, head_ry=0.175, head_rz=0.155, head_y=0.48, has_crown=False, ear_size=0.04)
    torso = b.add_node("torso", mesh=torso_m, translation=(0.0, 1.14, 0.0), children=[l_arm, r_arm, head])
    root = b.add_node("bharata_root", children=[plinth, l_leg, r_leg, torso])
    b.add_idle_animation("bharata_idle", torso, 1.14)
    b.write_glb(out_path, [root])


def build_vibhishana(out_path: Path) -> None:
    """Articulated 3D Risk Intelligence scholar-advisor Vibhishana."""
    b = GlbBuilder()
    skin = b.add_material("vibhishana_skin", (0.34, 0.46, 0.62, 1.0), 0.18, 0.4)
    robe = b.add_material("counsel_sapphire", (0.14, 0.24, 0.52, 1.0), 0.35, 0.35)
    gold = b.add_material("crown_gold", (0.85, 0.72, 0.42, 1.0), 0.9, 0.22, (0.05, 0.03, 0.01))
    crystal = b.add_material("truth_prism", (0.08, 0.82, 0.96, 1.0), 0.2, 0.1, (0.05, 0.65, 0.9))
    stone = b.add_material("lanka_dharma_plinth", (0.18, 0.22, 0.36, 1.0), 0.25, 0.6)
    eye_w = b.add_material("eye_white", (0.96, 0.97, 1.0, 1.0), 0.0, 0.2)
    iris = b.add_material("iris", (0.95, 0.75, 0.25, 1.0), 0.2, 0.15)

    plinth = b.add_node("plinth", mesh=b.add_mesh("plinth", _cylinder_mesh(0.56, 0.48, 0.16, 12), stone), translation=(0.0, 0.08, 0.0))
    leg_m = b.add_mesh("leg", _cylinder_mesh(0.085, 0.1, 0.76, 10), robe)
    l_leg = b.add_node("left_leg", mesh=leg_m, translation=(-0.14, 0.54, 0.0))
    r_leg = b.add_node("right_leg", mesh=leg_m, translation=(0.14, 0.54, 0.0))
    torso_m = b.add_mesh("vib_torso", _cylinder_mesh(0.2, 0.25, 0.6, 12), robe)
    arm_m = b.add_mesh("arm", _cylinder_mesh(0.058, 0.068, 0.44, 10), skin)
    orb = b.add_node("truth_orb", mesh=b.add_mesh("orb", _sphere_mesh(0.09, 0.12, 0.09), crystal), translation=(0.0, -0.22, 0.18))
    l_arm = b.add_node("left_shoulder", mesh=arm_m, translation=(-0.3, 0.2, 0.0))
    r_arm = b.add_node("right_shoulder", mesh=arm_m, translation=(0.3, 0.2, 0.04), children=[orb])

    head = _add_animatronic_head(b, skin_mat=skin, eye_white_mat=eye_w, iris_mat=iris, gold_mat=gold, head_rx=0.145, head_ry=0.18, head_rz=0.16, head_y=0.5, has_crown=True, ear_size=0.05)
    torso = b.add_node("torso", mesh=torso_m, translation=(0.0, 1.2, 0.0), children=[l_arm, r_arm, head])
    root = b.add_node("vibhishana_root", children=[plinth, l_leg, r_leg, torso])
    b.add_idle_animation("vibhishana_idle", torso, 1.2)
    b.write_glb(out_path, [root])


def build_sugriva(out_path: Path) -> None:
    """Articulated 3D Kishkindha King Sugriva with royal golden crown and command staff."""
    b = GlbBuilder()
    fur = b.add_material("sugriva_copper_fur", (0.68, 0.42, 0.22, 1.0), 0.15, 0.65)
    armor = b.add_material("kishkindha_armor", (0.22, 0.36, 0.56, 1.0), 0.5, 0.35)
    gold = b.add_material("sugriva_gold", (0.9, 0.75, 0.38, 1.0), 0.9, 0.2, (0.06, 0.04, 0.01))
    stone = b.add_material("mountain_plinth", (0.36, 0.3, 0.24, 1.0), 0.15, 0.8)
    eye_w = b.add_material("eye_white", (0.96, 0.97, 1.0, 1.0), 0.0, 0.2)
    iris = b.add_material("iris", (0.85, 0.55, 0.15, 1.0), 0.2, 0.15)

    plinth = b.add_node("plinth", mesh=b.add_mesh("plinth", _cylinder_mesh(0.58, 0.5, 0.16, 12), stone), translation=(0.0, 0.08, 0.0))
    leg_m = b.add_mesh("leg", _cylinder_mesh(0.09, 0.11, 0.68, 10), fur)
    l_leg = b.add_node("left_leg", mesh=leg_m, translation=(-0.16, 0.48, 0.0))
    r_leg = b.add_node("right_leg", mesh=leg_m, translation=(0.16, 0.48, 0.0))
    torso_m = b.add_mesh("sugriva_torso", _cylinder_mesh(0.22, 0.28, 0.58, 12), armor)
    arm_m = b.add_mesh("arm", _cylinder_mesh(0.068, 0.08, 0.45, 10), fur)
    staff = b.add_node("arch_staff", mesh=b.add_mesh("staff", _cylinder_mesh(0.025, 0.025, 1.35, 8), gold), translation=(0.04, -0.05, 0.12))
    tail = b.add_node("tail_base", mesh=b.add_mesh("tail", _cylinder_mesh(0.032, 0.02, 0.58, 8), fur), translation=(0.0, -0.18, -0.26), rotation=(-0.55, 0.0, 0.0, 0.83))
    l_arm = b.add_node("left_shoulder", mesh=arm_m, translation=(-0.34, 0.2, 0.0))
    r_arm = b.add_node("right_shoulder", mesh=arm_m, translation=(0.34, 0.2, 0.02), children=[staff])

    head = _add_animatronic_head(b, skin_mat=fur, eye_white_mat=eye_w, iris_mat=iris, gold_mat=gold, head_rx=0.16, head_ry=0.17, head_rz=0.175, head_y=0.48, has_snout=True, has_crown=True, ear_size=0.075)
    torso = b.add_node("torso", mesh=torso_m, translation=(0.0, 1.12, 0.0), children=[l_arm, r_arm, tail, head])
    root = b.add_node("sugriva_root", children=[plinth, l_leg, r_leg, torso])
    b.add_idle_animation("sugriva_idle", torso, 1.12)
    b.write_glb(out_path, [root])


def build_ravana(out_path: Path) -> None:
    """Articulated 3D Lanka Adversary / Anomaly Simulator rig (respectful classical armor)."""
    b = GlbBuilder()
    skin = b.add_material("ravana_skin", (0.48, 0.36, 0.32, 1.0), 0.18, 0.45)
    armor = b.add_material("lanka_obsidian_armor", (0.24, 0.08, 0.12, 1.0), 0.55, 0.3)
    gold = b.add_material("lanka_imperial_gold", (0.9, 0.7, 0.28, 1.0), 0.92, 0.2, (0.08, 0.04, 0.01))
    ember = b.add_material("anomaly_ember", (0.96, 0.34, 0.12, 1.0), 0.25, 0.2, (0.85, 0.2, 0.04))
    basalt = b.add_material("lanka_basalt_plinth", (0.14, 0.11, 0.14, 1.0), 0.2, 0.72)
    eye_w = b.add_material("eye_white", (0.96, 0.97, 1.0, 1.0), 0.0, 0.2)
    iris = b.add_material("iris", (0.92, 0.24, 0.18, 1.0), 0.2, 0.15)

    plinth = b.add_node("plinth", mesh=b.add_mesh("plinth", _cylinder_mesh(0.64, 0.56, 0.18, 12), basalt), translation=(0.0, 0.09, 0.0))
    leg_m = b.add_mesh("leg", _cylinder_mesh(0.105, 0.125, 0.8, 10), armor)
    l_leg = b.add_node("left_leg", mesh=leg_m, translation=(-0.17, 0.58, 0.0))
    r_leg = b.add_node("right_leg", mesh=leg_m, translation=(0.17, 0.58, 0.0))
    torso_m = b.add_mesh("ravana_torso", _cylinder_mesh(0.25, 0.34, 0.68, 12), armor)
    cape = b.add_node("gold_pallu", mesh=b.add_mesh("cape", _box_mesh(0.56, 0.78, 0.04), ember), translation=(0.0, 0.02, -0.26))
    arm_m = b.add_mesh("arm", _cylinder_mesh(0.075, 0.09, 0.48, 10), skin)
    sword = b.add_node("chandrahasa_blade", mesh=b.add_mesh("blade", _box_mesh(0.05, 0.78, 0.02), gold), translation=(0.0, -0.24, 0.24), rotation=(0.45, 0.0, 0.0, 0.89))
    l_arm = b.add_node("left_shoulder", mesh=arm_m, translation=(-0.4, 0.24, 0.0))
    r_arm = b.add_node("right_shoulder", mesh=arm_m, translation=(0.4, 0.24, 0.0), children=[sword])

    head = _add_animatronic_head(b, skin_mat=skin, eye_white_mat=eye_w, iris_mat=iris, gold_mat=gold, head_rx=0.16, head_ry=0.19, head_rz=0.17, head_y=0.54, has_crown=True, ear_size=0.055)
    torso = b.add_node("torso", mesh=torso_m, translation=(0.0, 1.28, 0.0), children=[cape, l_arm, r_arm, head])
    root = b.add_node("ravana_root", children=[plinth, l_leg, r_leg, torso])
    b.add_idle_animation("ravana_idle", torso, 1.28)
    b.write_glb(out_path, [root])


def build_environment_prop(out_path: Path, kind: str) -> None:
    b = GlbBuilder()
    stone = b.add_material("ayodhya_stone", (0.067, 0.11, 0.275, 1.0), 0.2, 0.6)
    indigo = b.add_material("indigo_pillar", (0.118, 0.196, 0.451, 1.0), 0.35, 0.4)
    gold = b.add_material("temple_gold", (0.835, 0.718, 0.486, 1.0), 0.88, 0.22, (0.06, 0.04, 0.01))
    glow = b.add_material("celestial_energy", (0.384, 0.525, 0.839, 1.0), 0.4, 0.2, (0.14, 0.24, 0.55))

    nodes: List[int] = []
    if kind == "sanctuary_diorama_hall":
        # Monumental indoor dark-ride temple sanctuary modeled on the reference diorama
        sandstone = b.add_material("carved_sandstone", (0.48, 0.39, 0.27, 1.0), 0.12, 0.78)
        cyan_river = b.add_material("subterranean_river", (0.04, 0.78, 0.96, 1.0), 0.25, 0.15, (0.05, 0.55, 0.85))
        diya_fire = b.add_material("brazier_fire", (1.0, 0.68, 0.2, 1.0), 0.2, 0.2, (0.95, 0.48, 0.08))

        # Cyan subterranean glowing canal floor + carved stone bridge
        nodes.append(b.add_node("river_basin", mesh=b.add_mesh("river", _cylinder_mesh(4.8, 4.8, 0.08, 24), cyan_river), translation=(0.0, -0.04, 0.4)))
        nodes.append(b.add_node("arch_bridge", mesh=b.add_mesh("bridge", _box_mesh(2.6, 0.24, 1.15), sandstone), translation=(1.6, 0.18, 2.2), rotation=(0.0, -0.22, 0.0, 0.975)))
        # Central tiered royal podium + gopuram backdrop tower
        nodes.append(b.add_node("central_dais_base", mesh=b.add_mesh("dais1", _box_mesh(2.1, 0.45, 1.8), sandstone), translation=(0.0, 0.22, -0.4)))
        nodes.append(b.add_node("central_dais_top", mesh=b.add_mesh("dais2", _box_mesh(1.5, 0.35, 1.3), gold), translation=(0.0, 0.58, -0.4)))
        gop_m1 = b.add_mesh("gopuram_tier1", _box_mesh(2.4, 1.3, 1.1), sandstone)
        gop_m2 = b.add_mesh("gopuram_tier2", _box_mesh(1.85, 1.1, 0.9), sandstone)
        gop_m3 = b.add_mesh("gopuram_kalasha", _cylinder_mesh(0.14, 0.04, 0.55, 8), gold)
        nodes.append(b.add_node("central_gopuram_1", mesh=gop_m1, translation=(0.0, 1.25, -2.5)))
        nodes.append(b.add_node("central_gopuram_2", mesh=gop_m2, translation=(0.0, 2.4, -2.5)))
        nodes.append(b.add_node("central_gopuram_finial", mesh=gop_m3, translation=(0.0, 3.2, -2.5)))
        # Flanking side shrines (left Hanuman & right Lakshmana/Sita pedestals) + flame braziers
        for side, sx in (("left", -2.2), ("right", 2.2)):
            nodes.append(b.add_node(f"{side}_pedestal", mesh=b.add_mesh(f"{side}_ped", _box_mesh(1.2, 0.55, 1.1), sandstone), translation=(sx, 0.28, -0.1)))
            nodes.append(b.add_node(f"{side}_shrine_tower", mesh=b.add_mesh(f"{side}_tow", _box_mesh(1.3, 1.8, 0.9), sandstone), translation=(sx, 1.1, -2.1)))
            nodes.append(b.add_node(f"{side}_brazier", mesh=b.add_mesh(f"{side}_fire", _sphere_mesh(0.16, 0.22, 0.16), diya_fire), translation=(sx * 0.65, 0.72, 0.85)))
        # Colonnade pillars framing the grand hall
        pillar_m = b.add_mesh("hall_pillar", _cylinder_mesh(0.2, 0.17, 3.6, 10), sandstone)
        for idx, (px, pz) in enumerate([(-3.5, 1.5), (-3.5, -1.2), (3.5, 1.5), (3.5, -1.2)]):
            nodes.append(b.add_node(f"colonnade_pillar_{idx}", mesh=pillar_m, translation=(px, 1.8, pz)))
    elif kind == "ayodhya_mandapa":
        base = b.add_node("mandapa_base", mesh=b.add_mesh("base", _cylinder_mesh(3.2, 3.0, 0.3, 16), stone), translation=(0.0, 0.15, 0.0))
        nodes.append(base)
        pillar_m = b.add_mesh("pillar", _cylinder_mesh(0.16, 0.14, 2.8, 10), indigo)
        cap_m = b.add_mesh("capital", _cylinder_mesh(0.24, 0.28, 0.22, 8), gold)
        for i in range(6):
            ang = 2.0 * math.pi * i / 6.0
            px, pz = 2.4 * math.cos(ang), 2.4 * math.sin(ang)
            cap = b.add_node(f"cap_{i}", mesh=cap_m, translation=(0.0, 1.48, 0.0))
            nodes.append(b.add_node(f"pillar_{i}", mesh=pillar_m, translation=(px, 1.65, pz), children=[cap]))
        ring = b.add_node("celestial_ring", mesh=b.add_mesh("ring", _torus_arc_mesh(2.5, 0.06, math.pi * 1.99), glow), translation=(0.0, 3.15, 0.0), rotation=(0.707, 0.0, 0.0, 0.707))
        nodes.append(ring)
    elif kind == "ram_setu_arch":
        span_m = b.add_mesh("bridge_span", _box_mesh(1.4, 0.22, 1.8), stone)
        rail_m = b.add_mesh("bridge_rail", _box_mesh(0.08, 0.35, 1.8), gold)
        for i in range(5):
            nodes.append(b.add_node(f"span_{i}", mesh=span_m, translation=((i - 2) * 1.48, 0.0, 0.0)))
            nodes.append(b.add_node(f"rail_{i}", mesh=rail_m, translation=((i - 2) * 1.48, 0.25, 0.85)))
    else:
        ring_outer = b.add_node("astro_outer", mesh=b.add_mesh("ro", _torus_arc_mesh(1.8, 0.045, math.pi * 1.98), gold), translation=(0.0, 1.8, 0.0))
        ring_inner = b.add_node("astro_inner", mesh=b.add_mesh("ri", _torus_arc_mesh(1.3, 0.04, math.pi * 1.98), glow), translation=(0.0, 1.8, 0.0), rotation=(0.0, 0.707, 0.0, 0.707))
        core = b.add_node("astro_core", mesh=b.add_mesh("core", _sphere_mesh(0.28, 0.28, 0.28), glow), translation=(0.0, 1.8, 0.0))
        nodes.extend([ring_outer, ring_inner, core])

    b.write_glb(out_path, nodes)


def main() -> None:
    root = Path(__file__).resolve().parents[1]
    targets = [
        root / "frontend" / "public" / "assets" / "exports",
        root / "assets" / "exports",
    ]
    for base in targets:
        build_rama(base / "characters" / "rama.glb")
        build_sita(base / "characters" / "sita.glb")
        build_hanuman(base / "characters" / "hanuman.glb")
        build_lakshmana(base / "characters" / "lakshmana.glb")
        build_bharata(base / "characters" / "bharata.glb")
        build_vibhishana(base / "characters" / "vibhishana.glb")
        build_sugriva(base / "characters" / "sugriva.glb")
        build_ravana(base / "characters" / "ravana.glb")
        build_jatayu(base / "characters" / "jatayu.glb")
        build_jambavan(base / "characters" / "jambavan.glb")
        build_vanara_sena(base / "characters" / "vanara_sena.glb")

        build_environment_prop(base / "environments" / "sanctuary_diorama_hall.glb", "sanctuary_diorama_hall")
        build_environment_prop(base / "environments" / "ayodhya_mandapa.glb", "ayodhya_mandapa")
        build_environment_prop(base / "environments" / "ram_setu_arch.glb", "ram_setu_arch")
        build_environment_prop(base / "environments" / "celestial_astrolabe.glb", "celestial_astrolabe")

    manifest = {
        "generator": "INSUREIQ-EternalSaga-GLB-Compiler-3.0",
        "characters": [
            {"id": "rama", "glb": "/assets/exports/characters/rama.glb", "rig_nodes": ["head", "jaw", "left_eye", "right_eye", "left_eyelid", "right_eyelid", "left_eyebrow", "right_eyebrow", "left_shoulder", "right_shoulder", "kodanda_bow_node"]},
            {"id": "sita", "glb": "/assets/exports/characters/sita.glb", "rig_nodes": ["head", "jaw", "left_eye", "right_eye", "left_eyelid", "right_eyelid", "gold_pallu", "lotus_lamp", "left_shoulder", "right_shoulder"]},
            {"id": "hanuman", "glb": "/assets/exports/characters/hanuman.glb", "rig_nodes": ["head", "jaw", "left_eye", "right_eye", "tail_base", "tail_tip", "gada_mace", "left_shoulder", "right_shoulder"]},
            {"id": "lakshmana", "glb": "/assets/exports/characters/lakshmana.glb", "rig_nodes": ["head", "jaw", "left_eye", "right_eye", "truth_shield", "calibrator_scroll", "left_shoulder", "right_shoulder"]},
            {"id": "bharata", "glb": "/assets/exports/characters/bharata.glb", "rig_nodes": ["head", "jaw", "left_eye", "right_eye", "paduka_cushion", "left_shoulder", "right_shoulder"]},
            {"id": "vibhishana", "glb": "/assets/exports/characters/vibhishana.glb", "rig_nodes": ["head", "jaw", "left_eye", "right_eye", "truth_orb", "left_shoulder", "right_shoulder"]},
            {"id": "sugriva", "glb": "/assets/exports/characters/sugriva.glb", "rig_nodes": ["head", "jaw", "left_eye", "right_eye", "tail_base", "arch_staff", "left_shoulder", "right_shoulder"]},
            {"id": "ravana", "glb": "/assets/exports/characters/ravana.glb", "rig_nodes": ["head", "jaw", "left_eye", "right_eye", "gold_pallu", "chandrahasa_blade", "left_shoulder", "right_shoulder"]},
            {"id": "jatayu", "glb": "/assets/exports/characters/jatayu.glb", "rig_nodes": ["head", "jaw", "left_eye", "right_eye", "left_wing", "left_wing_outer", "right_wing", "right_wing_outer", "beak_upper_node"]},
            {"id": "jambavan", "glb": "/assets/exports/characters/jambavan.glb", "rig_nodes": ["head", "jaw", "left_eye", "right_eye", "archive_staff", "astrolabe_ring", "left_shoulder", "right_shoulder"]},
            {"id": "vanara_sena", "glb": "/assets/exports/characters/vanara_sena.glb", "rig_nodes": ["head", "jaw", "left_eye", "right_eye", "tail_base", "data_slate", "left_shoulder", "right_shoulder"]},
        ],
        "environments": [
            {"id": "sanctuary_diorama_hall", "glb": "/assets/exports/environments/sanctuary_diorama_hall.glb"},
            {"id": "ayodhya_mandapa", "glb": "/assets/exports/environments/ayodhya_mandapa.glb"},
            {"id": "ram_setu_arch", "glb": "/assets/exports/environments/ram_setu_arch.glb"},
            {"id": "celestial_astrolabe", "glb": "/assets/exports/environments/celestial_astrolabe.glb"},
        ],
    }
    for base in targets:
        (base / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print("Compiled all 11 character .glb rigs (10 named heroes + Vanara Sena) and 4 environment .glb assets successfully.")


if __name__ == "__main__":
    main()
