# Prakriti Phala — Production Readiness, Backup & Deployment Guide

> **Status**: Prepared for verification in staging/local production mode. Public deployment remains intentionally paused until business-owner policy sign-off and final launch approval.

---

## 1. Required Production Environment Variables

Configure these server-only and public variables in your hosting provider (never commit `.env.local` or secrets):

| Variable | Required | Scope | Notes |
| --- | --- | --- | --- |
| `MONGODB_URI` | Yes | Server | Production MongoDB Atlas SRV string pointing to dedicated production cluster (`prakriti_phala`). |
| `AUTH_SECRET` | Yes | Server | At least 32 cryptographically random bytes (`openssl rand -base64 32`). |
| `AUTH_URL` | Yes | Server | Full canonical HTTPS URL (e.g., `https://prakritiphala.com`) for Auth.js callbacks in production. |
| `NEXT_PUBLIC_APP_URL` | Yes | Public | Matching canonical HTTPS URL used for canonical URLs, `hreflang`, sitemap, and `robots.txt`. |
| `ADMIN_EMAILS` | Yes | Server | Strictly **at most two** comma-separated verified administrator email addresses. |
| `AUTH_GOOGLE_ID` | Recommended | Server | Google OAuth Client ID for customer & admin Google sign-in. |
| `AUTH_GOOGLE_SECRET` | Recommended | Server | Google OAuth Client Secret. |
| `CLOUDINARY_CLOUD_NAME` | Yes (Media) | Server | Cloudinary Cloud Name for product & category image uploads. |
| `CLOUDINARY_API_KEY` | Yes (Media) | Server | Cloudinary API Key. |
| `CLOUDINARY_API_SECRET` | Yes (Media) | Server | Cloudinary API Secret. |
| `EMAIL_SERVER_HOST` / `PORT` / `USER` / `PASSWORD` / `EMAIL_FROM` | Recommended | Server | SMTP credentials for customer email verification & password resets. |
| `UPSTASH_REDIS_REST_URL` / `TOKEN` | Recommended | Server | Enables distributed multi-instance rate limiting in production serverless/edge runtimes. |
| `SENTRY_DSN` | Optional | Server | Production error monitoring (when activated). |

Postponed / keep unset until future phases: `GEMINI_API_KEY`, `NEXT_PUBLIC_RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`.

---

## 2. MongoDB Backup & Recovery Procedure

### Continuous Snapshots (MongoDB Atlas)
1. Upgrade the production cluster to **Atlas M10+** (or enable scheduled backups) with automated daily snapshots and Point-in-Time Recovery enabled.
2. Restrict Atlas Network Access allowlist cleanly to hosting egress IPs and verified administrator IPs (`0.0.0.0/0` only if required by dynamic serverless functions alongside strict SCRAM-SHA-256 credentials and TLS).

### Logical Backups (`mongodump` / `mongorestore`)
Export all application collections (`categories`, `products`, `variants`, `orders`, `users`, `settings`, `pincodes`, `audit_logs`, `media_assets`):

```bash
mongodump --uri="$MONGODB_URI" --archive=prakriti-phala-backup-$(date +%Y%m%d).gz --gzip
```

Restore safely to a staging/recovery cluster first, verify counts (`19300` indexed documents in `pincodes`, catalog items, `settings`), and only then switch traffic:

```bash
mongorestore --uri="$TARGET_MONGODB_URI" --archive=prakriti-phala-backup-YYYYMMDD.gz --gzip --nsFrom="prakriti_phala.*" --nsTo="prakriti_phala.*"
```

If the `pincodes` collection ever needs fresh re-indexing from the India Post directory CSV:

```bash
node --env-file=.env.local scripts/import-pincodes.ts path/to/pincode.csv
```

---

## 3. Authentication & Security Checklist

- [ ] Google Cloud OAuth Consent Screen switched from **Testing** to **In Production** (so any customer can sign in with Google).
- [ ] Production callback URL `https://<domain>/api/auth/callback/google` added to Google Cloud **Authorized redirect URIs**.
- [ ] Production origin `https://<domain>` added to Google Cloud **Authorized JavaScript origins**.
- [ ] Both allowed administrator accounts in `ADMIN_EMAILS` verified (`emailVerified` set) and MFA/2FA enabled on their Google/email accounts.
- [ ] Confirm `NODE_ENV=production` is active:
  - `__Secure-pp.session-token` (`HttpOnly`, `SameSite=Lax`, `Secure`) cookie policy active.
  - Draft (`status: "draft"`), unreviewed (`compliance.reviewed: false`), and demo (`isDemoVariant: true`) variants are strictly excluded from storefront SSR, `GET /api/products`, sitemap, and `POST /api/orders/whatsapp`.

---

## 4. Business Information Requiring Owner Approval Before Launch

Do **not** fabricate or guess any of these fields prior to public launch. Update them via **Admin Dashboard → Store Settings** and **Admin Dashboard → Products**:

1. **Legal & Statutory Business Details**: Registered physical business address, GSTIN (if registered), FSSAI licence number (when held), and support email.
2. **Store Policy Copy**: Final legal review & approval for About Us, Shipping SLA timelines / flat-rate rules, Return & Refund Policy, Privacy Policy, and Terms & Conditions (English & Telugu).
3. **Product & Compliance Fields**: Verified ingredient lists, allergen declarations, storage guidance, shelf-life durations, and real product photography for all varieties before publishing.
4. **WhatsApp Business Configuration**: Live customer support/order business WhatsApp number, official greetings, and closing templates.

---

## 5. Pre-Deployment & Post-Deployment Verification Steps

### Before Deploying
1. Run `npm audit --omit=dev` (verify 0 high/critical vulnerabilities).
2. Run `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build`.
3. Verify `git ls-files .env.local` is empty and no secrets exist in repository history.

### Immediately After Deploying
1. Open `https://<domain>/robots.txt` and `https://<domain>/sitemap.xml` — verify `/admin`, `/api`, `/account`, `/cart`, and draft products are excluded.
2. Visit `/en` and `/te` — inspect canonical `<link rel="canonical">` and bilingual `hreflang="en"` / `hreflang="te"` tags.
3. Verify `/en/shop` displays only **published** products with real prices (`no DEMO/PLACEHOLDER tags`), and `/en/product/<draft-slug>` returns 404.
4. Test `/en/cart` PIN code lookup with `560071` (accepted), `500001` (rejected), and `000000` (invalid) -> verify WhatsApp click-to-chat opens properly.
5. Sign in to `https://<domain>/admin/login` with authorized admin email -> confirm test order -> verify atomic inventory deduction -> verify cancel restores stock -> clean up test order.
