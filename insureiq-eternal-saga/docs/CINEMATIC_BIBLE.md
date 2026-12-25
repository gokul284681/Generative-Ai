# INSUREIQ – THE ETERNAL SAGA: CINEMATIC & VISUAL BIBLE

## 1. Universe Identity
**INSUREIQ – The Eternal Saga** is an original, respectful Ramayana-inspired digital kingdom where commercial insurance intelligence unfolds across 24 connected architectural sanctuaries. It blends monumental ancient Indian temple-palace geometry (lotus pillars, stepped ghats, celestial astronomical instruments, arched toranas) with futuristic sapphire-glass enterprise precision.

## 2. Architectural Inspiration & Continuity Rules
- **Continuity Mandate**: All 24 destinations share one continuous world. Transitions carry the viewer across the Celestial Void -> Ayodhya Citadel -> Seven Kingdoms -> Dandakaranya -> Ram Setu -> Akashic Archive.
- **Motifs**: Stepped mandapa plinths, octagonal pillars with restrained gold (`#D5B77C`) capital collars, luminous sapphire lattice screens (`jaali`), concentric astronomical rings, and floating translucent scrolls.
- **Sacred Dignity Rule**: Rama, Hanuman, Lakshmana, Jatayu, Jambavan, and the Vanara Sena are depicted exclusively with reverence, poise, and heroic purpose — never as comic relief or mascots.

## 3. Character Specifications (Consistent Across All 24 Pages)
Every character uses a unified stylized geometric/cinematic silhouette in Three.js procedural 3D + matching SVG portrait rig (`Front`, `Side`, `Three-Quarter` views) and implements the 8 canonical animation states (`idle`, `greeting`, `thinking`, `working`, `success`, `warning`, `failure`, `transition`).

| Character | Role | Proportions & Silhouette | Costume & Materials | Lighting & Colour Identity | Movement Language |
|---|---|---|---|---|---|
| **Rama** | Command, Auth, Dashboard, Workflows, AI Command | Noble 7.5-head heroic proportion; upright stance; crescent bow (`Kodanda`) & quiver | Deep Sapphire (`#111C46`) royal tunic, Royal Indigo (`#1E3273`) drape, Restrained Gold (`#D5B77C`) crown band & armlets | Warm-cool balanced key light + soft gold halo rim | Deliberate, composed, measured archery draw & palm command gestures |
| **Hanuman** | Upload, OCR, Classification, Extraction | Broad-shouldered, athletic 7-head heroic silhouette; sacred mace (`Gada`) crest & subtle radiant aura | Ivory-White (`#F5F7FF`) & Electric Blue (`#3656A8`) waist sash, brushed gold shoulder plates | Crisp Electric Blue (`#3656A8`) key + golden core pulse | Swift, focused, energetic scan sweeps and scroll reception |
| **Lakshmana** | Validation, Cross-Document Comparison | Lean, disciplined 7.5-head archer silhouette; twin scroll calibrator & shield crest | Royal Indigo (`#1E3273`) geometric armor trim, Pale Blue (`#91ACEB`) cape, silver-gold clasps | Sharp cool Sapphire (`#6286D6`) edge lighting | Crisp, analytical, symmetric twin-hand alignment |
| **Jatayu** | Quality Control, Duplicate Detection, Exceptions | Majestic avian guardian silhouette; articulated layered wing planes & observatory crest | Obsidian-Midnight (`#080D25`) feathers edged in Sapphire (`#6286D6`) and Restrained Gold (`#D5B77C`) | Overhead celestial moonbeam + alert amber rim on warning | Dignified slow wing arcs, watchful head tilt |
| **Jambavan** | Knowledge Assistant (RAG), Repository, Audit | Broad, grounded sage-guardian silhouette; tall astrolabe staff & illuminated tome | Deep Indigo robes, Pale Blue (`#91ACEB`) stole, antique bronze-gold filigree | Warm parchment-gold lantern bounce + soft Ice Blue fill | Patient, unhurried sage nods and staff illumination |
| **Vanara Sena** | Bulk Upload, Parallel Agent Workforce | Coordinated squad of agile geometric artisan-scouts with task-indexed crests | Sapphire & Electric Blue tunics with numbered gold shoulder sigils | Synchronized rhythmic pulse per active backend job | Coordinated parallel relays; individual station feedback |

## 4. Expression & Animation State Machine
- `IDLE`: Calm breathing / gentle orbital ring drift.
- `WELCOME`: Dignified bow / salutary hand raise on arrival.
- `ACTION_STARTED`: Focused posture shift toward workspace target.
- `PROCESSING`: Active scanning beam / orbital glyph rotation / bow tension.
- `SUCCESS`: Harmonic gold illumination pulse (only after verified backend response).
- `PARTIAL_SUCCESS`: Split sapphire/amber illumination highlighting completed vs remaining items.
- `WARNING`: Alert amber-gold ring contraction & watchful stance.
- `FAILURE`: Steady protective stance + clear directional recovery cue.
- `RETRY`: Reset breath + renewed focus posture.
- `COMPLETED`: Elevated calm resting radiance.
- `CANCELLED`: Graceful stand-down to `IDLE`.

## 5. Camera & Lighting Language
- **Camera**: Establishing aerial reveal on Opening (`/`), steady low-angle monumental framing on Login (`/login`), calm locked/subtle-parallax framing on all operational workspaces so tables and PDF viewers never wobble.
- **Lighting**: Primary key (`#C4D3F6` cool celestial), Secondary fill (`#1E3273`), Ambient (`#080D25`), Accent (`#D5B77C` restrained gold strictly for milestones/active focal edges).
- **Accessibility & Performance**: 5 quality tiers (`Ultra`, `High`, `Balanced`, `Performance`, `Accessible`), WebGL unavailable static fallback, and `prefers-reduced-motion` instant state transitions.

## 6. Sound Identity
Original Web Audio API synthesis (muted by default; independent Ambience & UI volume sliders):
- Celestial drone (soft fifth interval in D), wind/water filtered noise, gentle bronze bell harmonic (`432Hz` / `648Hz` / `864Hz`), crisp stone-click confirmation, and soft warning chime. No copyrighted music; never conveys critical status via audio alone.
