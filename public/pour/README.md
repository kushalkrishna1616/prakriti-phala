# Pour Scroll Assets Manifest (Phase 3)

This directory contains the layered visual assets and manifest for the signature **PourScroll** section (Spec Sections 7 & 11).

## Current Phase 3 Assets (Illustrative Prototype Layers)
All SVG layers share a synchronized `800×540` coordinate space with the jar lip pivot calibrated at `(330, 210)` (`41.25% 38.89%`):

- `bg.svg` — Warm ivory tabletop backdrop
- `shadow.svg` — Contact shadows for lid, jar, and bowl
- `bowl-back.svg` — Inner stoneware bowl wall
- `heap.svg` — Illustrative powder mound inside the bowl
- `stream.svg` — Flowing powder ribbon from jar lip to bowl
- `jar.svg` — Frosted glass jar body with heritage label
- `lid.svg` — Resting brass lid beside the jar
- `bowl-front.svg` — Outer stoneware bowl rim & body
- `particles.svg` — Subtle floating dust flecks (desktop/tablet only)
- `static-still.svg` — Static composed Beat 4–5 still for `prefers-reduced-motion`, slow connections, and fallback
- `manifest.json` — Declarative asset manifest consumed by `PourScroll`

## Substituting Real Studio Photography in Admin
When real product photography and transparent WebP/AVIF layers are ready, update `manifest.json` (or pass product-specific `PourAssetSet` overrides from MongoDB Admin) without modifying frontend animation code. Optional `streamSprite` (`{ url, frames, columns }`) is also supported for 24–30 frame WebP sprite sheets on desktop/tablet.
