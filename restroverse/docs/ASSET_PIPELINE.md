# RESTROVERSE — 3D Asset & Blender Pipeline Documentation

## Overview
Phase 1 uses two optimized binary glTF 2.0 (`.glb`) assets stored in `public/models/`:

1. **`public/models/chef-bruno.glb`** (~1.4 MB)
   - **Character**: Original stylized-realistic 3D mascot **Chef Bruno** (~1.80 m, facing `+Z`).
   - **Skeleton**: 26-joint hierarchical rig (`Root`, `Hips`, `Spine`, `Chest`, `Neck`, `Head`, `Hat`, `Eye_L`, `Eye_R`, `Shoulder_L/R`, `UpperArm_L/R`, `Forearm_L/R`, `Hand_L/R`, `Fingers_L/R`, `Thigh_L/R`, `Shin_L/R`, `Foot_L/R`, `Apron_Flap`) with smooth vertex weights (`JOINTS_0`, `WEIGHTS_0`) and `inverseBindMatrices`.
   - **Facial Morph Targets (Shape Keys)**: `smile`, `blink`, `browRaise`, `mouthOpen`, `cheekSquint`.
   - **10 Baked Animation Clips**:
     - `IdleBreathing`
     - `LookingAround`
     - `LookingAtCamera`
     - `FriendlyWaving`
     - `WelcomingGesture`
     - `PointingEntrance`
     - `ExcitedReaction`
     - `Smiling`
     - `Blinking`
     - `TransitionGesture`
   - **PBR Materials & Embedded Textures**: Skin shading with cheek blush, cotton twill double-breasted chef coat, gold buttons, embroidered `RESTROVERSE` deep-burgundy apron with tasting spoon, pleated toque blanche hat, 5-fingered sculpted hands, hazel-amber iris eye texture, trousers, and polished chef shoes.

2. **`public/models/grand-restroverse.glb`** (~1.8 MB)
   - **Environment**: **The Grand Restroverse** exterior plaza, entrance portico, visible interior, and outdoor terrace.
   - **Architectural Details**: Limestone/cobblestone plaza, crimson-gold carpet runner, fluted classical columns, arched display windows with beveled transparent glass, interactive hinged `EntranceDoor_L` & `EntranceDoor_R` nodes, illuminated `RESTROVERSE` marquee sign with crown crest, sidewalk welcome menu easel, visible interior with herringbone oak floor, 3 crystal-and-brass chandeliers, backlit bar & dining tables, 2 outdoor marble bistro tables with plated gourmet dishes & silver cloche, and 4 terracotta planters with animated foliage (`Foliage_0..3`).
   - **Baked Environment Animations**: `DoorsOpen`, `FoliageBreeze`.

## Production Pipeline Files
- **Blender 4.x `bpy` source scripts**:
  - `blender/build_chef_bruno.py`
  - `blender/build_grand_restroverse.py`
  - To re-export from Blender CLI:
    ```bash
    blender --background --python blender/build_chef_bruno.py -- --output public/models/chef-bruno.glb
    blender --background --python blender/build_grand_restroverse.py -- --output public/models/grand-restroverse.glb
    ```
- **Standalone Python glTF 2.0 Binary Compiler** (used to compile the production `.glb` binaries on machines without a local Blender executable):
  - `scripts/generate_assets.py`
  - `scripts/build_chef_bruno_glb.py`
  - `scripts/build_restroverse_glb.py`
  - `scripts/gltf_builder.py`, `scripts/mesh_utils.py`, `scripts/textures.py`
  - Regenerate assets anytime via:
    ```bash
    npm run assets
    ```
