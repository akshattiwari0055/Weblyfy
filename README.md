# WEBLYFY — Restaurant Operating System (Part 01: Foundation)

> **One platform. Every table. Every order.**

Weblyfy is a multi-tenant Restaurant Operating System built for independent restaurants, hotels, hospitality groups, their staff, and customers. Part 01 establishes the production foundation: branding & design tokens, Light/Dark theme system, Supabase PostgreSQL schema with non-recursive Row Level Security (RLS), authentication flows, server-verified role & organisation authorisation, and the authenticated dashboard shell.

---

## 1. Tech Stack

- **Framework**: Next.js 16 (App Router, `src/` directory, `proxy.ts` session guard)
- **Language**: TypeScript (strict mode)
- **Styling & UI**: Tailwind CSS v4, Radix UI primitives (shadcn/ui pattern), Lucide React
- **Backend & Auth**: Supabase PostgreSQL, Supabase Auth, `@supabase/ssr`
- **Validation & Forms**: Zod, React Hook Form (`@hookform/resolvers`)
- **Theme & Feedback**: `next-themes`, Sonner

---

## 2. Multi-Tenant & Role Architecture

Weblyfy supports 8 platform and hospitality roles:

1. `platform_super_admin` (verified independently via `public.platform_admins`)
2. `hotel_owner`
3. `restaurant_owner`
4. `restaurant_manager`
5. `kitchen_staff`
6. `waiter`
7. `cashier`
8. `customer`

Users can belong to multiple authorised organisations via `public.memberships`. Hotels can own multiple `public.restaurant_outlets`.

### Security Decisions

- **Row Level Security (RLS)** is enabled on every exposed table (`profiles`, `organisations`, `memberships`, `restaurant_outlets`, `platform_admins`).
- **Non-recursive RLS**: Policies call `SECURITY DEFINER` helpers (`is_platform_admin()`, `is_org_member(uuid)`, `has_org_role(uuid, organisation_role[])`, `shares_org_with(uuid)`) that evaluate `auth.uid()` directly inside the function body, preventing infinite policy recursion and cross-user probing.
- **No Self-Promotion**: `platform_admins` has no client-side `INSERT`, `UPDATE`, or `DELETE` policies. Platform admins must be provisioned via `service_role` or SQL migrations.
- **Approval Guard**: A `BEFORE UPDATE` trigger prevents non-platform-admins from altering `organisations.status` (`pending` → `approved`).
- **Server-Side Session Verification**: `src/proxy.ts` and `src/lib/auth/session.ts` always verify identity via `supabase.auth.getUser()`, never trusting client-supplied role values or unverified session claims.
- **Atomic Onboarding**: New organisations are created via the `create_organisation_with_owner` RPC, which atomically creates the `pending` organisation and assigns the creator's initial owner membership.

---

## 3. Supabase Setup

### Step 1: Create a Supabase Project
1. Sign in to [Supabase](https://supabase.com) and create a new project.
2. Open **Project Settings → API** and copy your **Project URL** and **anon public** key.

### Step 2: Configure Environment Variables
Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Populate `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=false
```

> Never commit `.env.local` or `SUPABASE_SERVICE_ROLE_KEY` to version control.

### Step 3: Run Database Migrations
Apply the SQL migrations in order using the Supabase CLI or the Supabase SQL Editor:

1. [`supabase/migrations/20261227000001_foundation_schema.sql`](supabase/migrations/20261227000001_foundation_schema.sql)
2. [`supabase/migrations/20261227000002_rls_policies.sql`](supabase/migrations/20261227000002_rls_policies.sql)

With Supabase CLI:

```bash
supabase link --project-ref <your-project-ref>
supabase db push
```

### Step 4: Configure Auth Redirect URLs
In **Supabase Dashboard → Authentication → URL Configuration**:
- **Site URL**: `http://localhost:3000` (or your production domain)
- **Redirect URLs**:
  - `http://localhost:3000/auth/callback`
  - `https://your-production-domain.com/auth/callback`

To enable Google sign-in, configure Google OAuth under **Authentication → Providers → Google** and set `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=true`.

---

## 4. Running Locally & Verification

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Run ESLint
npm run lint

# Run TypeScript strict typecheck
npx tsc --noEmit

# Build for production
npm run build
```
