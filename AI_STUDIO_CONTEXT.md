# AI Studio / Consultation Context — Smart Dress Boutique

> Upload this file (or paste it) into Google AI Studio / ChatGPT / Claude when asking for architectural advice.
> It describes the **actual** running project, not a hypothetical one.

## 1. What this project is

A reusable, product-driven, multi-tenant, bilingual (Arabic RTL / English LTR) international e-commerce template built with Next.js App Router, PostgreSQL and Drizzle ORM. It currently serves three stores:

- `jumla` — general wholesale store (39 seeded products, retail + wholesale + bulk tiers)
- `dresses` — dress boutique (16 seeded products, sizes/colors/material/occasion)
- `elegance` — second demo store with its own branding and currency

Each store has its own slug, identity, colours, currency, logo, contact details,
WhatsApp number, social links (Instagram / Facebook / TikTok / Snapchat / X),
catalogue and admin session. Products drive the content; the design is niche-agnostic. Price-band
collections (`under-99`, `under-199`, `under-499`, `premium-499`) reuse the same
sections for fashion, electronics, grocery, home or perfumes. Data isolation is enforced by `store_id` on every tenant row plus composite foreign keys `(store_id, id)`.

## 2. Current technical stack

- Next.js 16.4.6 (App Router, Turbopack), React 19, TypeScript 5.9
- Tailwind CSS 4 (theme tokens in `src/app/globals.css`)
- PostgreSQL + Drizzle ORM 0.45 (`src/db/schema.ts`, `src/db/bootstrap.ts`)
- lucide-react icons
- Fonts via `next/font/google`: IBM Plex Sans Arabic, Noto Kufi Arabic, Inter, Fraunces
- No external AI SDK. AI calls use plain `fetch` to OpenAI/Anthropic when a key exists.

## 3. Route map

```
/                                  platform landing (lists stores)
/platform                          platform admin (creates/toggles stores)
/s/{store}/{ar|en}                 storefront home
/s/{store}/{ar|en}/products        filtered/sorted/paginated listing
/s/{store}/{ar|en}/products/{slug} product detail + gallery + reviews
/s/{store}/{ar|en}/collections/{slug}
/s/{store}/{ar|en}/checkout        3-step checkout
/s/{store}/{ar|en}/orders          order lookup
/s/{store}/{ar|en}/orders/{number} order tracking + WhatsApp
/s/{store}/{ar|en}/wishlist
/api/s/{store}/*                   store-scoped products/cart/orders/reviews/promo
/admin/{store}                     DB-backed merchant admin (all CRUD)
/admin                             lightweight JSON admin (MVP product entry)
/admin/new , /admin/p/{id}
/api/admin/{store}/*               DB-backed admin mutations
/api/admin/local/*                 JSON catalogue, uploads, optional AI
/uploads/{folder}/{file}           locally uploaded images
```

The storefront design is **approved and frozen**: it is intentionally generic (fashion, wholesale, electronics, perfumes, home, accessories, general retail). Do not propose visual redesigns or niche-specific elements.

## 4. Key files

| File | Purpose |
| --- | --- |
| `src/lib/catalog.ts` | all storefront reads; DB + additive local JSON merge |
| `src/lib/pricing.ts` | retail / wholesale / bulk tier calculation, cart math |
| `src/lib/i18n.ts` | Arabic + English dictionaries (`t()`) and segment keys |
| `src/lib/auth.ts` | merchant sessions, platform admin, locale cookies |
| `src/lib/local-products.ts` | JSON catalogue (`data/products.json`), reserved IDs 900001+ |
| `src/lib/local-ai.ts` | optional AI suggestions + offline fallback |
| `src/db/bootstrap.ts` | idempotent schema creation + in-place migration from single-tenant DB |
| `src/db/seed.ts`, `seed-data*.ts` | demo stores, products, reviews |
| `src/components/*` | storefront UI (do not redesign) |
| `src/app/s/[storeSlug]/[locale]/*` | frozen storefront pages |

## 5. Data model (tenant tables)

`stores`, `store_users`, `sessions`, `platform_settings`, `platform_sessions`,
`categories`, `products`, `reviews`, `orders`, `order_items`, `carts`, `promo_codes`.

Product fields include: names/descriptions in AR+EN, price, compareAtPrice,
wholesalePrice/MinQty, bulkPrice/MinQty, moq, stock, images[], options[]
(name → values), specs[] (label/value), rating, reviewCount, soldCount,
isFeatured/isDeal/isActive, segment (economy|mid|premium), badge.

The lightweight `/admin` uses a **separate local JSON catalogue** for the
`dresses` store; those products use IDs starting at 900001 and are merged
read-only into the storefront. Disable with `LOCAL_PRODUCTS_ENABLED=false`.

## 6. What works today

- Full storefront with filters, sorting, pagination, search suggestions, gallery/lightbox, reviews, JSON-LD
- Cart with tier pricing and free-shipping progress; server-side persistence per store
- 3-step checkout with store-specific promo codes, stock validation, order creation and stock decrement
- Order status management in admin + WhatsApp links for merchant/customer
- Merchant and platform authentication, password change, first-run platform setup
- CSV import/export with preview, multi-image upload, image serving route
- Fresh-database bootstrap and in-place migration verified; `typegen`, `tsc`, `build`, ESLint all pass

## 7. Known gaps (for honest consultation)

- Payments are recorded but not connected to a real gateway.
- Image uploads are on local disk (not S3/R2); not multi-instance safe.
- `/admin` (JSON panel) has no authentication yet.
- Storefront identity is generic, but demo seed content includes a dress boutique; that is data, not design.
- No customer accounts.
- No rate limiting on auth endpoints.
- No row-level security; isolation is by application queries + composite FKs.
- No AI size recommender / natural-language search / occasion taxonomy yet.

## 8. Product vision to discuss

Smart Dress Boutique: natural-language search ("black evening dress, size M, under 500 SAR"), an optional AI shopping assistant, size/colour/budget recommendations, availability per size, unified search across stores, merchant-managed sizes and occasions.

**Constraint:** the existing storefront design is approved. Any proposal must be additive and preserve current routes and behaviour.

## 9. Suggested consultation prompt

```
You are reviewing a production e-commerce template. Read the context above and advise me as a principal architect.

1. What should I build FIRST for the Smart Dress Boutique vision, given that the storefront UI is frozen?
2. Propose the minimum schema additions for size-level stock, occasions and a unified cross-store search.
3. How should natural-language search and the AI assistant work without risking wrong prices or invented products?
4. Which parts should stay deterministic/rule-based instead of using an LLM, and why?
5. Give a phased plan with effort estimates and the top 5 risks.
6. What would you explicitly NOT build yet?

Be specific and critical. Do not suggest redesigning the approved UI.
```
