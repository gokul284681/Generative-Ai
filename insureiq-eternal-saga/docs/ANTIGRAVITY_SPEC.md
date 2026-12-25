# INSUREIQ — Antigravity UI/UX Build Specification

## 1. Project Overview
Build **INSUREIQ ("The Kingdom of Intelligence")**, an AI-powered Insurance Document Processing SaaS platform combining Ramayana-inspired mythological visual storytelling with dark royal-blue glassmorphism and real-time AI agent telemetry.

## 2. Tech Stack Recommendation for Antigravity
- **Framework**: Next.js (App Router) or Vite + React + TypeScript
- **Styling**: Tailwind CSS + custom glassmorphism (`styles/animations.css`)
- **Motion**: Framer Motion + Lottie (`lottie-react`) for micro-interactions
- **Icons**: Lucide React (fallback) + custom 3D neon icon pack in `public/assets/icons/`
- **Charts**: Recharts or Tremor for Key Metrics & Live Monitoring

## 3. Folder Setup
Place the downloaded 4K generated images into `public/assets/`:
```
public/
  assets/
    backgrounds/
      01_login_rama_hero.png
      02_ayodhya_dashboard.png
      03_dandakaranya_classification.png
      04_lanka_exceptions.png
      05_ai_command_centre.png
    characters/
      06_hanuman_assistant_avatar.png
    animations/
      (optional MP4/WebM seamless loops)
    icons/
      (3D transparent PNG/WebP icons)
```

## 4. Core Pages & Interactive Flows
1. **Login (`/login`)**: Full-bleed `01_login_rama_hero.png` using `AnimatedHeroBackground`. Right-side glassmorphic card (`Email`, `Password`, `Login`, `Continue with Google`, `Continue with Microsoft`). On submit -> trigger arrow-bullseye success transition.
2. **Ayodhya Dashboard (`/dashboard`)**:
   - Collapsible left sidebar: Home, Upload Documents, Processing Hub, AI Agents, Analytics, Reports, Exception Queue (badge), Knowledge Assist, Settings.
   - Hero banner with greeting + "Explore Your Kingdom" gold shimmer CTA.
   - **Document Processing Journey** interactive stepper: Upload -> OCR -> Classification -> Extraction -> Validation -> QC -> Completion.
   - **Key Metrics** 2x2 KPI grid (Documents Processed, Accuracy Rate, Avg Processing Time, Quality Score).
   - **AI Agent Command Centre** radial node map (Rama: Orchestrator, Hanuman: Extractor, Lakshmana: Validator, Jatayu: Quality Guard, Jambavan: Knowledge).
   - **Ask Hanuman** bottom-right floating chat/voice widget using `06_hanuman_assistant_avatar.png`.
3. **Dandakaranya Classification Engine (`/classification`)**: `03_dandakaranya_classification.png` backdrop with floating interactive glowing category cards (Health, Life, Auto/Motor, Property) and live document drag-and-drop routing.
4. **Lanka Exception Management (`/exceptions`)**: `04_lanka_exceptions.png` backdrop with amber/ember alert cards on the left (Policy Mismatch, Data Inconsistency, Missing Documents) and side-by-side document diff resolver.
5. **AI Command Centre (`/command-centre`)**: `05_ai_command_centre.png` backdrop with live WebSocket/mock telemetry overlay (Active Agents, Processing, Completed, Exceptions).

## 5. Prompt to Paste Directly into Antigravity
> "Read `ANTIGRAVITY_SPEC.md`, `design-tokens.json`, `assets/asset-manifest.json`, `styles/animations.css`, and `components/AnimatedHeroBackground.tsx`. Scaffold a complete React + TypeScript + Tailwind CSS + Framer Motion web application for INSUREIQ implementing all 5 routes (`/login`, `/dashboard`, `/classification`, `/exceptions`, `/command-centre`) plus the floating Ask Hanuman assistant drawer. Wire every screen to the exact image paths listed in `asset-manifest.json` with smooth parallax, glassmorphic cards, and responsive layouts."
