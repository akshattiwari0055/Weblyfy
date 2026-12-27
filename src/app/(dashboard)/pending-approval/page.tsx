import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertCircle, Clock, ShieldAlert } from "lucide-react";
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
        <CardContent className="space-y-5">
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
            <Button asChild variant="outline">
              <Link href="/onboarding">Register another organisation</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
