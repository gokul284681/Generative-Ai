# INSUREIQ – THE ETERNAL SAGA: DESIGN SYSTEM SPECIFICATION

## 1. Colour System

### Primary Palette
| Token | Hex | Usage |
|---|---|---|
| `--bg-midnight` | `#080D25` | Primary dark canvas |
| `--surface-sapphire` | `#111C46` | Primary elevated cards & panels |
| `--surface-indigo` | `#1E3273` | Navigation rail, headers, active containers |
| `--accent-electric` | `#3656A8` | Primary interactive buttons & focus rings |
| `--accent-sapphire` | `#6286D6` | Hover highlights, active data series |
| `--accent-pale` | `#91ACEB` | Secondary badges, subtle borders |
| `--text-ice` | `#C4D3F6` | Secondary text, light theme surfaces |
| `--text-white` | `#F5F7FF` | Primary dark-theme text |
| `--accent-gold` | `#D5B77C` | Restrained architectural & milestone highlights |

### Semantic Status Colours (Always Paired with Icon + Text Label)
- **Success**: `#22C55E` (bg `rgba(34,197,94,0.14)`, border `rgba(34,197,94,0.4)`)
- **Warning / Human Review**: `#F59E0B` (bg `rgba(245,158,11,0.14)`, border `rgba(245,158,11,0.4)`)
- **Error / Exception**: `#EF4444` (bg `rgba(239,68,68,0.14)`, border `rgba(239,68,68,0.4)`)
- **Info / Processing**: `#6286D6` (bg `rgba(98,134,214,0.18)`, border `rgba(98,134,214,0.45)`)
- **Pending**: `#91ACEB`
- **Disabled**: `#64748B`

### Light Theme Adaptation
When the user switches to Light Theme, backgrounds shift cleanly to soft Ice-Porcelain (`#F5F7FF` / `#EEF2FF`), surfaces to `#FFFFFF`, borders to `#C4D3F6`, primary text to `#080D25`, and secondary text to `#1E3273`, preserving contrast >= 4.5:1 (WCAG AA).

## 2. Typography
- **UI & Data**: `Inter`, system-ui, sans-serif (`tabular-nums` for metrics, premiums, dates).
- **Cinematic Display**: `Cinzel`, Georgia, serif (used selectively for destination titles and chapter headings).
- **Identifiers & Audit**: `JetBrains Mono`, monospace (policy numbers, hashes, correlation IDs).

## 3. Spacing, Radius & Elevation
- **Spacing Scale**: `4px`, `8px`, `12px`, `16px`, `20px`, `24px`, `32px`, `48px`.
- **Radii**: `6px` (chips), `10px` (inputs/buttons), `14px` (cards/glass panels), `20px` (modals/portals).
- **Glass Panel Surface**: `backdrop-filter: blur(14px)` with `1px solid rgba(145, 172, 235, 0.18)` and restrained inner shadow.

## 4. Four Experience Modes
1. **Epic**: Full 3D background environments, interactive character presence, atmospheric particles, cinematic transitions.
2. **Immersive**: Balanced 3D header/companion, reduced particles, focused operational clarity.
3. **Professional**: Static crisp backgrounds, compact high-density tables, zero decorative transitions, minimal character footprint.
4. **Presentation**: Guided scenario narration banner, clearly badged `DEMO` indicators, step walkthrough controls.

Switching modes preserves route, search, filters, selected document, and active workflow state.
