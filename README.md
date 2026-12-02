# Yessare storefront

Next.js storefront and admin panel for Yessare Tools, backed by `tools-ecom-back`.

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript
- Tailwind CSS 4
- Django REST API with JWT auth
- Google Identity Services for customer sign-in

## Routes

| Area | Routes |
|---|---|
| Storefront | `/`, `/shop`, `/product`, `/product/[slug]`, `/search`, `/brands/[brand_id]/product`, `/section/[id]`, `/cart`, `/checkout`, `/order/confirmation/[number]` |
| Customer | `/account/login`, `/account`, `/account/addresses`, `/account/orders`, `/account/wishlist` |
| Admin | `/login`, `/admin/dashboard`, `/admin/orders`, `/admin/returns`, `/admin/products`, `/admin/brands`, `/admin/offer_section`, `/admin/bulk-upload` |
| Compliance | `/privacy-policy`, `/data-deletion` |

## Setup

```bash
cp .env.example .env.local
npm ci
npm run dev
```

Required environment:

```
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
NEXT_PUBLIC_GOOGLE_CLIENT_ID=xxxx.apps.googleusercontent.com
```

The Google client must list the storefront origin under authorized JavaScript origins. The same client id is used by the API to verify the ID token.

## Scripts

```bash
npm run dev        # development server
npm run build      # production build
npm run start      # run the standalone build
npm run typecheck  # tsc --noEmit
npm run lint       # eslint (pre-existing baseline; enabled in CI later)
```

## Docs

- [PHASE0.md](./PHASE0.md) — customer auth, addresses, catalog/order foundation
- [PHASE1.md](./PHASE1.md) — cart, COD checkout, order history and admin fulfillment
- [PHASE3.md](./PHASE3.md) — delivery zones, serviceability and shipment tracking
- [PHASE4.md](./PHASE4.md) — coupons, wishlist, reviews and returns
- [ROADMAP.md](./ROADMAP.md) — multi-phase plan through v1
- [DEPLOY.md](./DEPLOY.md) — Docker deployment

## Current boundaries

COD checkout, customer order history, admin fulfillment, delivery zones,
pincode serviceability, manual shipment tracking, coupons, wishlist, verified
reviews and returns/refunds are live. Razorpay (Phase 2), carrier API
integration and the final security/SEO hardening (Phase 5) are next.
