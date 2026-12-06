<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Permanent Development Workflow

All future phases, features, bug fixes, and approved updates in this repository **must** follow this workflow:

1. **Implement** the requested changes strictly aligned with `docs/Prakriti Phala — Design & Implementation Specification.pdf`.
2. **Test** the changes thoroughly (including responsive mobile, tablet, and desktop views where UI is affected).
3. **Verify checks**: Run `npm run lint`, `npm run typecheck`, and `npm run build`.
4. **Fix all errors** before committing — never commit or push broken code.
5. **Security & Diff Review**: Inspect `git status` and `git diff --cached` before committing to ensure zero secrets, API keys, `.env*` files (other than `.env.example`), or credential artifacts are staged.
6. **Commit** with a clear, meaningful commit message on `main` (or the active feature branch before merging into `main`).
7. **Push** tested changes to GitHub (`origin main`). Never force push (`--force` / `-f`) and always preserve existing remote history.
8. **Report** the commit hash, push status, verification results, and summary of completed changes.

### Non-Negotiable Content & Security Rules

- Never invent product prices, weights, stock counts, ingredients, nutritional values, shelf life, certifications, FSSAI/GSTIN numbers, reviews, or health claims. Keep unconfirmed fields as clearly labelled placeholders or honest empty states.
- Never hardcode secrets or expose server-only keys via `NEXT_PUBLIC_` (only `NEXT_PUBLIC_RAZORPAY_KEY_ID` may be public when Razorpay is integrated).
- Keep `.env.example` limited to variable names and dummy/empty values only.
