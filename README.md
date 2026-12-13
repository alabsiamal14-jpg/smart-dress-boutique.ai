# Multi-tenant e-commerce template (Next.js App Router + PostgreSQL + Drizzle)

A production-oriented storefront template where **every merchant gets an independent
store** — own URL, identity, catalogue, prices, orders and admin panel — on one
deployment. Arabic (RTL) and English (LTR) are supported out of the box.

---

## 1. URLs

| What | URL |
| --- | --- |
| Platform landing (lists stores) | `/` |
| Storefront | `/s/{storeSlug}/{ar\|en}` |
| Merchant admin | `/admin/{storeSlug}` (login at `/admin/{storeSlug}/login`) |
| Platform admin (create stores) | `/platform` |
| Store-scoped API | `/api/s/{storeSlug}/...` |
| Admin API | `/api/admin/{storeSlug}/...` |

`/s/jumla` redirects to `/s/jumla/ar` (or `/en`, based on the `jumla_locale`
cookie / `Accept-Language`). Legacy single-tenant URLs (`/products`, `/checkout`,
…) redirect to the default store.

### Custom domains

Set `PLATFORM_HOSTS` to the host(s) that serve the platform itself. **Any other
host is treated as a tenant host** and its requests are rewritten to that
store, so a merchant can use clean URLs:

```
PLATFORM_HOSTS=app.yourdomain.com
```

Then set the merchant's **Custom domain** in Admin → Settings (e.g.
`shop.merchant.com`) and point its DNS to the deployment. `shop.merchant.com`
now serves `/ar`, `/en/products`, … directly.

---

## 2. Multi-tenancy & data isolation

* Shared database, **every tenant-owned row carries `store_id`**
  (`categories`, `products`, `reviews`, `orders`, `order_items`, `carts`,
  `promo_codes`, `store_users`, `sessions`).
* **Composite foreign keys** `(store_id, x_id) → (store_id, id)` make it
  impossible for a product, review or order to reference another store's data —
  enforced by PostgreSQL, not only by application code.
* Uniqueness is per store: product/category slugs, order numbers, promo codes
  and cart sessions.
* Every query goes through `src/lib/catalog.ts` / `src/lib/orders.ts`, which
  require a `store` / `storeId`. Admin pages and mutations call
  `requireAdmin(storeSlug)`, which verifies that **the session belongs to the
  store in the URL** — not merely that a session exists.
* Hardening for a managed platform: connect with a non-superuser role and add
  PostgreSQL row-level security on `store_id` (see `src/db/bootstrap.ts`).

---

## 3. Features

**Storefront** — home (hero, categories, collections, deals with countdown,
tabs, wholesale explainer, testimonials), product grid with facets / sorting /
pagination, product page (zoom gallery, lightbox, quantity tiers, options,
reviews with helpful votes, JSON-LD), slide-out cart (tier pricing, free
shipping progress, WhatsApp order), 3-step checkout with promo codes, order
tracking, wishlist, WhatsApp floating button + product inquiry, Arabic/English.

**Pricing** — retail price, wholesale price (from N pieces) and bulk price
(from M pieces). The store chooses a pricing mode: retail only, wholesale only,
or both. Tiers are computed in `src/lib/pricing.ts` (`tiersFor`).

**Segments** — every product is `economy`, `mid` or `premium`; collections and
filters are built on them.

**Merchant admin** — overview, products (create/edit/duplicate/delete, images by
URL or multi-file upload, specs, options, stock, CSV import/export with preview),
categories, promo codes, orders with status management, password change,
settings (name, logo, colours, currency, pricing mode, contact, WhatsApp,
Instagram / Facebook / TikTok / Snapchat / X links, announcement bar, hero,
collection images, shipping, custom domain).
Admin UI is available in Arabic and English (language link in the sidebar).

**Platform admin** — password-protected (created on first visit at `/platform`,
or set through `PLATFORM_ADMIN_PASSWORD`): create
stores with an owner account, optionally seed a sample catalogue, activate or
deactivate stores.

---

## 4. Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | yes | PostgreSQL connection string |
| `PLATFORM_ADMIN_PASSWORD` | no | Platform admin password. If unset, `/platform` asks you to create one on first visit; it is stored hashed in the database |
| `PLATFORM_HOSTS` | no | Comma list of platform hosts; everything else is a tenant host |
| `NEXT_PUBLIC_DEFAULT_STORE_SLUG` | no | Slug used by legacy redirects and the demo seed (default `jumla`) |
| `LOCAL_PRODUCTS_STORE` | no | Store slug targeted by the local `/admin` panel (default `dresses`) |
| `DEMO_HINTS` | no | `true` shows demo credentials on the login page and promo codes at checkout |
| `DEMO_OWNER_PASSWORD` | no | Password of the seeded demo owner (`owner@jumla.sa`) |
| `DRESS_OWNER_PASSWORD` | no | Password of the seeded dress-store owner (`owner@dresses.sa`) |

On first request the app creates the schema (`src/db/bootstrap.ts`), applies
in-place migrations for older single-tenant databases, and seeds two demo
stores: the general wholesale store (`jumla`) and a dress boutique (`dresses`).
Both can be edited or removed from their admin panels.

---

## 5. Going to production

* **Payments** — checkout stores the chosen method only. Connect a gateway
  (Moyasar, Tap, Stripe…) in `src/app/api/s/[storeSlug]/orders/route.ts` and
  mark the order paid through a webhook.
* **Images** — `src/lib/upload.ts` writes to `uploads/{storeId}` (served by `src/app/uploads/[folder]/[file]/route.ts`). Swap
  `saveUpload` for S3/R2 when running multiple instances.
* **Email/SMS** — hook order confirmation into your provider in the order route.
* **Rate limiting** — add a limiter in front of `/api/admin/*/auth` and
  `/api/s/*/orders`.
* **Backups** — standard PostgreSQL backups; `stores` is the tenant key.

## 6. Project structure

```
src/
  app/
    (platform)/            platform landing + /platform admin
    admin/[storeSlug]/     merchant admin (login + dashboard group)
    api/                   platform, admin and store-scoped route handlers
    s/[storeSlug]/[locale] storefront pages
  components/              storefront + admin client components
  db/                      schema, bootstrap/migrations, seed data
  lib/                     catalog, orders, pricing, auth, tenant, i18n, theme
  proxy.ts                 host → store resolution, locale redirects
```

---

## Lightweight local admin (`/admin`)

A separate, simple product manager that stores data in **`data/products.json`** —
no database and no external service. It is additive: the existing DB-backed
`/admin/{storeSlug}` and the whole storefront are unchanged.

- `/admin` — product list, search, duplicate, delete
- `/admin/new` — manual product entry
- `/admin/p/{id}` — edit product
- Supports multiple image uploads, choosing the cover image, sizes, colors,
  material, occasion, regular/sale price, stock, featured flag and active flag.
- **Generate with AI** is an explicit button; nothing runs automatically.
  Text suggestions use `OPENAI_API_KEY` or `ANTHROPIC_API_KEY` when present,
  otherwise an offline heuristic. Image enhancement runs locally in the browser.
- Local products appear in the `dresses` storefront via an additive read-only
  merge. Reserved IDs start at `900001`.

Configuration:

| Variable | Default | Purpose |
| --- | --- | --- |
| `LOCAL_PRODUCTS_ENABLED` | `true` | Set to `false` to disable the merge entirely |
| `LOCAL_PRODUCTS_STORE` | `dresses` | Store slug that receives the local catalogue |
| `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` | — | Optional AI text suggestions |

Uploaded images are written to `uploads/900001/` and served by
`/uploads/[folder]/[file]`. Back up `data/products.json` and that folder.

---

## Security & standalone mode (latest changes)

- `DATA_DRIVER=json` (or no `DATABASE_URL`) runs the whole storefront, cart,
  orders, reviews, promos and merchant admin from `data/db.json`. PostgreSQL
  remains the default when `DATABASE_URL` is set.
- `/admin` is password-protected: no default password. On first visit a password
  (min 10 chars) is chosen and stored hashed in `data/admin-auth.json`.
- Owner passwords are random one-time values stored in
  `data/initial-credentials.json` (mode 0600) unless the matching env var is set.
- `/api/admin/local/*` and `/admin/*` require the local admin session. Storefront
  pages no longer expose admin links; SKU and supplier/internal codes are not
  returned to shoppers.
- Currencies include SAR, AED, KWD, QAR, BHD, OMR, EGP, JOD, USD, EUR, **YER**
  and **YER_OLD** (new and old Yemeni rial).
- Default contact: **777627595** (WhatsApp `967777627595`).
- Five admin-only assistants: products, pricing, sales, fashion, engineering.
  They use an LLM only when `OPENAI_API_KEY` is set; otherwise deterministic
  local guidance is returned. No assistant calls happen automatically.

Environment additions:

| Variable | Purpose |
| --- | --- |
| `DATA_DRIVER=json` | Force standalone JSON mode |
| `LOCAL_ADMIN_PASSWORD` | Optional pre-set local admin password (otherwise first-run setup) |
| `DEMO_OWNER_PASSWORD` / `DRESS_OWNER_PASSWORD` | Optional pre-set owner passwords |
| `OPENAI_API_KEY` | Optional LLM answers for assistants (admin only) |

Deployment note: keep `data/` outside the public web root and back it up. The
provided `public/project-export.zip` excludes `data/` and secrets.
