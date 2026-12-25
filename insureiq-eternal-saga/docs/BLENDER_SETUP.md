# Blender Setup & 3D Asset Pipeline Guide

## Environment Status
During automated inspection of this workstation, `blender.exe` was not detected on the system.
To ensure real 3D `.glb` assets load immediately in Three.js / React Three Fiber without relying on uncreated models:

1. **Compiled Binary `.glb` Assets (Active)**: `scripts/generate_glb_assets.py` compiles 6 distinct, articulated glTF 2.0 `.glb` character rigs (`rama.glb`, `hanuman.glb`, `lakshmana.glb`, `jatayu.glb`, `jambavan.glb`, `vanara_sena.glb`) and 3 architectural environment `.glb` props (`ayodhya_mandapa.glb`, `ram_setu_arch.glb`, `celestial_astrolabe.glb`) into `frontend/public/assets/exports/`.
2. **Blender Automation Scripts (Provided)**: `blender/scripts/build_characters_and_rigs.py` is ready for Blender 4.x+ artists to generate editable `.blend` scenes and custom sculpted exports.

## Installing & Running Blender
1. Install Blender 4.2+ from `https://www.blender.org/download/`.
2. Execute:
   ```powershell
   blender --background --python blender/scripts/build_characters_and_rigs.py
   ```
3. Inspect `.blend` files in `blender/scenes/` and copy custom `.glb` exports into `frontend/public/assets/exports/characters/`.
