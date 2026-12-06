# Prakriti Phala (`ప్రకృతి ఫల`)

Premium e-commerce storefront for traditional Indian powders (**Podulu / పొడులు**) and flakes (**Palukulu / పలుకులు**), built strictly against `docs/Prakriti Phala — Design & Implementation Specification.pdf`.

## Project Status

- **Phase 1 — Project Setup and Premium Frontend (Completed)**:
  - Next.js App Router (`16.5.0`), strict TypeScript, Tailwind CSS v4, Radix/shadcn-style UI primitives, and `lucide-react`.
  - Bilingual English & Telugu (`EN | తె`) routing via `next-intl` (`/en`, `/te`).
  - Design system tokens (`forest`, `ivory`, `gold`, `spice`, `brown`), `Fraunces` + `DM Sans` + `Noto Serif Telugu` + `Noto Sans Telugu` typography, and paper-grain/botanical ornament styling.
  - Responsive homepage with announcement bar, hide-on-scroll header + `Shop` mega-menu, cinematic hero, reserved `PourScroll` stage (prepared for GSAP ScrollTrigger), category showcase, featured + 17-product draft preview catalogue (4-column desktop, 3-column tablet, 2-column mobile), brand story placeholders, honest reviews empty state, 2-column FAQ accordion, footer with `Reduce motion` toggle, mobile bottom tab bar, and floating chatbot UI preview.
- **Upcoming Phases**: MongoDB/Mongoose integration, Auth.js & RBAC, full GSAP ScrollTrigger `PourScroll`, Razorpay checkout & webhooks, Admin dashboard, and Gemini AI assistant.

> **Content Integrity Note**: All 17 specification products are seeded as `status: "draft"` in `src/data/preview-catalogue.ts`. Unconfirmed fields (prices, weights, stock, ingredients, reviews, FSSAI/GSTIN/legal policies, and Telugu spellings for `Alanerudu` and `Senku Puvulu`) remain explicitly marked as placeholders.

## Tech Stack

- **Framework**: Next.js `16.5.0` (App Router, Turbopack), React `19`
- **Language**: TypeScript (`strict: true`)
- **Styling & UI**: Tailwind CSS v4, Radix UI (`@radix-ui/react-dialog`, `@radix-ui/react-accordion`, `@radix-ui/react-slot`), `class-variance-authority`, `lucide-react`
- **Localization**: `next-intl` (`/en`, `/te`)
- **Motion**: `framer-motion` (UI transitions), `gsap` + `@gsap/react` (prepared for Phase 3 Pour Scroll)

## Local Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Environment variables**

   Copy `.env.example` to `.env.local` when configuring external services in later phases (no secrets are required for Phase 1 frontend preview):

   ```bash
   cp .env.example .env.local
   ```

3. **Run the development server**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) (redirects/serves `/en` or `/te` based on locale preference).

4. **Verification scripts**

   ```bash
   npm run lint
   npm run typecheck
   npm run build
   ```

## Repository Structure

```text
├── docs/                  # Master Design & Implementation Specification PDF
├── messages/              # Bilingual localization dictionaries (en.json, te.json)
├── public/pour/           # Reserved Pour Scroll asset manifest (Phase 3)
├── src/
│   ├── app/[locale]/      # Locale-prefixed App Router layout & pages
│   ├── components/        # Reusable UI, brand, layout, home, product & overlay components
│   ├── data/              # Centralized development preview catalogue (17 draft products)
│   ├── lib/               # Catalog repository interface, i18n routing, GSAP loader, utilities
│   └── proxy.ts           # Next.js 16 locale routing proxy
├── .env.example           # Environment variable names only (no secrets)
└── AGENTS.md              # Repository rules & permanent development workflow
```
