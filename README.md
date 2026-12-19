# MANTO – secure fashion shop with AI Virtual Try-On

Node.js + Express + MySQL 8 server that also serves the storefront (`public/index.html`, a Nest-style shop layout with the MANTO animations) and the admin panel (`/admin`, built with the Wix Design System).
All business rules and security controls live on the **server**; the browser is treated as untrusted.

## Run locally
```bash
npm install
cp .env.example .env          # fill DB_*, SESSION_SECRET, FILE_SIGNING_SECRET (openssl rand -hex 48)
mysql -e "CREATE DATABASE fashion_store CHARACTER SET utf8mb4"
npm run seed                  # tables, 19 demo products with generated JPEG images in public/images/products/, FLORAL-001 (try-on on), MANTO10 coupon, owner admin
npm start                     # http://localhost:4000   admin: http://localhost:4000/admin
node test/smoke.mjs           # API + security checks against the running server
npm run build:admin           # only if you change admin-app/ (the built panel is already in public/admin)
```
`SEED_OWNER_PASSWORD` sets the first admin password; otherwise a random one is printed once.
With no `FAL_KEY` the try-on uses a clearly labelled **MOCK** provider (no AI). Add `FAL_KEY` for real results.

## Security controls (where they live)
| Control | Implementation |
|---|---|
| Passwords | scrypt (N=32768), per-user salt, timing-safe compare, dummy hash for unknown users (`server/auth.js`) |
| Sessions | 256-bit random token in `HttpOnly; SameSite=Strict; Secure(prod); __Host-` cookie; only SHA-256 stored; idle + absolute expiry; new session on login; revoked when account disabled |
| Separate admin auth | own table, own cookie, 30-min idle / 8-h max, roles `owner / manager / support`, strict login limiter |
| CSRF | per-session HMAC token required on every POST/PUT/PATCH/DELETE, plus `Origin` and `Sec-Fetch-Site` checks |
| Brute force | per-account lockout (5 fails → 15 min) + per-IP rate limits (global, auth, admin, try-on) |
| Input validation | zod, `.strict()` schemas on every route (unknown keys rejected), parameterised SQL only, whitelisted sort/filter columns |
| Prices & stock | never trusted from the client; recomputed in a transaction with row locks; idempotency keys stop double orders |
| Access control | ownership enforced inside SQL (`WHERE user_id=?`) – no IDOR; admin routes behind `requireAdmin(role)`; every admin write is audit-logged |
| Headers | helmet: strict CSP (`script-src 'self'`, no inline scripts), HSTS (prod), frame-deny, no-referrer, nosniff, Permissions-Policy, `no-store` on API |
| Uploads | 10 MB cap; real magic-byte check; pixel limits; re-encoded to clean JPEG (EXIF/GPS and polyglot payloads dropped) |
| Customer photos | private directory outside the web root, random 192-bit names, never served statically; owner-only or 5-min HMAC-signed links; source photo deleted as soon as the result exists; results auto-deleted after `TRYON_RETENTION_HOURS`; user-initiated delete |
| Consent | must be `true` and match `CONSENT_POLICY_VERSION`; timestamp + version stored per job |
| AI provider | key only in server env; adapter pattern; provider result URL host allow-list (SSRF guard), size/time caps, re-validated image |
| Cost control | per-user and global daily quotas (editable in admin), one job at a time per user, est. spend on dashboard |
| Errors / logs | generic messages to clients; no stack traces, SQL, keys or image data in logs; admins see try-on metadata only |

## Production checklist
1. Put nginx in front (`deploy-nginx.conf.example`), enable HTTPS, set `NODE_ENV=production`, `TRUST_PROXY=1`, `CLIENT_ORIGIN=https://your-domain`.
2. Use a least-privilege MySQL user, strong random secrets from a secret manager, and never commit `.env`.
3. Change the seeded owner password; add TOTP/2FA for admins before launch.
4. Back up MySQL; keep `storage/private` on encrypted disk (or swap `server/tryon/storage.js` for S3 with private buckets).
5. Have a lawyer review `public/privacy.html`; confirm provider pricing/schema; run `npm audit` regularly.

## Not included (scope you can add next)
Redis/BullMQ (a DB-backed queue with `FOR UPDATE SKIP LOCKED` is used instead), S3 storage, email/phone verification and password reset, online payments (bKash/Nagad/cards), admin 2FA, malware scanning of uploads.

## Server and API (`server/`)
- `server/index.js` starts Express; `server/app.js` wires security middleware; `server/routes/public.js`, `admin.js`, `tryon.js` hold all endpoints under `/api/v1`.
- **Server-side cart** (`carts`, `cart_items` tables): works for signed-in users and guests (guest key = SHA-256 of the httpOnly `anon` cookie); server recomputes prices, discount, stock limits and shipping from MySQL; guest cart and wishlist are merged into the account on login/register.
- **Saved addresses** (`/api/v1/addresses` CRUD, max 10, used to prefill checkout), **public settings** (`/api/v1/settings` for shipping/free-delivery threshold), **public coupons** (`/api/v1/coupons`), newsletter subscription.
- **Admin**: categories CRUD, newsletter list, products (with optional `imageUrl`), orders, customers, try-on settings/jobs, coupons, admin accounts, review moderation (`GET/PATCH /api/v1/admin/reviews`) and audit log.
- **Product details page**: `/product/<slug>` (`public/product.html`, `product.js`, `product-page.css`) loads `/api/v1/products/:slug` and renders details, gallery, buy box, DB-backed rating summary, star distribution, customer reviews, related products, and a review form.
- **Ratings & reviews** (`product_reviews` table): `GET /api/v1/products/:slug/reviews`; `POST /api/v1/products/:slug/reviews` (signed-in customers, one review per customer/product, updates on re-submit); admin `GET/PATCH /api/v1/admin/reviews` to hide/unhide. Seed adds demo reviews; hiding a review removes it from the average. Product list/detail responses include `rating:{avg,count}` (and detail adds `stars` + `reviews`).
- Every storefront feature reads/writes data through these APIs: product catalogue, images, categories, colours, cart, wishlist, coupons, shipping thresholds, orders, addresses and try-on. Demo product images are generated as JPEGs by `npm run seed` into `public/images/products/` and their URLs stored in `products.image_url`.

## Storefront layout and admin panel
- **Layout** (own code and illustrations, inspired by the structure of the Nest e-commerce theme): promo top bar, search header with category select, sticky nav with a categories menu, hero slider, top-categories carousel, promo banners, best sells with tabs, deals-of-the-day countdown, then the MANTO lookbook, draggable rail and try-on studio, the shop, newsletter, feature strip, footer, cookie notice and a mobile bottom nav. Product and banner art is SVG; replace it with licensed photography for launch.
- **Placeholders to replace:** phone `+880 1XXX-XXXXXX`, email, address, and the privacy text. There are no fake customer reviews on purpose; add real ones when you have them.
- **Admin** (`admin-app/`, React + Vite + `@wix/design-system`): dashboard, products (with garment-image upload and try-on switch), orders, customers, try-on limits and jobs, coupons, admin accounts and audit log. It is served at `/admin` with its own CSP that additionally allows the Wix font CDN (`static.parastorage.com`) for fonts only; self-host the fonts if you want a fully closed CSP.
