import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Building2 } from "lucide-react";
import { OnboardingForm } from "@/components/forms/onboarding-form";
import { OnboardingExperienceChooser } from "@/components/guide/onboarding-experience-chooser";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireAuthContext } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Choose Your Weblyfy Experience",
  description: "Choose Weblyfy Lite or Weblyfy Pro to set up your business.",
};

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  const [ctx, { mode }] = await Promise.all([
    requireAuthContext(),
    searchParams,
  ]);

  if (mode !== "pro") {
    return <OnboardingExperienceChooser email={ctx.email} />;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 py-4">
      <Link
        href="/onboarding"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Lite / Pro selection
      </Link>

      <div className="space-y-1.5">
        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-muted-foreground">
          <Building2 className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
          <span>Multi-Tenant Workspace Setup</span>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Register your hospitality organisation
        </h1>
        <p className="text-sm text-muted-foreground">
          Signed in as{" "}
          <span className="font-medium text-foreground">{ctx.email}</span>.
          Create a hotel group or independent restaurant workspace to begin.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Organisation details</CardTitle>
          <CardDescription>
            New organisations start in a pending verification state until
            approved by a platform administrator.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <OnboardingForm />
        </CardContent>
      </Card>
    </div>
  );
}
