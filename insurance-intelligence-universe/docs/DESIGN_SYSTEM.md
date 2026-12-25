# Insurance Intelligence Universe — Global Design System & 3D Visual Language

## 1. Design Philosophy
**Insurance Intelligence Universe (IIU)** blends **high-trust enterprise SaaS usability** with **cheerful, futuristic 3D visual storytelling and ethical gamification**. Every 3D asset, micro-interaction, and glassmorphic panel exists to communicate system state, highlight evidence, and recognize verified craftsmanship—never to clutter operational data or pressure underwriting decisions.

### Core Principles
1. **3D as Signal, Not Noise**: WebGL Three.js scenes and isometric SVG/CSS 3D visuals represent live pipeline load, upload volume, AI reasoning confidence, and earned recognition. Operational tables, PDF viewers, and field editors remain flat, ultra-crisp, and high-contrast.
2. **Bento Grid + Glassmorphism + Subtle Depth**: Modular rounded Bento cards (`20px` radius) combine translucent glass surfaces (`backdrop-filter: blur(16px)`), crisp 1px borders, and restrained ambient shadows.
3. **Compliance-First Motivation**: Celebration (confetti, badge glow, gentle sound chime) is strictly reserved for verified quality milestones, learning completion, and submission intake—**never** on underwriting approvals, declines, or unverified bulk acceptance.
4. **WCAG 2.2 AA & Reduced Motion by Default**: Every interactive surface meets >=4.5:1 text contrast in both Light and Dark themes, supports full keyboard navigation, provides `aria-live` status announcements, and honors `prefers-reduced-motion` plus an explicit top-bar Reduced Motion toggle.

---

## 2. Colour System (Light & Dark Themes)

| Token | Hex / Value | Role |
|---|---|---|
| `Deep Navy` | `#0B132B` | Primary anchor ink (Light) / Canvas backdrop (Dark) |
| `Electric Blue` | `#2563EB` | Primary actions, focus rings, active nav, info states |
| `Royal Purple` | `#6D28D9` | AI intelligence, Aria companion, workflow AI nodes |
| `Cyan` | `#06B6D4` | Live pipeline telemetry, OCR scan beams, data particles |
| `Mint Green` | `#10B981` | Verified processing, SLA health, completed stages |
| `Soft Lavender` | `#EDE9FE` | AI insight card tint (Light) |
| `Sky Blue` | `#E0F2FE` | Upload & intake surface highlight |
| `Light Grey` / `Off-White` / `Warm Neutral` | `#F1F5F9` / `#F8FAFC` / `#FBF9F6` | Layered light-mode surfaces |
| **Semantic: Success** | `#059669` (L) / `#34D399` (D) | Verified extractions, passed QC checks |
| **Semantic: Warning** | `#D97706` (L) / `#FBBF24` (D) | Low confidence, approaching SLA |
| **Semantic: Critical** | `#DC2626` (L) / `#F87171` (D) | Conflicting values, missing required docs, SLA breach |
| **Semantic: Info** | `#2563EB` (L) / `#60A5FA` (D) | System guidance, neutral status |
| **Semantic: AI** | `#6D28D9` (L) / `#A78BFA` (D) | AI classification, OCR bounding boxes, Aria citations |

---

## 3. 3D Design Language Library
1. **3D AI Companion ("Aria")**: Interactive WebGL crystalline orb + expressive floating ring and visor core. Reacts smoothly to user hover, pulses Cyan/Purple when analyzing documents, and emits a gentle Mint halo on verified milestones.
2. **3D AI Processing Core**: Rotating multi-ring orbital core with floating data particles representing active batch throughput in the Command Centre.
3. **3D Upload Cloud & Document Stack**: Layered isometric floating folders and animated stacking PDF cards that physically rise as files pass validation & duplicate checks.
4. **3D Progress Rings**: Layered depth rings with specular edge highlights for Daily Progress, Batch Completion, and SLA Health.
5. **3D Achievement Trophies & Badges**: Metallic/glass tilt-reactive shields with engraved emblems for all 12 platform badges.
6. **Animated Workflow Nodes**: Elevated glass nodes connected by flowing energy conduits (`Upload → Classification → OCR → Extraction → Validation → QC → Completion`).

---

## 4. Motion & Sound Guidelines
- **Micro-feedback (160ms)**: Button press, field acceptance, filter toggle.
- **Panel & Route Transitions (240ms)**: Subtle slide + fade (`y: 8 -> 0`) without blocking clicks.
- **3D Ambient Float (4s–6s loop)**: Automatically paused when **Reduced Motion** is enabled.
- **Sound Feedback**: Synthesized subtle Web Audio API harmonic tones (upload complete, verified milestone, badge unlock). **Disabled by default**; toggled from header accessibility controls.

---

## 5. Responsive Breakpoints
- **Desktop (`>=1280px`)**: Full persistent collapsible navigation rail, multi-column Bento grid, 3-panel AI Document Workspace, WebGL 3D hero scenes.
- **Tablet (`768px–1279px`)**: Compact icon rail, 2-column Bento grid, tabbed Document/Fields drawer, lightweight 3D mode.
- **Mobile (`<768px`)**: Bottom/drawer navigation, single-column mission & submission progress cards, quick document upload, notification & mission check-ins, WebGL gracefully replaced by lightweight SVG 3D illustrations.
