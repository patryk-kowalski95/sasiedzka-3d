# Sąsiedzka 3D — Interactive House Walkthrough & 2D Plan

Interactive Three.js 3D walkthrough, synchronized 2D architectural floor plan, and build-time contractor documentation portal for a two-story Modern Barn house project.

## Features
- **Interactive 3D Walkthrough**: Orbit & walkable first-person (`WASD` + crouch `Ctrl` + jump `Space`) modes across Parter, Piętro, double-height mezzanine, terrace, playground, and full 2001 m² plot.
- **Interactive Elements**: Clickable doors, drawers, appliances, stair baby gates, switches, and lighting circuits with day / dusk / night presets.
- **Live Feature Toggles**:
  - `?plot=0` — disable full 2001 m² plot environment
  - `?ikea=1` — swap custom millwork closets (`Spiżarnia`, `Garderoba Parter`, `Garderoba Master`) to IKEA `PAX / METOD / BOAXEL` variants
  - `?lq=1` — lightweight performance mode (flat materials, shadows & PMREM disabled)
  - `/garden-config.json` — backend feature flag (`{"gardenExtras": true/false}`) for backyard mini ramp & street workout park
- **Living-Home Family Scenarios**: Randomized collision-free everyday scenes on page load (overrideable via `?franio=...&martyna=...&patryk=...&babcia=...&dziadek=...`).
- **2D Interactive Floor Plan**: Synchronized SVG floor plan with electrical sockets, lighting circuits, ruler tool, and SVG export.
- **Contractor Documentation Portal (`/dokumentacja/`)**: Generated from `docs/*.md` and `docs/*.csv` during `npm run build`.

## Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
```

Builds `public/dokumentacja/`, bundles assets with Vite into `dist/`, and precompresses static assets (`.br` / `.gz`).
