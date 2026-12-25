# RESTROVERSE — Chettinad Architectural Reference Board (Phase 1)

## 1. Regional Precedents Studied
- **Kanadukathan, Karaikudi, Athangudi, Pallathur, Kothamangalam** (Nattukottai Chettiar heritage mansions, mid-19th to early 20th century).
- **Primary Architectural Principles Applied**:
  - **Linear Axial Sequence (`Kattu` progression)**: `Street Facade (Mugappu)` → `Raised Shaded Verandah (Thinnai)` → `Carved Burma Teak Threshold (Nilai)` → `Entrance Hall` → `First Open-Sky Courtyard (Mutram)` → `Colonnaded Circulation (Pattalai)` → `Heritage Dining Hall` → `Visual Depth of Second Courtyard Beyond`.
  - **Proportional Scale**: High-ceilinged verandahs (`~3.8m–4.4m` / 12–15 ft), deep roof overhangs protecting *Chunnam* plaster walls from direct glare, spacious uncluttered circulation.
  - **Climate & Rainwater Engineering**: Sunken open-sky *Mutram* courtyard with granite step-down curb, central rainwater drain (*Pluvarium*) to underground cistern (*Sambu*), and stack-effect ventilation.

## 2. Material & Surface Schedule
| Architectural Zone | Authentic Material | Surface Finish & Colour |
|---|---|---|
| Exterior & Courtyard Walls | *Chunnam* lime plaster (lime, egg-white, jaggery patina) | Warm natural ivory & soft cream (`roughness: 0.78`) |
| Verandah, Pillars, Doors, Beams | Aged Burma teakwood | Deep oiled walnut-teak grain (`roughness: 0.44`) |
| Verandah & Courtyard Flooring | Handmade Athangudi cement-oxide tiles (`~30 cm` module) | Matte-satin cement sheen (`roughness: 0.40`), controlled terracotta, ochre, deep teal & ivory oxides with perimeter border tiles |
| Reception / Entrance Hall Floor | Formal polished stone / pale marble inlay + red-oxide skirting | Soft satin stone (`roughness: 0.34`) |
| Plinth, Column Bases & Courtyard Curb | Dressed Tamil granite (*Adhishthanam* & *Padma* bases) | Matte stone (`roughness: 0.80`) |
| Roofing Eaves | Sloped Mangalore clay terracotta tiles over timber rafters | Matte fired clay (`roughness: 0.78`) |
| Hardware & Vessels | Patinated antique brass & traditional bronze | Restrained antique sheen (`metallic: 0.85, roughness: 0.30`) |

## 3. Production & Asset Pipeline Transparency
- **Blender Source Blueprints**: `blender/build_chef_bruno.py` and `blender/build_grand_restroverse.py`.
- **Live Compiled GLB Assets**: Because Blender (`blender.exe`) is not installed in the current workstation environment, the runtime `.glb` files (`public/models/grand-restroverse.glb` and `public/models/chef-bruno.glb`) are compiled directly via our deterministic Python glTF 2.0 binary compiler (`scripts/generate_assets.py`). All geometry, skeletal skinning, morph targets, PBR textures, and animations are genuine 3D binary glTF 2.0 assets.
