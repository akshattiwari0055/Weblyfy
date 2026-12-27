import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ShieldAlert,
} from "lucide-react";
import { RefreshStatusButton } from "@/components/dashboard/refresh-status-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ROLE_LABELS } from "@/constants/roles";
import { requireAuthContext } from "@/lib/auth/session";
import { cn } from "@/lib/utils/cn";

export const metadata: Metadata = {
  title: "Organisation Approval Status",
  description: "Current verification status for your Weblyfy organisation.",
};

export default async function PendingApprovalPage() {
  const ctx = await requireAuthContext();

  if (ctx.isPlatformAdmin) {
    redirect("/overview");
  }

  if (ctx.memberships.length === 0) {
    redirect("/onboarding");
  }

  const org = ctx.activeOrganisation;
  if (!org) {
    redirect("/onboarding");
  }

  if (org.status === "approved") {
    redirect("/overview");
  }

  const isPending = org.status === "pending";
  const isRejected = org.status === "rejected";

  const steps = [
    {
      label: "Organisation registered",
      done: true,
      current: false,
    },
    {
      label: isPending
        ? "Under platform review"
        : isRejected
        ? "Review completed (not approved)"
        : "Account suspended",
      done: false,
      current: isPending,
      error: !isPending,
    },
    {
      label: "Workspace unlocked",
      done: false,
      current: false,
    },
  ];

  return (
    <div className="mx-auto max-w-2xl py-6">
      <Card>
        <CardHeader className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-muted">
              {isPending ? (
                <Clock className="h-5 w-5 text-amber-500" aria-hidden="true" />
              ) : isRejected ? (
                <AlertCircle
                  className="h-5 w-5 text-destructive"
                  aria-hidden="true"
                />
              ) : (
                <ShieldAlert
                  className="h-5 w-5 text-destructive"
                  aria-hidden="true"
                />
              )}
            </div>
            <Badge variant={isPending ? "warning" : "destructive"}>
              {org.status.toUpperCase()}
            </Badge>
          </div>
          <CardTitle className="text-xl">
            {isPending
              ? `${org.name} is awaiting platform approval`
              : isRejected
              ? `${org.name} application was not approved`
              : `${org.name} is currently suspended`}
          </CardTitle>
          <CardDescription className="leading-relaxed">
            {isPending
              ? "Your organisation has been registered and is queued for verification by a Weblyfy platform administrator. Operational modules unlock automatically once approved."
              : "Access to operational modules for this organisation is currently restricted. Contact Weblyfy support or your platform administrator for details."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Status Timeline */}
          <ol className="space-y-3 rounded-xl border border-border bg-background/60 p-4">
            {steps.map((step, idx) => (
              <li key={step.label} className="flex items-center gap-3 text-xs">
                <div
                  className={cn(
                    "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border font-mono text-[11px] font-semibold",
                    step.done &&
                      "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
                    step.current &&
                      "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400",
                    step.error &&
                      "border-destructive/30 bg-destructive/10 text-destructive",
                    !step.done &&
                      !step.current &&
                      !step.error &&
                      "border-border bg-muted text-muted-foreground"
                  )}
                >
                  {step.done ? (
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    idx + 1
                  )}
                </div>
                <span
                  className={cn(
                    "font-medium",
                    step.done || step.current || step.error
                      ? "text-foreground"
                      : "text-muted-foreground"
                  )}
                >
                  {step.label}
                </span>
              </li>
            ))}
          </ol>

          <div className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-muted/40 p-4 text-xs sm:grid-cols-3">
            <div>
              <p className="text-muted-foreground">Organisation</p>
              <p className="mt-1 font-medium text-foreground">{org.name}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Type</p>
              <p className="mt-1 font-medium text-foreground">
                {org.organisation_type === "hotel"
                  ? "Hotel / Hospitality Group"
                  : "Independent Restaurant"}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Your Role</p>
              <p className="mt-1 font-medium text-foreground">
                {ctx.activeRole ? ROLE_LABELS[ctx.activeRole] : "Member"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <RefreshStatusButton />
            <Button asChild variant="outline">
              <Link href="/onboarding">Register another organisation</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
