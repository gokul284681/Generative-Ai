"""
Master asset generation script for RESTROVERSE Phase 1.
Compiles optimized binary glTF 2.0 (.glb) assets for Chef Bruno and The Grand Restroverse.
"""

from __future__ import annotations
import os
import struct
import json
from build_chef_bruno_glb import build_chef_bruno
from build_restroverse_glb import build_grand_restroverse


def validate_glb(path: str) -> None:
    size = os.path.getsize(path)
    with open(path, "rb") as f:
        magic, version, total_len = struct.unpack("<III", f.read(12))
        assert magic == 0x46546C67, f"Invalid GLB magic in {path}"
        assert version == 2, f"Invalid glTF version {version}"
        assert total_len == size, f"Length mismatch {total_len} != {size}"
        j_len, j_type = struct.unpack("<II", f.read(8))
        assert j_type == 0x4E4F534A
        meta = json.loads(f.read(j_len).decode("utf-8"))
    anims = [a["name"] for a in meta.get("animations", [])]
    print(
        f"[OK] {os.path.basename(path)}: {size / 1024:.1f} KB | "
        f"meshes={len(meta.get('meshes', []))} | materials={len(meta.get('materials', []))} | "
        f"textures={len(meta.get('textures', []))} | skins={len(meta.get('skins', []))} | "
        f"animations={anims}"
    )


def main() -> None:
    out_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "public", "models"))
    os.makedirs(out_dir, exist_ok=True)
    chef_path = os.path.join(out_dir, "chef-bruno.glb")
    env_path = os.path.join(out_dir, "grand-restroverse.glb")

    build_chef_bruno(chef_path)
    build_grand_restroverse(env_path)

    validate_glb(chef_path)
    validate_glb(env_path)


if __name__ == "__main__":
    main()
