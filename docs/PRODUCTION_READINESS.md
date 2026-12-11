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

## 4. Business Information Owner Approval Checklist (Before Launch)

Do **not** fabricate or guess any of these fields prior to public launch. Review and approve each item via **Admin Dashboard → Store Settings**, **Admin Dashboard → Products**, and **Admin Dashboard → Store Settings → Policy Pages**:

- [ ] **Business Name**: Legal entity & trading name (`Prakriti Phala / ప్రకృతి ఫల`) confirmed.
- [ ] **Business Contact Email**: Active monitored support inbox saved in Store Settings.
- [ ] **Business WhatsApp Number**: Verified WhatsApp number with country code (`91...`), greeting, and closing copy saved and enabled in Store Settings.
- [ ] **Business Address**: Registered physical / kitchen / dispatch address saved in Store Settings.
- [ ] **Product Photographs**: Real photography uploaded to Cloudinary for every published item (`Pouch Front`, `Bowl / Loose`, `Label Back` as applicable).
- [ ] **Actual Product Prices**: Confirmed INR prices per weight variant (`100g`, `250g`, custom) entered in MongoDB.
- [ ] **Available Weights**: Verified pack weights (`grams`, labels, SKUs, active flags) confirmed for each product.
- [ ] **Stock Quantities**: Accurate opening inventory packet counts and low-stock thresholds saved.
- [ ] **Verified Ingredients & Intended Uses**: Confirmed pack ingredients, allergen declarations, storage notes, shelf life, and culinary intended uses reviewed (`Compliance & Details Verified` checked).
- [ ] **Food Safety & Business Registrations**: Applicable FSSAI licence number (when held) and GSTIN (if registered) verified and entered without guesswork.
- [ ] **Shipping Policy**: Dispatch SLA, Karnataka / Tamil Nadu / Andhra Pradesh coverage rules, and WhatsApp delivery fee confirmation terms approved (EN & TE).
- [ ] **Return & Refund Policy**: Eligibility, damaged-pack claim window, and resolution workflow approved (EN & TE).
- [ ] **Privacy Policy**: Data collection scope (orders, WhatsApp click-to-chat, accounts, cookies) legally approved (EN & TE).
- [ ] **Terms & Conditions**: Order confirmation, stock availability, and WhatsApp pricing confirmation terms approved (EN & TE).

---

## 5. Recommended Hosting Plan & Estimated Costs

| Service | Initial Launch Option | Production Scaling Option | Estimated Cost (USD / mo) |
| --- | --- | --- | --- |
| **App Hosting (Vercel)** | Hobby *(non-commercial testing only)* | **Vercel Pro** *(commercial e-commerce, SSL, Edge CDN, Analytics)* | `$0` test / `$20 / mo` commercial |
| **Database (MongoDB Atlas)** | M0 Free *(512 MB, no automated PITR backups)* | **Atlas M10 Dedicated** *(automated daily backups + PITR + VPC)* | `$0` test / `~$57 / mo` production |
| **Product Media (Cloudinary)** | Free *(25 monthly credits, 25 GB bandwidth)* | **Cloudinary Plus** *(when storage/bandwidth scales)* | `$0` initial / `$89 / mo` if exceeded |
| **Rate Limiting (Upstash Redis)** | Free Tier *(10,000 commands/day)* | Pay-as-you-go | `$0` initial |
| **Google OAuth & Auth.js** | Google Cloud OAuth 2.0 | Same | `$0` |
| **Custom Domain** | `.in` / `.com` domain registration | Same | `~$10–$15 / year` |

### Vercel Deployment Checklist (When Approved to Launch)
1. Connect GitHub repository `kushalkrishna1616/prakriti-phala` (branch `main`, Framework Preset: **Next.js**, Node.js `22.x`).
2. Add all required **Production Environment Variables** from Section 1 (`MONGODB_URI`, `AUTH_SECRET`, `AUTH_URL`, `NEXT_PUBLIC_APP_URL`, `ADMIN_EMAILS`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `CLOUDINARY_*`, optional `EMAIL_SERVER_*` / `UPSTASH_REDIS_*`).
3. Verify MongoDB Atlas connection pooling (`maxPoolSize: 10`, `minPoolSize: 0` configured in `src/lib/db/mongoose.ts`) and Atlas Network Access allowlist.
4. Update Google Cloud OAuth Consent Screen to **In Production** and add `https://<your-domain>/api/auth/callback/google` before enabling customer Google sign-in on production.

---

## 6. Pre-Deployment & Post-Deployment Verification Steps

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
