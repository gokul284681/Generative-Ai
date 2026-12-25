"""
Clean, spec-compliant glTF 2.0 / GLB binary builder with support for:
- PBR materials, embedded PNG textures, alpha blending, emissive surfaces
- Hierarchical node trees, skins (JOINTS_0, WEIGHTS_0, inverseBindMatrices)
- Morph targets (POSITION & NORMAL deltas)
- Multi-clip keyframe animations (translation, rotation, scale, morph weights)
"""

from __future__ import annotations
import io
import json
import math
import struct
from typing import Any, Dict, List, Optional, Tuple
import numpy as np
from PIL import Image


def _pad4(data: bytes, pad_byte: bytes = b"\x00") -> bytes:
    rem = len(data) % 4
    if rem == 0:
        return data
    return data + pad_byte * (4 - rem)


def normalize(v: np.ndarray) -> np.ndarray:
    n = np.linalg.norm(v, axis=-1, keepdims=True)
    n = np.where(n < 1e-8, 1.0, n)
    return v / n


def euler_to_quat(rx: float, ry: float, rz: float) -> List[float]:
    """XYZ intrinsic/extrinsic Euler (radians) -> glTF quaternion [x, y, z, w]."""
    cx, sx = math.cos(rx * 0.5), math.sin(rx * 0.5)
    cy, sy = math.cos(ry * 0.5), math.sin(ry * 0.5)
    cz, sz = math.cos(rz * 0.5), math.sin(rz * 0.5)
    x = sx * cy * cz + cx * sy * sz
    y = cx * sy * cz - sx * cy * sz
    z = cx * cy * sz + sx * sy * cz
    w = cx * cy * cz - sx * sy * sz
    q = np.array([x, y, z, w], dtype=np.float32)
    q /= max(np.linalg.norm(q), 1e-8)
    return [float(q[0]), float(q[1]), float(q[2]), float(q[3])]


def quat_mul(a: List[float], b: List[float]) -> List[float]:
    ax, ay, az, aw = a
    bx, by, bz, bw = b
    return [
        aw * bx + ax * bw + ay * bz - az * by,
        aw * by - ax * bz + ay * bw + az * bx,
        aw * bz + ax * by - ay * bx + az * bw,
        aw * bw - ax * bx - ay * by - az * bz,
    ]


class GLTFBuilder:
    def __init__(self, generator: str = "Restroverse Asset Pipeline 1.0") -> None:
        self.buffer = bytearray()
        self.buffer_views: List[Dict[str, Any]] = []
        self.accessors: List[Dict[str, Any]] = []
        self.images: List[Dict[str, Any]] = []
        self.samplers: List[Dict[str, Any]] = [
            {
                "magFilter": 9729,  # LINEAR
                "minFilter": 9987,  # LINEAR_MIPMAP_LINEAR
                "wrapS": 10497,     # REPEAT
                "wrapT": 10497,     # REPEAT
            },
            {
                "magFilter": 9729,
                "minFilter": 9987,
                "wrapS": 33071,     # CLAMP_TO_EDGE
                "wrapT": 33071,     # CLAMP_TO_EDGE
            },
        ]
        self.textures: List[Dict[str, Any]] = []
        self.materials: List[Dict[str, Any]] = []
        self.meshes: List[Dict[str, Any]] = []
        self.nodes: List[Dict[str, Any]] = []
        self.skins: List[Dict[str, Any]] = []
        self.animations: List[Dict[str, Any]] = []
        self.scene_nodes: List[int] = []
        self.generator = generator

    def _append_bytes(self, raw: bytes, target: Optional[int] = None) -> int:
        while len(self.buffer) % 4 != 0:
            self.buffer.append(0)
        offset = len(self.buffer)
        self.buffer.extend(raw)
        bv: Dict[str, Any] = {
            "buffer": 0,
            "byteOffset": offset,
            "byteLength": len(raw),
        }
        if target is not None:
            bv["target"] = target
        self.buffer_views.append(bv)
        return len(self.buffer_views) - 1

    def add_accessor(
        self,
        arr: np.ndarray,
        accessor_type: str,
        component_type: int,
        target: Optional[int] = None,
        with_minmax: bool = False,
        normalized: bool = False,
    ) -> int:
        raw = arr.tobytes()
        bv_idx = self._append_bytes(raw, target=target)
        acc: Dict[str, Any] = {
            "bufferView": bv_idx,
            "componentType": component_type,
            "count": int(arr.shape[0]),
            "type": accessor_type,
        }
        if normalized:
            acc["normalized"] = True
        if with_minmax and arr.shape[0] > 0:
            mn = arr.min(axis=0)
            mx = arr.max(axis=0)
            if arr.ndim == 1:
                acc["min"] = [float(mn)]
                acc["max"] = [float(mx)]
            else:
                acc["min"] = [float(x) for x in mn]
                acc["max"] = [float(x) for x in mx]
        self.accessors.append(acc)
        return len(self.accessors) - 1

    def add_texture_from_image(self, img: Image.Image, clamp: bool = False) -> int:
        bio = io.BytesIO()
        img.save(bio, format="PNG", optimize=True)
        bv_idx = self._append_bytes(bio.getvalue(), target=None)
        img_idx = len(self.images)
        self.images.append({"bufferView": bv_idx, "mimeType": "image/png"})
        tex_idx = len(self.textures)
        self.textures.append({"sampler": 1 if clamp else 0, "source": img_idx})
        return tex_idx

    def add_material(
        self,
        name: str,
        base_color: Tuple[float, float, float, float] = (1.0, 1.0, 1.0, 1.0),
        metallic: float = 0.0,
        roughness: float = 0.6,
        emissive: Optional[Tuple[float, float, float]] = None,
        base_texture: Optional[int] = None,
        emissive_texture: Optional[int] = None,
        alpha_mode: Optional[str] = None,
        double_sided: bool = False,
    ) -> int:
        pbr: Dict[str, Any] = {
            "baseColorFactor": [float(c) for c in base_color],
            "metallicFactor": float(metallic),
            "roughnessFactor": float(roughness),
        }
        if base_texture is not None:
            pbr["baseColorTexture"] = {"index": base_texture}
        mat: Dict[str, Any] = {
            "name": name,
            "pbrMetallicRoughness": pbr,
        }
        if emissive is not None:
            mat["emissiveFactor"] = [float(e) for e in emissive]
        if emissive_texture is not None:
            mat["emissiveTexture"] = {"index": emissive_texture}
        if alpha_mode is not None:
            mat["alphaMode"] = alpha_mode
        if double_sided:
            mat["doubleSided"] = True
        self.materials.append(mat)
        return len(self.materials) - 1

    def add_mesh(self, name: str, primitives: List[Dict[str, Any]], weights: Optional[List[float]] = None) -> int:
        mesh: Dict[str, Any] = {"name": name, "primitives": primitives}
        if weights is not None:
            mesh["weights"] = weights
        self.meshes.append(mesh)
        return len(self.meshes) - 1

    def create_primitive(
        self,
        positions: np.ndarray,
        normals: np.ndarray,
        indices: np.ndarray,
        material: int,
        uvs: Optional[np.ndarray] = None,
        joints: Optional[np.ndarray] = None,
        weights: Optional[np.ndarray] = None,
        morph_targets: Optional[List[Dict[str, np.ndarray]]] = None,
    ) -> Dict[str, Any]:
        pos_arr = np.ascontiguousarray(positions, dtype=np.float32)
        norm_arr = np.ascontiguousarray(normalize(normals), dtype=np.float32)

        if pos_arr.shape[0] < 65535:
            idx_arr = np.ascontiguousarray(indices.reshape(-1), dtype=np.uint16)
            idx_ctype = 5123  # UNSIGNED_SHORT
        else:
            idx_arr = np.ascontiguousarray(indices.reshape(-1), dtype=np.uint32)
            idx_ctype = 5125  # UNSIGNED_INT

        attrs: Dict[str, int] = {
            "POSITION": self.add_accessor(pos_arr, "VEC3", 5126, target=34962, with_minmax=True),
            "NORMAL": self.add_accessor(norm_arr, "VEC3", 5126, target=34962),
        }
        if uvs is not None:
            uv_arr = np.ascontiguousarray(uvs, dtype=np.float32)
            attrs["TEXCOORD_0"] = self.add_accessor(uv_arr, "VEC2", 5126, target=34962)
        if joints is not None and weights is not None:
            j_arr = np.ascontiguousarray(joints, dtype=np.uint16)
            w_arr = np.ascontiguousarray(weights, dtype=np.float32)
            # Ensure weights sum to 1.0
            w_sum = w_arr.sum(axis=1, keepdims=True)
            w_arr = np.where(w_sum > 1e-6, w_arr / w_sum, np.array([1, 0, 0, 0], dtype=np.float32))
            attrs["JOINTS_0"] = self.add_accessor(j_arr, "VEC4", 5123, target=34962)
            attrs["WEIGHTS_0"] = self.add_accessor(w_arr, "VEC4", 5126, target=34962)

        prim: Dict[str, Any] = {
            "attributes": attrs,
            "indices": self.add_accessor(idx_arr, "SCALAR", idx_ctype, target=34963),
            "material": material,
        }

        if morph_targets:
            targets_list = []
            for mt in morph_targets:
                t_dict: Dict[str, int] = {}
                if "POSITION" in mt:
                    dp = np.ascontiguousarray(mt["POSITION"], dtype=np.float32)
                    t_dict["POSITION"] = self.add_accessor(dp, "VEC3", 5126, target=34962, with_minmax=True)
                if "NORMAL" in mt:
                    dn = np.ascontiguousarray(mt["NORMAL"], dtype=np.float32)
                    t_dict["NORMAL"] = self.add_accessor(dn, "VEC3", 5126, target=34962)
                targets_list.append(t_dict)
            prim["targets"] = targets_list

        return prim

    def add_node(
        self,
        name: str,
        translation: Optional[List[float]] = None,
        rotation: Optional[List[float]] = None,
        scale: Optional[List[float]] = None,
        mesh: Optional[int] = None,
        skin: Optional[int] = None,
        parent: Optional[int] = None,
        root: bool = False,
    ) -> int:
        node: Dict[str, Any] = {"name": name}
        if translation is not None:
            node["translation"] = [float(x) for x in translation]
        if rotation is not None:
            node["rotation"] = [float(x) for x in rotation]
        if scale is not None:
            node["scale"] = [float(x) for x in scale]
        if mesh is not None:
            node["mesh"] = mesh
        if skin is not None:
            node["skin"] = skin
        idx = len(self.nodes)
        self.nodes.append(node)
        if parent is not None:
            self.nodes[parent].setdefault("children", []).append(idx)
        elif root:
            self.scene_nodes.append(idx)
        return idx

    def add_skin(self, name: str, joint_nodes: List[int], inv_bind_matrices: np.ndarray, skeleton_root: Optional[int] = None) -> int:
        # glTF expects column-major 4x4 float32 matrices
        col_major = np.ascontiguousarray(np.transpose(inv_bind_matrices, (0, 2, 1)), dtype=np.float32)
        ibm_acc = self.add_accessor(col_major, "MAT4", 5126)
        skin: Dict[str, Any] = {
            "name": name,
            "joints": joint_nodes,
            "inverseBindMatrices": ibm_acc,
        }
        if skeleton_root is not None:
            skin["skeleton"] = skeleton_root
        self.skins.append(skin)
        return len(self.skins) - 1

    def add_animation(
        self,
        name: str,
        tracks: List[Dict[str, Any]],
    ) -> int:
        """
        Each track: {
            "node": int,
            "path": "translation" | "rotation" | "scale" | "weights",
            "times": List[float],
            "values": np.ndarray (N,3) / (N,4) / (N*k,),
            "interpolation": "LINEAR" | "STEP"
        }
        """
        samplers: List[Dict[str, Any]] = []
        channels: List[Dict[str, Any]] = []
        for tr in tracks:
            t_arr = np.ascontiguousarray(tr["times"], dtype=np.float32)
            t_acc = self.add_accessor(t_arr, "SCALAR", 5126, with_minmax=True)

            path = tr["path"]
            vals = np.ascontiguousarray(tr["values"], dtype=np.float32)
            if path == "rotation":
                v_acc = self.add_accessor(vals, "VEC4", 5126)
            elif path in ("translation", "scale"):
                v_acc = self.add_accessor(vals, "VEC3", 5126)
            elif path == "weights":
                v_acc = self.add_accessor(vals.reshape(-1), "SCALAR", 5126)
            else:
                raise ValueError(f"Unsupported animation path: {path}")

            samp_idx = len(samplers)
            samplers.append({
                "input": t_acc,
                "interpolation": tr.get("interpolation", "LINEAR"),
                "output": v_acc,
            })
            channels.append({
                "sampler": samp_idx,
                "target": {"node": tr["node"], "path": path},
            })

        self.animations.append({"name": name, "channels": channels, "samplers": samplers})
        return len(self.animations) - 1

    def export_glb(self, filepath: str) -> None:
        while len(self.buffer) % 4 != 0:
            self.buffer.append(0)

        gltf: Dict[str, Any] = {
            "asset": {"version": "2.0", "generator": self.generator},
            "scene": 0,
            "scenes": [{"nodes": self.scene_nodes}],
            "nodes": self.nodes,
            "meshes": self.meshes,
            "materials": self.materials,
            "buffers": [{"byteLength": len(self.buffer)}],
            "bufferViews": self.buffer_views,
            "accessors": self.accessors,
        }
        if self.textures:
            gltf["textures"] = self.textures
            gltf["samplers"] = self.samplers
        if self.images:
            gltf["images"] = self.images
        if self.skins:
            gltf["skins"] = self.skins
        if self.animations:
            gltf["animations"] = self.animations

        json_bytes = _pad4(json.dumps(gltf, separators=(",", ":")).encode("utf-8"), b" ")
        bin_bytes = _pad4(bytes(self.buffer), b"\x00")

        total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_bytes)
        with open(filepath, "wb") as f:
            f.write(struct.pack("<III", 0x46546C67, 2, total_len))
            f.write(struct.pack("<II", len(json_bytes), 0x4E4F534A))
            f.write(json_bytes)
            f.write(struct.pack("<II", len(bin_bytes), 0x004E4942))
            f.write(bin_bytes)
