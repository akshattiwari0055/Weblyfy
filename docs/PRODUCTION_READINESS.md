# Weblyfy Production Readiness Guide

## 1. Architecture Summary
Weblyfy Lite and Weblyfy Pro run inside **one unified Next.js App Router application**, **one Supabase PostgreSQL + Auth + Storage + Realtime project**, and **one deployment** (`main` -> Vercel).

---

## 2. Required Environment Variables
Set these in Vercel / `.env.local` (never commit secrets):

| Variable | Scope | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public + Server | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public + Server | Supabase publishable/anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only | Webhook reconciliation (`razorpay_webhook_events` & order/subscription updates) |
| `NEXT_PUBLIC_SITE_URL` | Public + Server | Canonical site URL (e.g. `https://weblyfy.vercel.app`) for auth redirects & QR links |
| `RAZORPAY_KEY_ID` | Server-only (key ID returned safely to checkout) | Razorpay order creation |
| `RAZORPAY_KEY_SECRET` | Server-only | Razorpay API & HMAC payment signature verification |
| `RAZORPAY_WEBHOOK_SECRET` | Server-only | Razorpay webhook `x-razorpay-signature` verification |
| `GMAIL_USER` / `GMAIL_APP_PASSWORD` | Server-only | Optional transactional email via Gmail SMTP |
| `RESEND_API_KEY` / `RESEND_FROM_EMAIL` | Server-only | Optional transactional email via Resend |
| `GEMINI_API_KEY` | Server-only | Optional AI Insights commentary in Pro |

---

## 3. Supabase Migration Order
Run migrations in **exact numerical order** in **Supabase Dashboard -> SQL Editor** (or `supabase db push`):
1. `000001_foundation_schema.sql` through `000020_quick_order_feedback.sql` (Pro Restaurant OS)
2. `000021_weblyfy_lite_foundation.sql` (Lite `business_mode`, `business_type`, `interaction_mode`, `create_lite_business_onboarding`)
3. `000022_weblyfy_lite_storefront_qr.sql` (`business_page_settings`, `business_slug_history`, `business_qr_tokens`, `get_public_business_page`)
4. `000023_weblyfy_lite_ordering_booking.sql` (Storefront ordering, variants/modifiers, `lite_bookings`, `booking_availability_rules`, `razorpay_webhook_events`)
5. `000024_weblyfy_lite_owner_ops.sql` (`internal_notes`, `arrived` booking status, `reschedule_lite_booking`)
6. `000025_weblyfy_lite_settings_upgrade_hardening.sql` (Setup checklist, notification prefs, `upgrade_lite_to_pro`, composite indexes)

---

## 4. Storage Buckets & RLS Verification
- Ensure public/private buckets created by migrations (`menu-images`, `branding-assets`, `onboarding-documents`) exist in **Supabase Storage**.
- Confirm RLS is enabled on every exposed table (`profiles`, `organisations`, `memberships`, `restaurant_outlets`, `orders`, `order_items`, `order_status_history`, `lite_bookings`, `booking_status_history`, `booking_availability_rules`, `booking_slot_exceptions`, `business_page_settings`, `business_slug_history`, `business_qr_tokens`, `razorpay_webhook_events`, `notifications`).
- Enable **Supabase Realtime** replication for `public.orders` and `public.lite_bookings` in **Database -> Replication**.

---

## 5. Razorpay & Webhook Setup
- Configure webhook endpoints in Razorpay Dashboard:
  - Storefront / POS orders: `https://<your-domain>/api/webhooks/razorpay`
  - SaaS subscriptions: `https://<your-domain>/api/webhooks/razorpay-subscription`
- Subscribe to `payment.captured`, `order.paid`, and `payment.failed`.

---

## 6. Deployment, Backups & Rollback
1. **Deploy**: Push to `main` (auto-deploys on Vercel). Verify `npm test`, `npm run lint`, `npx tsc --noEmit`, and `npm run build` pass before pushing.
2. **Backups**: Enable Supabase Daily Automated Backups (or Point-in-Time Recovery on Pro plans) before opening to live tenants.
3. **Rollback**:
   - Application rollback: Redeploy previous commit in Vercel (`git revert` or Vercel Instant Rollback).
   - Database rollback: Restore from pre-migration snapshot; never run destructive `DROP TABLE` on live tenant tables.
