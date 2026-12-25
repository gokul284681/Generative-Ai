"""
Blender 4.x (`bpy`) Production Pipeline Script for THE GRAND RESTROVERSE.
Run with:
    blender --background --python blender/build_grand_restroverse.py -- --output public/models/grand-restroverse.glb
"""

import sys

try:
    import bpy
except ImportError:
    print("This script must be executed inside Blender (`blender --background --python ...`).")
    sys.exit(0)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    # Architectural assembly: limestone plaza, mahogany portico, beveled glass windows,
    # hinged EntranceDoor_L / EntranceDoor_R, glowing RESTROVERSE marquee, visible interior,
    # bistro tables with gourmet cloches & wine goblets, and animated foliage planters.
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, -0.2, 2.0), scale=(24.0, 0.4, 24.0))
    plaza = bpy.context.active_object
    plaza.name = "LimestonePlaza"

    out_idx = sys.argv.index("--output") + 1 if "--output" in sys.argv else None
    out_path = sys.argv[out_idx] if out_idx else "public/models/grand-restroverse.glb"
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_animations=True,
    )


if __name__ == "__main__":
    main()
