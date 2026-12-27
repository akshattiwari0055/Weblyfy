# Weblyfy Restaurant OS

**One platform. Every table. Every order.**

Weblyfy is a multi-tenant Restaurant Operating System built with Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, and Supabase PostgreSQL.

## Modules Implemented (Parts 01–15)
- **Part 01–04:** Multi-tenant Auth, RLS, Platform Super Admin, Restaurant Onboarding & Verification, Organisation & Outlet Management
- **Part 06:** Menu Management, Variants, Modifiers, Outlet Pricing Overrides
- **Part 07–08:** Floor Management, Secure Table QR Tokens, Customer QR Menu, Cart & Checkout
- **Part 09–10:** Live Kitchen Display System (KDS) & Waiter Live Floor Operations
- **Part 11:** Staff Management, Roles, Shifts, Attendance & Leaves
- **Part 12:** POS Terminal, GST Invoices, Payments & Cash Register
- **Part 13:** Customer CRM, Loyalty Points & Rewards, Feedback & Marketing Coupons
- **Part 14:** SaaS Subscriptions, Plans, Free Trials, SaaS Invoices & Admin Revenue Dashboard
- **Part 15:** Inventory Management (Items, Suppliers, POs, GRNs, Recipes/BOM, Wastage, Transfers), Advanced Analytics, AI Insights Engine, Central Notifications & Security Hardening

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and fill in your Supabase URL, anon key, service role key, and optional Razorpay/AI/Resend keys.

3. **Apply Supabase migrations in order:**
   Run each file in `supabase/migrations/` (`20261227000001` through `20261227000016`) inside **Supabase Dashboard -> SQL Editor**.

4. **Run checks & dev server:**
   ```bash
   npm run lint
   npm test
   npm run build
   npm run dev
   ```

## Production Deployment (Vercel + Supabase)
1. Apply all 16 migrations to your production Supabase project and verify RLS is enabled on all tables.
2. Add your production domain to **Supabase Auth -> URL Configuration -> Redirect URLs** (`https://your-domain.com/**`).
3. Configure all environment variables in Vercel Project Settings.
4. Deploy from `main` branch (`npm run build` runs automatically on Vercel).
