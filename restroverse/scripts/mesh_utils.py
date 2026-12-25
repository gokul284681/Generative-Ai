"""
Procedural 3D mesh generators, organic smooth-surface sculpting,
lathe/revolve geometry, bevelled architecture, and skeletal skinning helpers.
"""

from __future__ import annotations
import math
from typing import Callable, List, Optional, Tuple
import numpy as np


def compute_smooth_normals(verts: np.ndarray, indices: np.ndarray) -> np.ndarray:
    normals = np.zeros_like(verts, dtype=np.float32)
    tris = indices.reshape(-1, 3)
    v0 = verts[tris[:, 0]]
    v1 = verts[tris[:, 1]]
    v2 = verts[tris[:, 2]]
    fn = np.cross(v1 - v0, v2 - v0)
    np.add.at(normals, tris[:, 0], fn)
    np.add.at(normals, tris[:, 1], fn)
    np.add.at(normals, tris[:, 2], fn)
    lengths = np.linalg.norm(normals, axis=1, keepdims=True)
    lengths = np.where(lengths < 1e-8, 1.0, lengths)
    return (normals / lengths).astype(np.float32)


def merge_meshes(parts: List[Tuple[np.ndarray, np.ndarray, np.ndarray, Optional[np.ndarray]]]):
    """Merge list of (verts, normals, indices, uvs) into one mesh."""
    all_v, all_n, all_i, all_uv = [], [], [], []
    offset = 0
    for v, n, idx, uv in parts:
        all_v.append(v.astype(np.float32))
        all_n.append(n.astype(np.float32))
        all_i.append((idx.reshape(-1) + offset).astype(np.uint32))
        if uv is None:
            all_uv.append(np.zeros((v.shape[0], 2), dtype=np.float32))
        else:
            all_uv.append(uv.astype(np.float32))
        offset += v.shape[0]
    return (
        np.vstack(all_v),
        np.vstack(all_n),
        np.concatenate(all_i),
        np.vstack(all_uv),
    )


def transform_mesh(
    verts: np.ndarray,
    normals: np.ndarray,
    translate: Tuple[float, float, float] = (0.0, 0.0, 0.0),
    rotate_xyz: Tuple[float, float, float] = (0.0, 0.0, 0.0),
    scale: Tuple[float, float, float] = (1.0, 1.0, 1.0),
) -> Tuple[np.ndarray, np.ndarray]:
    v = verts.copy().astype(np.float32)
    n = normals.copy().astype(np.float32)

    sx, sy, sz = scale
    v[:, 0] *= sx
    v[:, 1] *= sy
    v[:, 2] *= sz
    n[:, 0] /= max(abs(sx), 1e-5)
    n[:, 1] /= max(abs(sy), 1e-5)
    n[:, 2] /= max(abs(sz), 1e-5)

    rx, ry, rz = rotate_xyz
    cx, sx_ = math.cos(rx), math.sin(rx)
    cy, sy_ = math.cos(ry), math.sin(ry)
    cz, sz_ = math.cos(rz), math.sin(rz)

    Rx = np.array([[1, 0, 0], [0, cx, -sx_], [0, sx_, cx]], dtype=np.float32)
    Ry = np.array([[cy, 0, sy_], [0, 1, 0], [-sy_, 0, cy]], dtype=np.float32)
    Rz = np.array([[cz, -sz_, 0], [sz_, cz, 0], [0, 0, 1]], dtype=np.float32)
    R = Rz @ Ry @ Rx

    v = v @ R.T
    n = n @ R.T
    nl = np.linalg.norm(n, axis=1, keepdims=True)
    n = n / np.where(nl < 1e-8, 1.0, nl)

    v[:, 0] += translate[0]
    v[:, 1] += translate[1]
    v[:, 2] += translate[2]
    return v, n


def make_box(
    size: Tuple[float, float, float],
    center: Tuple[float, float, float] = (0.0, 0.0, 0.0),
    uv_scale: Optional[Tuple[float, float]] = None,
):
    """
    Create a box with glTF-compliant top-down UVs (v=0 top, v=1 bottom).
    When uv_scale is None, each face maps cleanly 0..1 without cropping.
    """
    hx, hy, hz = size[0] * 0.5, size[1] * 0.5, size[2] * 0.5
    cx, cy, cz = center
    faces = [
        # +Z front: BL, BR, TR, TL
        ([(-hx, -hy, hz), (hx, -hy, hz), (hx, hy, hz), (-hx, hy, hz)], (0, 0, 1), (size[0], size[1])),
        # -Z back
        ([(hx, -hy, -hz), (-hx, -hy, -hz), (-hx, hy, -hz), (hx, hy, -hz)], (0, 0, -1), (size[0], size[1])),
        # +X right
        ([(hx, -hy, hz), (hx, -hy, -hz), (hx, hy, -hz), (hx, hy, hz)], (1, 0, 0), (size[2], size[1])),
        # -X left
        ([(-hx, -hy, -hz), (-hx, -hy, hz), (-hx, hy, hz), (-hx, hy, -hz)], (-1, 0, 0), (size[2], size[1])),
        # +Y top
        ([(-hx, hy, hz), (hx, hy, hz), (hx, hy, -hz), (-hx, hy, -hz)], (0, 1, 0), (size[0], size[2])),
        # -Y bottom
        ([(-hx, -hy, -hz), (hx, -hy, -hz), (hx, -hy, hz), (-hx, -hy, hz)], (0, -1, 0), (size[0], size[2])),
    ]
    verts, norms, uvs, idxs = [], [], [], []
    for fi, (pts, nrm, dim) in enumerate(faces):
        base = fi * 4
        for p in pts:
            verts.append((p[0] + cx, p[1] + cy, p[2] + cz))
            norms.append(nrm)
        if uv_scale is None:
            us, vs = 1.0, 1.0
        else:
            us, vs = dim[0] * uv_scale[0], dim[1] * uv_scale[1]
        # glTF image origin is top-left: BL=(0,vs), BR=(us,vs), TR=(us,0), TL=(0,0)
        uvs.extend([(0.0, vs), (us, vs), (us, 0.0), (0.0, 0.0)])
        idxs.extend([base, base + 1, base + 2, base, base + 2, base + 3])
    return (
        np.array(verts, dtype=np.float32),
        np.array(norms, dtype=np.float32),
        np.array(idxs, dtype=np.uint32),
        np.array(uvs, dtype=np.float32),
    )


def make_uv_sphere(
    radius: float = 1.0,
    rings: int = 24,
    sectors: int = 32,
    scale: Tuple[float, float, float] = (1.0, 1.0, 1.0),
    center: Tuple[float, float, float] = (0.0, 0.0, 0.0),
    deform_fn: Optional[Callable[[np.ndarray], np.ndarray]] = None,
):
    verts, uvs = [], []
    for r in range(rings + 1):
        v = r / rings
        phi = v * math.pi
        sp, cp = math.sin(phi), math.cos(phi)
        for s in range(sectors + 1):
            u = s / sectors
            theta = u * 2.0 * math.pi
            x = sp * math.sin(theta) * radius * scale[0]
            y = cp * radius * scale[1]
            z = sp * math.cos(theta) * radius * scale[2]
            verts.append((x, y, z))
            uvs.append((u, v))

    v_arr = np.array(verts, dtype=np.float32)
    if deform_fn is not None:
        v_arr = deform_fn(v_arr)
    v_arr[:, 0] += center[0]
    v_arr[:, 1] += center[1]
    v_arr[:, 2] += center[2]

    idxs = []
    stride = sectors + 1
    for r in range(rings):
        for s in range(sectors):
            a = r * stride + s
            b = a + stride
            idxs.extend([a, b, a + 1, a + 1, b, b + 1])
    i_arr = np.array(idxs, dtype=np.uint32)
    n_arr = compute_smooth_normals(v_arr, i_arr)
    return v_arr, n_arr, i_arr, np.array(uvs, dtype=np.float32)


def make_lathe(
    profile: List[Tuple[float, float]],
    sectors: int = 28,
    center: Tuple[float, float, float] = (0.0, 0.0, 0.0),
    ripple_amp: float = 0.0,
    ripple_freq: int = 0,
    y_ripple_start: float = 0.0,
):
    """Revolve a 2D (radius, y) profile around the Y axis."""
    verts, uvs = [], []
    n_pts = len(profile)
    for r_idx, (rad, y) in enumerate(profile):
        v_coord = 1.0 - (r_idx / max(n_pts - 1, 1))
        for s in range(sectors + 1):
            u = s / sectors
            ang = u * 2.0 * math.pi
            r_eff = rad
            if ripple_amp != 0.0 and y >= y_ripple_start:
                t = min(1.0, (y - y_ripple_start) / max(profile[-1][1] - y_ripple_start, 1e-4))
                r_eff += ripple_amp * math.sin(t * math.pi) * math.cos(ripple_freq * ang)
            x = math.sin(ang) * r_eff + center[0]
            z = math.cos(ang) * r_eff + center[2]
            verts.append((x, y + center[1], z))
            uvs.append((u, v_coord))

    v_arr = np.array(verts, dtype=np.float32)
    idxs = []
    stride = sectors + 1
    for r in range(n_pts - 1):
        for s in range(sectors):
            a = r * stride + s
            b = a + stride
            idxs.extend([a, a + 1, b, a + 1, b + 1, b])
    i_arr = np.array(idxs, dtype=np.uint32)
    n_arr = compute_smooth_normals(v_arr, i_arr)
    return v_arr, n_arr, i_arr, np.array(uvs, dtype=np.float32)


def make_cylinder(
    r_bottom: float,
    r_top: float,
    height: float,
    sectors: int = 24,
    center: Tuple[float, float, float] = (0.0, 0.0, 0.0),
    flutes: int = 0,
    flute_depth: float = 0.0,
):
    """
    Cylinder with split hard-edge top/bottom caps so vertical wall normals
    never bleed into flat end caps (eliminating dark shading bands!).
    """
    cx, cy, cz = center
    parts = []

    # Side wall (open tube)
    verts, norms, uvs, idxs = [], [], [], []
    for r_i, (rad, y) in enumerate([(r_bottom, 0.0), (r_top, height)]):
        for s in range(sectors + 1):
            u = s / sectors
            ang = u * 2.0 * math.pi
            r_eff = rad
            if flutes > 0:
                r_eff -= flute_depth * max(0.0, math.cos(flutes * ang))
            nx, nz = math.sin(ang), math.cos(ang)
            verts.append((cx + nx * r_eff, cy + y, cz + nz * r_eff))
            norms.append((nx, 0.0, nz))
            uvs.append((u, 1.0 - r_i))
    stride = sectors + 1
    for s in range(sectors):
        a = s
        b = s + stride
        idxs.extend([a, a + 1, b, a + 1, b + 1, b])
    parts.append((
        np.array(verts, dtype=np.float32),
        np.array(norms, dtype=np.float32),
        np.array(idxs, dtype=np.uint32),
        np.array(uvs, dtype=np.float32),
    ))

    # Top cap
    tv = [(cx, cy + height, cz)]
    tn = [(0.0, 1.0, 0.0)]
    tuv = [(0.5, 0.5)]
    for s in range(sectors + 1):
        ang = (s / sectors) * 2.0 * math.pi
        tv.append((cx + math.sin(ang) * r_top, cy + height, cz + math.cos(ang) * r_top))
        tn.append((0.0, 1.0, 0.0))
        tuv.append((0.5 + 0.5 * math.sin(ang), 0.5 + 0.5 * math.cos(ang)))
    ti = []
    for s in range(sectors):
        ti.extend([0, s + 1, s + 2])
    parts.append((np.array(tv, dtype=np.float32), np.array(tn, dtype=np.float32), np.array(ti, dtype=np.uint32), np.array(tuv, dtype=np.float32)))

    # Bottom cap
    bv = [(cx, cy, cz)]
    bn = [(0.0, -1.0, 0.0)]
    buv = [(0.5, 0.5)]
    for s in range(sectors + 1):
        ang = (s / sectors) * 2.0 * math.pi
        bv.append((cx + math.sin(ang) * r_bottom, cy, cz + math.cos(ang) * r_bottom))
        bn.append((0.0, -1.0, 0.0))
        buv.append((0.5 + 0.5 * math.sin(ang), 0.5 + 0.5 * math.cos(ang)))
    bi = []
    for s in range(sectors):
        bi.extend([0, s + 2, s + 1])
    parts.append((np.array(bv, dtype=np.float32), np.array(bn, dtype=np.float32), np.array(bi, dtype=np.uint32), np.array(buv, dtype=np.float32)))

    return merge_meshes(parts)


def make_capsule_limb(
    p0: Tuple[float, float, float],
    p1: Tuple[float, float, float],
    r0: float,
    r1: float,
    rings: int = 12,
    sectors: int = 18,
    bulge: float = 1.0,
    cap_ends: bool = True,
):
    """Smooth tapered organic limb between p0 and p1."""
    a = np.array(p0, dtype=np.float32)
    b = np.array(p1, dtype=np.float32)
    axis = b - a
    length = float(np.linalg.norm(axis))
    if length < 1e-6:
        axis = np.array([0.0, 1.0, 0.0], dtype=np.float32)
        length = 1e-4
    else:
        axis /= length

    up = np.array([0.0, 0.0, 1.0], dtype=np.float32)
    if abs(float(np.dot(axis, up))) > 0.95:
        up = np.array([1.0, 0.0, 0.0], dtype=np.float32)
    tangent = np.cross(up, axis)
    tangent /= np.linalg.norm(tangent)
    bitangent = np.cross(axis, tangent)

    verts, uvs = [], []
    steps = rings
    start_i = -2 if cap_ends else 0
    end_i = steps + 2 if cap_ends else steps

    row_count = 0
    for i in range(start_i, end_i + 1):
        if i < 0:
            t = 0.0
            frac = (i - start_i) / 2.0
            ang_cap = frac * (math.pi * 0.5)
            rad = r0 * math.sin(ang_cap)
            pos = a - axis * (r0 * math.cos(ang_cap) * 0.55)
        elif i > steps:
            t = 1.0
            frac = (end_i - i) / 2.0
            ang_cap = frac * (math.pi * 0.5)
            rad = r1 * math.sin(ang_cap)
            pos = b + axis * (r1 * math.cos(ang_cap) * 0.55)
        else:
            t = i / steps
            mid_curve = math.sin(t * math.pi)
            rad = r0 * (1.0 - t) + r1 * t + (bulge - 1.0) * 0.5 * (r0 + r1) * mid_curve
            pos = a * (1.0 - t) + b * t

        for s in range(sectors + 1):
            u = s / sectors
            theta = u * 2.0 * math.pi
            offset = (tangent * math.cos(theta) + bitangent * math.sin(theta)) * rad
            p = pos + offset
            verts.append((float(p[0]), float(p[1]), float(p[2])))
            uvs.append((u, 1.0 - t))
        row_count += 1

    v_arr = np.array(verts, dtype=np.float32)
    idxs = []
    stride = sectors + 1
    for r in range(row_count - 1):
        for s in range(sectors):
            p_a = r * stride + s
            p_b = p_a + stride
            idxs.extend([p_a, p_b, p_a + 1, p_a + 1, p_b, p_b + 1])
    i_arr = np.array(idxs, dtype=np.uint32)
    n_arr = compute_smooth_normals(v_arr, i_arr)
    return v_arr, n_arr, i_arr, np.array(uvs, dtype=np.float32)


def make_arch_frame(
    outer_w: float,
    outer_h: float,
    thickness: float,
    depth: float,
    segments: int = 16,
    center: Tuple[float, float, float] = (0.0, 0.0, 0.0),
):
    parts = []
    hw = outer_w * 0.5
    arch_r_outer = hw
    arch_r_inner = max(0.1, hw - thickness)
    spring_y = outer_h - hw
    cx, cy, cz = center

    if spring_y > 0.05:
        parts.append(make_box((thickness, spring_y, depth), (cx - hw + thickness * 0.5, cy + spring_y * 0.5, cz)))
        parts.append(make_box((thickness, spring_y, depth), (cx + hw - thickness * 0.5, cy + spring_y * 0.5, cz)))

    verts, uvs, idxs = [], [], []
    hz = depth * 0.5
    for i in range(segments + 1):
        t = i / segments
        ang = t * math.pi
        ca, sa = math.cos(ang), math.sin(ang)
        ix, iy = cx + ca * arch_r_inner, cy + spring_y + sa * arch_r_inner
        ox, oy = cx + ca * arch_r_outer, cy + spring_y + sa * arch_r_outer
        verts.extend([
            (ix, iy, cz + hz),
            (ox, oy, cz + hz),
            (ox, oy, cz - hz),
            (ix, iy, cz - hz),
        ])
        uvs.extend([(t, 0.0), (t, 0.33), (t, 0.66), (t, 1.0)])

    for i in range(segments):
        b0 = i * 4
        b1 = (i + 1) * 4
        for k in range(4):
            kn = (k + 1) % 4
            idxs.extend([b0 + k, b0 + kn, b1 + kn, b0 + k, b1 + kn, b1 + k])

    v_arr = np.array(verts, dtype=np.float32)
    i_arr = np.array(idxs, dtype=np.uint32)
    n_arr = compute_smooth_normals(v_arr, i_arr)
    parts.append((v_arr, n_arr, i_arr, np.array(uvs, dtype=np.float32)))
    return merge_meshes(parts)
