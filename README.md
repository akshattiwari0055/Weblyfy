# Weblyfy

**One platform. Every table. Every order.**

Weblyfy is a unified, multi-tenant **Business Storefront & Restaurant Operating System** built with Next.js (App Router), TypeScript, Tailwind CSS, Radix/shadcn-style UI components, and Supabase PostgreSQL.

It ships **two tailored experiences** in a single codebase, database, and deployment:

- **Weblyfy Lite** — A fast, lightweight storefront, QR menu, ordering, booking, and owner operations suite for cafés, bakeries, home kitchens, food stalls, groceries, salons, repair shops, clothing stores, and local services.
- **Weblyfy Pro** — A full-featured Restaurant Operating System for restaurants, hotels, and multi-outlet hospitality chains covering floor management, Kitchen Display System (KDS), POS & GST billing, staff ops, CRM/loyalty, inventory, analytics, AI insights, and SaaS billing.

![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?style=flat-square&logo=supabase&logoColor=white)

---

## Features Overview

### Weblyfy Lite
- **Guided Onboarding & Public Storefront** (`/register/business`, `/b/[businessSlug]`) — Custom slug routing with slug redirect history, business hours, display themes (`modern`, `minimal`, `warm`), accent palettes, and live open/closed status.
- **QR Storefront Posters** (`/dashboard/business-page/qr`) — Branded, minimal, and marketing QR templates for counters, tables, and flyers.
- **Ordering, Bookings & Enquiries** — Product catalogue with variants and modifiers, live `+/-` quantity steppers, **Eat at Shop vs. Takeaway (Packing)** selection with configurable owner packing charges, appointment/slot bookings, and customer enquiry mode.
- **Sub-Second Live Sync & Alerts** — Supabase Realtime Broadcast + fast refresh for order tracking (`/b/[businessSlug]/order/[orderToken]`), owner inbox updates, and a multi-pulse order alert ring with mobile audio unlock.
- **Owner Ops & Lite AI Insights** (`/dashboard/lite/**`) — Orders and bookings management, customer directory, order history, notifications, **AI Insights** (daily/monthly sales, top dishes, disliked items), interactive product guide, and one-click upgrade path to **Weblyfy Pro** (`/dashboard/upgrade`).

### Weblyfy Pro (Restaurant OS)
- **Foundation & Onboarding** — Multi-tenant authentication (email/password + optional Google OAuth), Row-Level Security (RLS) across tenants, restaurant verification workflow, and multi-outlet organisation management.
- **Menu Management** — Menus, categories, items, variants, modifier groups/options, and outlet-level pricing & availability overrides.
- **Floor & Table QR Ordering** — Dining sections, tables, secure table QR tokens, customer QR menu (`/menu/[token]`), cart, checkout, live order tracking (`/order/[orderToken]`), and quick feedback.
- **Kitchen Display System (KDS)** — Live kitchen board (`/kitchen`), station routing, item status progression, audio chimes, and order history.
- **Waiter & Staff Portal** — Mobile-friendly floor view, service requests, table notes, staff orders, shifts, attendance, leave requests, and invite acceptance (`/staff/**`).
- **Staff Management** — Roles & custom permissions, outlet assignments, shift scheduling, attendance tracking, leave approvals, and activity logs.
- **POS & GST Billing** — POS terminal (`/pos`), held carts, split/multi-method payments, GST invoices, shareable digital bills (`/bill/[secureToken]`), discounts, refunds, and cash register sessions.
- **Customer CRM, Loyalty & Marketing** — Customer profiles & segments, loyalty programs/tiers/points/rewards, feedback workflows (`/feedback/[secureToken]`), coupons, campaigns, automations, and Meta WhatsApp Cloud API configuration.
- **Inventory Management** — Categories, items, metric unit conversion, suppliers, purchase orders (POs), goods received notes (GRNs), recipes/BOM costing, wastage logs, stock counts, and inter-outlet transfers.
- **Analytics & AI Insights** — Sales, orders, kitchen, menu, staff, customer, inventory, and outlet dashboards plus AI commentary (OpenAI/Gemini with a built-in statistical rules fallback).
- **SaaS Subscriptions & Platform Super Admin** — Plans, free trials, subscription coupons, SaaS invoices, Razorpay payment/webhook reconciliation, and a full super admin console (`/admin/**`).

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Framework** | Next.js 16 (App Router, Turbopack), React 19, TypeScript 5 |
| **Styling & UI** | Tailwind CSS v4, Radix UI primitives, `lucide-react`, `sonner`, `next-themes` |
| **Forms & Validation** | React Hook Form, `@hookform/resolvers`, Zod v4 |
| **Database & Backend** | Supabase (PostgreSQL, Auth, Storage, Realtime), `@supabase/ssr` |
| **Payments** | Razorpay (POS/storefront orders & SaaS subscriptions with HMAC webhook verification) |
| **Email & Messaging** | Nodemailer (Gmail SMTP) or Resend; optional Meta WhatsApp Cloud API |
| **AI Commentary** | Optional Gemini or OpenAI API (rules-based statistical fallback included) |
| **QR & Utilities** | `qrcode`, `clsx`, `tailwind-merge`, `class-variance-authority` |
| **Testing & Lint** | Node built-in test runner (`node:test`), ESLint 10 (`eslint-config-next`) |

---

## Route Map

| Area | Routes | Purpose |
| --- | --- | --- |
| **Marketing & Auth** | `/`, `/pricing`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/auth/callback` | Public site, pricing, authentication, and OAuth callback |
| **Onboarding** | `/register/business`, `/register/restaurant`, `/onboarding/restaurant`, `/overview`, `/pending-approval` | Lite & Pro onboarding and verification flows |
| **Lite Storefront (Public)** | `/b/[businessSlug]`, `/b/[businessSlug]/product/[productSlug]`, `/b/[businessSlug]/cart`, `/b/[businessSlug]/checkout`, `/b/[businessSlug]/order/[orderToken]`, `/b/[businessSlug]/book/**` | Public business page, ordering, packing choice, tracking & bookings |
| **Pro Customer (Public)** | `/menu/[token]`, `/menu/[token]/checkout`, `/order/[orderToken]`, `/bill/[secureToken]`, `/feedback/[secureToken]`, `/customer/**` | Table QR ordering, digital bills, feedback, and customer loyalty portal |
| **Weblyfy Lite Dashboard** | `/dashboard/lite/**`, `/dashboard/business-page/**`, `/dashboard/upgrade` | Lite owner home, orders, bookings, catalogue, AI insights, QR builder & Pro upgrade |
| **Weblyfy Pro Dashboard** | `/dashboard/**` | Menu, floor, tables, staff, billing, CRM, loyalty, marketing, inventory, analytics, AI insights, subscriptions & settings |
| **Live Ops Portals** | `/pos/**`, `/kitchen/**`, `/staff/**` | Cashier POS terminal, Kitchen Display System, and waiter/staff mobile workspace |
| **Platform Super Admin** | `/admin/**` | Applications, organisations, outlets, users, plans, trials, coupons, invoices, revenue & platform settings |
| **API & Webhooks** | `/api/public/lite-order/[orderToken]`, `/api/public/lite-booking/[bookingToken]`, `/api/public/order/[orderToken]`, `/api/webhooks/razorpay`, `/api/webhooks/razorpay-subscription` | Public status polling APIs and Razorpay webhook endpoints |

---

## Project Structure

```text
.
├── docs/
│   └── PRODUCTION_READINESS.md   # Deployment, env vars, RLS, storage & rollback guide
├── public/                       # Static assets
├── src/
│   ├── app/                      # Next.js App Router pages, layouts, error boundaries & API routes
│   ├── components/               # Modular UI & feature components (lite, kitchen, pos, admin, guide, ui, ...)
│   ├── constants/                # Domain constants, roles, Lite config, slug rules, guide registry
│   ├── lib/                      # Auth helpers, Supabase clients/proxy, Zod schemas & utilities
│   ├── services/                 # Server actions & domain services (data access, Razorpay, AI, analytics)
│   ├── types/                    # Database & shared TypeScript types
│   └── proxy.ts                  # Request proxy / session handling
├── supabase/
│   └── migrations/               # 30 sequential SQL migrations (000001 through 000030)
├── tests/
│   └── unit/core.test.ts         # Core unit tests (inventory math, analytics, rate limits, Lite, guides)
├── .env.example                  # Environment variable template
└── next.config.ts                # Security headers & Turbopack Tailwind CSS config
```

---

## Getting Started

### Prerequisites
- **Node.js** 22.6+ (recommended for `node --experimental-strip-types` used by `npm test`)
- **npm** 10+
- A **Supabase** project (PostgreSQL, Auth, Storage, and Realtime)

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy [`.env.example`](.env.example) to `.env.local` and fill in your credentials (never commit `.env.local`):

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase anon / publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Server-only key for privileged operations & webhook reconciliation |
| `NEXT_PUBLIC_SITE_URL` | Yes | Canonical URL (e.g. `http://localhost:3000`) for auth redirects & QR links |
| `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED` | Optional | Set `"true"` once Google OAuth is enabled in Supabase Auth |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | Optional | Razorpay payment order creation & signature verification |
| `RAZORPAY_WEBHOOK_SECRET` | Optional | HMAC verification for Razorpay webhook events |
| `GMAIL_USER` / `GMAIL_APP_PASSWORD` | Optional | Transactional email via Gmail SMTP |
| `RESEND_API_KEY` / `RESEND_FROM_EMAIL` | Optional | Transactional email via Resend |
| `OPENAI_API_KEY` / `GEMINI_API_KEY` | Optional | AI Insights commentary (rules-based fallback runs if omitted) |
| `WHATSAPP_ACCESS_TOKEN` | Optional | Meta WhatsApp Cloud API delivery for marketing automations |

### 3. Apply database migrations

Run all **30** SQL migration files in `supabase/migrations/` in exact numerical order (`20261227000001_foundation_schema.sql` through `20261227000030_packing_charges.sql`) via **Supabase Dashboard -> SQL Editor** or `supabase db push`.

The migrations create the multi-tenant schema, RLS policies, atomic RPCs, performance indexes, and three Storage buckets: `application-documents`, `brand-assets`, and `menu-assets`.

Enable **Supabase Realtime** replication for `public.orders` and `public.lite_bookings` under **Database -> Replication**.

### 4. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Scripts & Verification

```bash
npm run dev          # Start Next.js dev server (Turbopack)
npm run lint         # Run ESLint
npx tsc --noEmit     # Type-check with TypeScript
npm test             # Run unit tests (tests/unit/core.test.ts)
npm run build        # Create production build
npm start            # Start production server
```

---

## Production Deployment

Weblyfy deploys as a single **Next.js app on Vercel** backed by **Supabase**.

1. Apply all 30 migrations and verify RLS is enabled on all exposed `public.*` tables.
2. Add your production domain to **Supabase Auth -> URL Configuration -> Redirect URLs** (`https://your-domain.com/**`).
3. Configure environment variables in Vercel Project Settings.
4. Register Razorpay webhook endpoints (`/api/webhooks/razorpay` and `/api/webhooks/razorpay-subscription`) if online payments are enabled.
5. Run `npm run lint`, `npx tsc --noEmit`, `npm test`, and `npm run build` before pushing to `main`.

For the full deployment checklist, storage buckets, webhook events, backups, and rollback steps, see [`docs/PRODUCTION_READINESS.md`](docs/PRODUCTION_READINESS.md).
