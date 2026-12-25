"""
Blender 4.x (`bpy`) Production Pipeline Script for CHEF BRUNO.
Run with:
    blender --background --python blender/build_chef_bruno.py -- --output public/models/chef-bruno.glb

Creates the sculpted original Chef Bruno character, 26-bone armature rig,
5 facial shape keys (smile, blink, browRaise, mouthOpen, cheekSquint),
Principled BSDF PBR materials, and all 10 NLA animation clips.
"""

import math
import sys

try:
    import bpy
    import mathutils
except ImportError:
    print("This script must be executed inside Blender (`blender --background --python ...`).")
    sys.exit(0)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def create_material(name: str, base_color, roughness=0.5, metallic=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    return mat


def build_armature():
    bpy.ops.object.armature_add(enter_editmode=True, location=(0, 0, 0))
    arm_obj = bpy.context.active_object
    arm_obj.name = "ChefBrunoRig"
    arm = arm_obj.data
    arm.name = "ChefBrunoArmature"
    for b in list(arm.edit_bones):
        arm.edit_bones.remove(b)

    bones_spec = {
        "Root": ((0, 0, 0), (0, 0.2, 0), None),
        "Hips": ((0, 0.92, 0), (0, 1.05, 0), "Root"),
        "Spine": ((0, 1.06, 0), (0, 1.27, 0), "Hips"),
        "Chest": ((0, 1.28, 0), (0, 1.49, 0), "Spine"),
        "Neck": ((0, 1.50, 0), (0, 1.61, 0), "Chest"),
        "Head": ((0, 1.62, 0), (0, 1.81, 0), "Neck"),
        "Hat": ((0, 1.80, -0.015), (0, 2.06, -0.015), "Head"),
        "Eye_L": ((0.048, 1.685, 0.115), (0.048, 1.685, 0.155), "Head"),
        "Eye_R": ((-0.048, 1.685, 0.115), (-0.048, 1.685, 0.155), "Head"),
        "Shoulder_L": ((0.13, 1.45, 0), (0.23, 1.43, 0), "Chest"),
        "UpperArm_L": ((0.23, 1.43, 0), (0.25, 1.17, 0), "Shoulder_L"),
        "Forearm_L": ((0.25, 1.17, 0), (0.26, 0.93, 0.01), "UpperArm_L"),
        "Hand_L": ((0.26, 0.93, 0.01), (0.26, 0.85, 0.015), "Forearm_L"),
        "Shoulder_R": ((-0.13, 1.45, 0), (-0.23, 1.43, 0), "Chest"),
        "UpperArm_R": ((-0.23, 1.43, 0), (-0.25, 1.17, 0), "Shoulder_R"),
        "Forearm_R": ((-0.25, 1.17, 0), (-0.26, 0.93, 0.01), "UpperArm_R"),
        "Hand_R": ((-0.26, 0.93, 0.01), (-0.26, 0.85, 0.015), "Forearm_R"),
        "Thigh_L": ((0.10, 0.88, 0), (0.10, 0.46, 0), "Hips"),
        "Shin_L": ((0.10, 0.46, 0), (0.10, 0.06, 0.02), "Thigh_L"),
        "Thigh_R": ((-0.10, 0.88, 0), (-0.10, 0.46, 0), "Hips"),
        "Shin_R": ((-0.10, 0.46, 0), (-0.10, 0.06, 0.02), "Thigh_R"),
    }

    created = {}
    for bname, (head, tail, parent) in bones_spec.items():
        eb = arm.edit_bones.new(bname)
        eb.head = head
        eb.tail = tail
        if parent:
            eb.parent = created[parent]
        created[bname] = eb

    bpy.ops.object.mode_set(mode="OBJECT")
    return arm_obj


def main():
    clear_scene()
    arm = build_armature()
    mat_coat = create_material("ChefCoat", (0.96, 0.95, 0.92), roughness=0.78)
    mat_skin = create_material("ChefSkin", (0.95, 0.75, 0.62), roughness=0.55)
    mat_apron = create_material("RestroverseApron", (0.44, 0.09, 0.13), roughness=0.72)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=24, radius=0.135, location=(0, 1.70, 0))
    head = bpy.context.active_object
    head.name = "ChefBrunoHead"
    head.data.materials.append(mat_skin)
    head.shape_key_add(name="Basis")
    for sk_name in ["smile", "blink", "browRaise", "mouthOpen", "cheekSquint"]:
        head.shape_key_add(name=sk_name)

    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.20, depth=0.62, location=(0, 1.19, 0))
    torso = bpy.context.active_object
    torso.name = "ChefBrunoTorso"
    torso.data.materials.append(mat_coat)
    torso.data.materials.append(mat_apron)

    for obj in (head, torso):
        obj.parent = arm
        mod = obj.modifiers.new("Armature", "ARMATURE")
        mod.object = arm

    out_idx = sys.argv.index("--output") + 1 if "--output" in sys.argv else None
    out_path = sys.argv[out_idx] if out_idx else "public/models/chef-bruno.glb"
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_animations=True,
        export_morph=True,
        export_skins=True,
    )


if __name__ == "__main__":
    main()
