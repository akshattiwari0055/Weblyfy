import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Circle,
  Lock,
  ShieldCheck,
  Store,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { ROLE_LABELS, ROLE_PERMISSIONS } from "@/constants/roles";
import { requireAuthContext, resolveLandingRoute } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Overview",
  description: "Weblyfy Restaurant OS workspace overview.",
};

export default async function OverviewPage() {
  const ctx = await requireAuthContext();
  const targetRoute = resolveLandingRoute(ctx);

  if (targetRoute !== "/overview") {
    redirect(targetRoute);
  }

  const displayName =
    ctx.profile?.full_name || ctx.email.split("@")[0] || "Operator";
  const roleLabel = ctx.activeRole ? ROLE_LABELS[ctx.activeRole] : "Member";
  const permissionCount = ctx.activeRole
    ? ROLE_PERMISSIONS[ctx.activeRole].length
    : 0;

  const checklist = [
    {
      id: "account",
      label: "Verify Weblyfy account & profile",
      description:
        "Authenticated via Supabase Auth with server-verified session.",
      completed: Boolean(ctx.profile),
    },
    {
      id: "organisation",
      label: "Connect or register an organisation",
      description: ctx.activeOrganisation
        ? `Active workspace: ${ctx.activeOrganisation.name}`
        : "Create a hotel group or independent restaurant.",
      completed: Boolean(ctx.activeOrganisation) || ctx.isPlatformAdmin,
    },
    {
      id: "approval",
      label: "Organisation verification approved",
      description: ctx.isPlatformAdmin
        ? "Platform Super Admin privileges active."
        : "Workspace approved for commercial operations.",
      completed:
        ctx.isPlatformAdmin || ctx.activeOrganisation?.status === "approved",
    },
    {
      id: "outlets",
      label: "Configure restaurant outlets & floor plan",
      description:
        ctx.outlets.length > 0
          ? `${ctx.outlets.length} outlet(s) linked to this organisation.`
          : "Outlet setup and table mapping are rolling out next.",
      completed: ctx.outlets.length > 0,
    },
  ];

  const completedCount = checklist.filter((item) => item.completed).length;
  const progressPct = Math.round((completedCount / checklist.length) * 100);

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <PageHeader
        title={`Welcome back, ${displayName}`}
        description="One platform. Every table. Every order. Your multi-tenant workspace is active and secured."
        badge={
          ctx.isPlatformAdmin ? <Badge variant="default">Super Admin</Badge> : undefined
        }
        actions={
          <>
            {ctx.isPlatformAdmin && (
              <Button asChild variant="secondary" size="sm">
                <Link href="/admin">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Platform Admin
                </Link>
              </Button>
            )}
            <Button asChild variant="outline" size="sm">
              <Link href="/onboarding">
                Add Organisation
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </>
        }
      />

      {/* Status Summary Cards */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card className="transition-colors hover:border-accent/35">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardDescription>Account Status</CardDescription>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>
            <CardTitle className="text-lg">Verified &amp; Active</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 border-t border-border/60 pt-3.5 text-xs text-muted-foreground">
            <div className="flex items-center justify-between">
              <span>Role</span>
              <Badge variant="default">{roleLabel}</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span>Granted Permissions</span>
              <span className="font-mono font-semibold text-foreground tabular-nums">
                {permissionCount}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="transition-colors hover:border-accent/35">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardDescription>Organisation Setup</CardDescription>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/10 text-accent">
                <Building2 className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>
            <CardTitle className="truncate text-lg">
              {ctx.activeOrganisation?.name ?? "Platform Scope"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 border-t border-border/60 pt-3.5 text-xs text-muted-foreground">
            <div className="flex items-center justify-between">
              <span>Status</span>
              <Badge
                variant={
                  ctx.activeOrganisation?.status === "approved" ||
                  ctx.isPlatformAdmin
                    ? "success"
                    : "warning"
                }
              >
                {ctx.activeOrganisation?.status ?? "Platform Admin"}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span>Memberships</span>
              <span className="font-mono font-semibold text-foreground tabular-nums">
                {ctx.memberships.length}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="transition-colors hover:border-accent/35">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardDescription>Linked Outlets</CardDescription>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/10 text-accent">
                <Store className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>
            <CardTitle className="text-lg tabular-nums">
              {ctx.outlets.length}{" "}
              {ctx.outlets.length === 1 ? "Outlet" : "Outlets"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 border-t border-border/60 pt-3.5 text-xs text-muted-foreground">
            <div className="flex items-center justify-between">
              <span>Architecture</span>
              <span className="font-medium text-foreground">
                {ctx.activeOrganisation?.organisation_type === "hotel"
                  ? "Multi-Outlet Hotel"
                  : "Restaurant"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>Row Level Security</span>
              <Badge variant="success">Enforced</Badge>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Main Grid: Getting Started Checklist & Quick Access */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="space-y-3">
            <div className="flex items-start justify-between gap-4">
              <div>
                <CardTitle>Getting started checklist</CardTitle>
                <CardDescription>
                  Setup milestones for your hospitality workspace.
                </CardDescription>
              </div>
              <span className="shrink-0 rounded-full border border-border bg-muted px-2.5 py-0.5 font-mono text-xs font-medium text-foreground tabular-nums">
                {completedCount}/{checklist.length}
              </span>
            </div>
            <div
              className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-valuenow={progressPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Workspace setup progress"
            >
              <div
                className="h-full rounded-full bg-accent transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {checklist.map((item) => (
              <div
                key={item.id}
                className="flex items-start gap-3 rounded-lg border border-border bg-background/60 p-3.5"
              >
                {item.completed ? (
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500"
                    aria-hidden="true"
                  />
                ) : (
                  <Circle
                    className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground/50"
                    aria-hidden="true"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-foreground">
                    {item.label}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Quick access modules</CardTitle>
            <CardDescription>
              Operational modules unlock progressively as they roll out.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background/60 p-3.5 transition-colors hover:border-accent/35">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-accent/10 text-accent">
                  <Building2 className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">
                    Organisation Onboarding
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    Register a new hotel or restaurant
                  </p>
                </div>
              </div>
              <Button asChild variant="ghost" size="sm" className="shrink-0">
                <Link href="/onboarding">Open</Link>
              </Button>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 p-3.5">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                  <Store className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">
                    Outlet &amp; Table Management
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    Coming soon
                  </p>
                </div>
              </div>
              <Lock
                className="h-4 w-4 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
            </div>

            <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 p-3.5">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                  <Users className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">
                    Staff Invitations &amp; Shifts
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    Coming soon
                  </p>
                </div>
              </div>
              <Lock
                className="h-4 w-4 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Outlets Empty State */}
      {ctx.outlets.length === 0 && (
        <EmptyState
          icon={Store}
          title="No restaurant outlets configured yet"
          description="Your organisation workspace is ready. Outlet creation, floor plans, and POS/KDS terminals will be enabled soon."
        />
      )}
    </div>
  );
}
