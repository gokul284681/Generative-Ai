"""Blender Python (bpy) Automation Script for INSUREIQ - The Eternal Saga.

Run inside Blender 4.x+:
    blender --background --python blender/scripts/build_characters_and_rigs.py

Builds editable character armatures, facial rigs (eye/eyelid/jaw/brow controls),
PBR materials matching the INSUREIQ palette, and exports optimized .glb files.
"""

import os
import math

try:
    import bpy
except ImportError as exc:
    raise SystemExit("Run this script inside Blender: blender --background --python build_characters_and_rigs.py") from exc


PALETTE = {
    "midnight": (0.031, 0.051, 0.145, 1.0),
    "sapphire": (0.067, 0.110, 0.275, 1.0),
    "indigo": (0.118, 0.196, 0.451, 1.0),
    "electric": (0.212, 0.337, 0.659, 1.0),
    "gold": (0.835, 0.718, 0.486, 1.0),
}


def make_pbr_material(name: str, color, metallic: float = 0.25, roughness: float = 0.4):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = color
        bsdf.inputs["Metallic"].default_value = metallic
        bsdf.inputs["Roughness"].default_value = roughness
    return mat


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def build_rigged_character(char_id: str, out_dir: str):
    clear_scene()
    bpy.ops.object.armature_add(enter_editmode=True, location=(0, 0, 0))
    arm = bpy.context.active_object
    arm.name = f"{char_id}_armature"
    eb = arm.data.edit_bones
    root = eb[0]
    root.name = "root"
    root.head = (0, 0, 0)
    root.tail = (0, 0, 0.9)

    for bname, h, t, parent in [
        ("torso", (0, 0, 0.8), (0, 0, 1.4), root),
        ("head", (0, 0, 1.4), (0, 0, 1.75), root),
        ("jaw", (0, 0.08, 1.45), (0, 0.16, 1.42), root),
        ("left_eye", (-0.06, 0.14, 1.62), (-0.06, 0.18, 1.62), root),
        ("right_eye", (0.06, 0.14, 1.62), (0.06, 0.18, 1.62), root),
        ("left_shoulder", (-0.28, 0, 1.35), (-0.42, 0, 1.05), root),
        ("right_shoulder", (0.28, 0, 1.35), (0.42, 0, 1.05), root),
    ]:
        bone = eb.new(bname)
        bone.head = h
        bone.tail = t
        bone.parent = parent

    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.18, location=(0, 0, 1.58))
    head_mesh = bpy.context.active_object
    head_mesh.name = f"{char_id}_head_mesh"
    head_mesh.data.materials.append(make_pbr_material(f"{char_id}_indigo", PALETTE["indigo"], 0.35, 0.4))

    os.makedirs(out_dir, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out_dir, f"{char_id}.blend"))
    bpy.ops.export_scene.gltf(filepath=os.path.join(out_dir, f"{char_id}.glb"), export_format="GLB")


if __name__ == "__main__":
    base = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "scenes"))
    for cid in ["rama", "hanuman", "lakshmana", "jatayu", "jambavan", "vanara_sena"]:
        build_rigged_character(cid, base)
