# Pour Scroll Visual Assets & Cutout Specification

This folder stores the layered visual assets used by `PourScroll`.

## Active Assets
- `atelier-bg.webp` (`1600×900`, ~41 KB) — Photorealistic generated limestone tabletop & botanical leaf scenography (decorative environment only; no product depicted).
- `shadow.svg`, `bowl-back.svg`, `bowl-front.svg`, `heap.svg`, `stream.svg`, `jar.svg`, `lid.svg`, `particles.svg`, `static-still.svg` — Synchronized `800×540` transparent foreground layers aligned to jar lip pivot `(330, 210)` (`41.25% 38.89%`).
- `manifest.json` — Asset manifest consumed by `PourScroll`.

## Required Transparent Studio Assets (To Substitute Real Product Photography)
When photographing or rendering the physical jar and product, provide transparent PNG/WebP cutouts at **1600×1080px** (or **2560×1600px** @2x) sharing the exact same canvas frame and lip pivot:

1. `jar-cutout.webp` (`1600×1080`, RGBA transparent) — Frosted glass jar upright with real Prakriti Phala label; lip aligned at `41.25% X, 38.89% Y`.
2. `lid-cutout.webp` (`1600×1080`, RGBA transparent) — Brushed brass lid resting to the left of the jar.
3. `bowl-back.webp` (`1600×1080`, RGBA transparent) — Ceramic stoneware bowl interior wall.
4. `bowl-front.webp` (`1600×1080`, RGBA transparent) — Ceramic stoneware bowl outer front rim/body (exact pixel match with `bowl-back.webp`).
5. `powder-mound.webp` (`1600×1080`, RGBA transparent) — Real photographed mound of the featured product seated inside the bowl opening.
6. `powder-stream-sprite.webp` (`30 frames`, each `1600×1080`, RGBA transparent) — Falling powder ribbon from lip into bowl.
7. `contact-shadows.webp` (`1600×1080`, RGBA transparent) — Soft directional shadows beneath lid, jar, and bowl.
8. `static-fallback.webp` (`1600×1080`, RGB/WebP) — Full composite still for reduced-motion / slow-network fallback.
