# Pour Scroll Assets Manifest (Reserved for Phase 3)

This directory is reserved for the layered assets and stream sprite sheet used by the `PourScroll` signature section (Spec Sections 7 & 11).

## Expected Assets (when supplied / generated)
- `pour_bg_ivory_1280x800.webp` — Flat ivory paper scene background (≤ 80KB)
- `pour_bowl_back_1280x800.webp` — Bowl inner wall (alpha)
- `pour_bowl_front_1280x800.webp` — Bowl front rim (alpha)
- `pour_jar_body_1280x800.webp` — Frosted glass jar (alpha, pivot at lip)
- `pour_jar_lid_1280x800.webp` — Brass-toned lid resting beside bowl (alpha)
- `pour_shadow_1280x800.webp` — Flat contact shadow (alpha)
- `pour_heap_{slug}_1280x800.webp` — Product-specific powder/flake heap (from real product photo)
- `pour_stream_{slug}_sprite_30f.webp` — 30-frame WebP sprite sheet for desktop/tablet stream (from real product photo/render)
- `pour_static_still_{slug}_1600x1000.webp` — Composite static fallback still for reduced-motion / low-bandwidth devices

## Phase 1 Status
In Phase 1, the `PourScrollReservation` component renders a clearly labelled architectural stage with static placeholder shapes so the layout, `Skip to products` escape hatch, and docked mini-cart control are verified before GSAP ScrollTrigger scrubbing is wired in Phase 3.
