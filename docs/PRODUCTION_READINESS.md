# Weblyfy Production Readiness Guide

## 1. Architecture Summary
Weblyfy Lite and Weblyfy Pro run inside **one unified Next.js 16 (App Router) application**, **one Supabase PostgreSQL + Auth + Storage + Realtime project**, and **one deployment** (`main` -> Vercel).

---

## 2. Environment Variables
Set these in Vercel Project Settings / `.env.local` (never commit secrets):

| Variable | Scope | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public + Server | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public + Server | Supabase publishable / anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only | Webhook reconciliation (`razorpay_webhook_events`, order & subscription updates) |
| `NEXT_PUBLIC_SITE_URL` | Public + Server | Canonical site URL (e.g. `https://your-domain.com`) for auth redirects & QR links |
| `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED` | Public + Server | Optional; set `"true"` once Google OAuth is configured in Supabase Auth |
| `RAZORPAY_KEY_ID` | Server-only (key ID sent safely to checkout) | Razorpay order creation |
| `RAZORPAY_KEY_SECRET` | Server-only | Razorpay API & HMAC payment signature verification |
| `RAZORPAY_WEBHOOK_SECRET` | Server-only | Razorpay webhook `x-razorpay-signature` verification |
| `GMAIL_USER` / `GMAIL_APP_PASSWORD` | Server-only | Optional transactional email via Gmail SMTP |
| `RESEND_API_KEY` / `RESEND_FROM_EMAIL` | Server-only | Optional transactional email via Resend |
| `OPENAI_API_KEY` / `GEMINI_API_KEY` | Server-only | Optional AI Insights commentary (falls back to statistical rules if omitted) |
| `WHATSAPP_ACCESS_TOKEN` | Server-only | Optional Meta WhatsApp Cloud API token for marketing automations |

---

## 3. Supabase Migration Order
Run all **30 migrations** in **exact numerical order** via **Supabase Dashboard -> SQL Editor** (or `supabase db push`):

1. `20261227000001_foundation_schema.sql` through `20261227000020_quick_order_feedback.sql` — Pro Restaurant OS foundation, RLS, admin, onboarding, outlets, menus, floor/QR, customer ordering, KDS, live floor, staff, POS/billing, CRM/loyalty, SaaS subscriptions, inventory/AI/notifications, hotfixes, and quick order feedback.
2. `20261227000021_weblyfy_lite_foundation.sql` — Lite `business_mode`, `business_type`, `interaction_mode`, and `create_lite_business_onboarding`.
3. `20261227000022_weblyfy_lite_storefront_qr.sql` — `business_page_settings`, `business_slug_history`, `business_qr_tokens`, and `get_public_business_page`.
4. `20261227000023_weblyfy_lite_ordering_booking.sql` — Storefront ordering, variants/modifiers, `lite_bookings`, `booking_availability_rules`, and `razorpay_webhook_events`.
5. `20261227000024_weblyfy_lite_owner_ops.sql` — `internal_notes`, `arrived` booking status, and `reschedule_lite_booking`.
6. `20261227000025_weblyfy_lite_settings_upgrade_hardening.sql` — Setup checklist, notification prefs, `upgrade_lite_to_pro`, and composite indexes.
7. `20261227000026_weblyfy_interactive_guide.sql` — `user_onboarding_guides` and `onboarding_analytics_events`.
8. `20261227000027_fix_public_business_page_prep_time.sql` — Hotfix for `prep_time_minutes` in `get_public_business_page`.
9. `20261227000028_fix_lite_order_checkout_and_modifiers.sql` — Fixes `place_lite_storefront_order` modifier lookup and optional customer fields.
10. `20261227000029_performance_indexes.sql` — Composite performance indexes for Lite/Pro storefront, checkout, and dashboard queries.
11. `20261227000030_packing_charges.sql` — Configurable `packing_charge` on `business_page_settings`, `packing_fee` / `wants_packing` on `orders`, and updated `get_public_business_page`.

---

## 4. Storage Buckets, RLS & Realtime
- **Storage buckets** created by migrations:
  - `application-documents` (onboarding verification documents)
  - `brand-assets` (logos & branding assets)
  - `menu-assets` (menu & storefront item images)
- **RLS verification**: Confirm Row-Level Security is enabled on every exposed `public.*` table, including `profiles`, `organisations`, `memberships`, `restaurant_outlets`, `orders`, `order_items`, `order_status_history`, `lite_bookings`, `booking_status_history`, `booking_availability_rules`, `booking_slot_exceptions`, `business_page_settings`, `business_slug_history`, `business_qr_tokens`, `razorpay_webhook_events`, `notifications`, `user_onboarding_guides`, and `onboarding_analytics_events`.
- **Realtime replication**: Enable **Supabase Realtime** replication for `public.orders` and `public.lite_bookings` in **Database -> Replication**. Live storefront/owner sync also uses Supabase Realtime Broadcast channels (`lite-order-broadcast-<orderToken>`, `lite-owner-ops-<orgId>`, `lite-shell-orders-<orgId>`, `kds-outlet-<outletId>`, `floor-outlet-<outletId>`).
- **Security headers**: [`next.config.ts`](../next.config.ts) enforces `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `Strict-Transport-Security`.

---

## 5. Auth, Razorpay & Webhook Setup
- **Supabase Auth**: Add your production domain to **Authentication -> URL Configuration -> Redirect URLs** (`https://<your-domain>/**`).
- **Razorpay webhooks**: Configure these endpoints in the Razorpay Dashboard:
  - Storefront / POS orders: `https://<your-domain>/api/webhooks/razorpay`
  - SaaS subscriptions: `https://<your-domain>/api/webhooks/razorpay-subscription`
- Subscribe to `payment.captured`, `order.paid`, and `payment.failed`.

---

## 6. Deployment, Backups & Rollback
1. **Pre-deploy checks**: Verify all checks pass locally before pushing to `main`:
   ```bash
   npm run lint
   npx tsc --noEmit
   npm test
   npm run build
   ```
2. **Deploy**: Push to `main` (auto-deploys on Vercel).
3. **Backups**: Enable Supabase Daily Automated Backups (or Point-in-Time Recovery on Pro plans) before opening to live tenants.
4. **Rollback**:
   - **Application**: Redeploy the previous commit in Vercel (`git revert` or Vercel Instant Rollback).
   - **Database**: Restore from a pre-migration snapshot; never run destructive `DROP TABLE` statements on live tenant tables.
