# Insurance Intelligence Universe — Engineering & Architecture Specification

## 1. Technology Stack
- **Framework**: React 19 + TypeScript (`strict`, `verbatimModuleSyntax`, `erasableSyntaxOnly`)
- **Build & Tooling**: Vite 8 + Tailwind CSS v4 (`@tailwindcss/vite`) + `oxlint`
- **3D & Motion**: Three.js (`WebGLRenderer` with automatic SVG fallback) + Framer Motion
- **Icons**: `lucide-react`
- **Design Tokens**: W3C-aligned `tokens/design-tokens.json` + Light/Dark CSS variables in `src/index.css`

## 2. Code-Split Screen Architecture
All 15 platform screens are dynamically imported via `React.lazy()` in `src/App.tsx` so operational views stay fast and Three.js assets only load when needed:
- **Flagship 5**:
  1. `DashboardScreen.tsx` (Screen 01) — Bento grid + `ThreeAICompanion` + Daily Missions + Team Challenges
  2. `BatchCommandScreen.tsx` (Screen 05) — `ThreeProcessingCore` + 7-stage pipeline + `ThreeUploadCloud` + per-document states
  3. `AIDocWorkspaceScreen.tsx` (Screen 06) — 3-Panel Doc List / PDF Bounding-Box Viewer / Field Extraction + Cross-Doc Compare
  4. `QCReviewScreen.tsx` (Screen 07) — Review queue + Original vs AI comparison + mandatory audit comment gate
  5. `AIAssistantAndAchievementsScreen.tsx` (Screens 12 & 13) — Evidence-cited Aria AI Studio + 5 Levels + 12 3D Badges + XP Ledger
- **Supporting Lifecycle & Governance**:
  - `SubmissionAndUploadScreens.tsx` (Screens 02, 03, 04)
  - `OperationsAndUnderwritingScreens.tsx` (Screens 08, 09, 10)
  - `WorkflowAnalyticsAdminScreens.tsx` (Screens 11, 14, 15)

## 3. Accessibility, Sensory & Security Controls
- **WCAG 2.2 AA**: High-contrast Light and Dark themes, skip-to-workspace link, keyboard-accessible search modal (`Ctrl+K` / `Esc`), `aria-live="polite"` XP & status toast region.
- **Reduced Motion**: Honors OS `prefers-reduced-motion: reduce` and provides a top-bar **3D Motion / Motion: Reduced** toggle that disables animations and swaps WebGL scenes to crisp static SVG illustrations.
- **Sound Feedback**: Synthesized Web Audio API chimes (`src/utils/sound.ts`) disabled by default and user-controlled from the header.
- **Compliance Firewall**: Underwriting (`underwriting`) and Approval (`approval_centre`) suppress celebratory gamification mechanics so financial & risk decisions remain strictly audit-driven.
