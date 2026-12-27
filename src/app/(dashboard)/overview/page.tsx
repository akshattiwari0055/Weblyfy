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
import { ROLE_LABELS, ROLE_PERMISSIONS } from "@/constants/roles";
import { requireAuthContext, resolveLandingRoute } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Overview",
  description: "Weblyfy Restaurant OS foundation overview.",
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
      description: "Authenticated via Supabase Auth with server-verified session.",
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
      description:
        ctx.isPlatformAdmin
          ? "Platform Super Admin privileges active."
          : "Workspace approved for commercial operations.",
      completed:
        ctx.isPlatformAdmin ||
        ctx.activeOrganisation?.status === "approved",
    },
    {
      id: "outlets",
      label: "Configure restaurant outlets & floor plan",
      description:
        ctx.outlets.length > 0
          ? `${ctx.outlets.length} outlet(s) linked to this organisation.`
          : "Outlet setup and table mapping arrive in Part 02.",
      completed: ctx.outlets.length > 0,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      {/* Welcome Header */}
      <section className="flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Welcome back, {displayName}
            </h1>
            {ctx.isPlatformAdmin && (
              <Badge variant="default">Super Admin</Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            One platform. Every table. Every order. Your multi-tenant foundation
            is active and secured.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button asChild variant="outline" size="sm">
            <Link href="/onboarding">
              Add Organisation
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </section>

      {/* Status Summary Cards */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardDescription>Account Status</CardDescription>
              <ShieldCheck
                className="h-4 w-4 text-emerald-500"
                aria-hidden="true"
              />
            </div>
            <CardTitle className="text-lg">Verified &amp; Active</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-muted-foreground">
            <div className="flex items-center justify-between">
              <span>Role</span>
              <Badge variant="default">{roleLabel}</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span>Granted Permissions</span>
              <span className="font-mono font-medium text-foreground">
                {permissionCount}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardDescription>Organisation Setup</CardDescription>
              <Building2 className="h-4 w-4 text-accent" aria-hidden="true" />
            </div>
            <CardTitle className="truncate text-lg">
              {ctx.activeOrganisation?.name ?? "Platform Scope"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-muted-foreground">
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
              <span className="font-mono font-medium text-foreground">
                {ctx.memberships.length}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardDescription>Linked Outlets</CardDescription>
              <Store className="h-4 w-4 text-accent" aria-hidden="true" />
            </div>
            <CardTitle className="text-lg">
              {ctx.outlets.length}{" "}
              {ctx.outlets.length === 1 ? "Outlet" : "Outlets"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-muted-foreground">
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
          <CardHeader>
            <CardTitle>Getting started checklist</CardTitle>
            <CardDescription>
              Foundation milestones for your hospitality workspace.
            </CardDescription>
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
              Operational modules unlock progressively across upcoming parts.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between rounded-lg border border-border bg-background/60 p-3.5">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-md bg-accent/10 text-accent">
                  <Building2 className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">
                    Organisation Onboarding
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Register a new hotel or restaurant
                  </p>
                </div>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link href="/onboarding">Open</Link>
              </Button>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 p-3.5 opacity-80">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-md bg-muted text-muted-foreground">
                  <Store className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">
                    Outlet &amp; Table Management
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Scheduled for Part 02
                  </p>
                </div>
              </div>
              <Lock
                className="h-4 w-4 text-muted-foreground"
                aria-hidden="true"
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 p-3.5 opacity-80">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-md bg-muted text-muted-foreground">
                  <Users className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">
                    Staff Invitations &amp; Shifts
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Scheduled for Part 02
                  </p>
                </div>
              </div>
              <Lock
                className="h-4 w-4 text-muted-foreground"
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
          description="Your organisation foundation is ready. Outlet creation, floor plans, and POS/KDS terminals will be enabled in the next module."
        />
      )}
    </div>
  );
}
