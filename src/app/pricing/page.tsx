import Link from "next/link";
import { ArrowLeft, CheckCircle2, ShieldCheck } from "lucide-react";
import { getAuthContext } from "@/lib/auth/session";
import { getActivePublicPlans, getOwnerSubscriptionData } from "@/services/subscription-service";
import { PricingPlansView } from "@/components/subscriptions/pricing-plans-view";

export const dynamic = "force-dynamic";

export default async function PublicPricingPage() {
  const [plans, authCtx] = await Promise.all([
    getActivePublicPlans(),
    getAuthContext().catch(() => null),
  ]);

  let trialEligible = true;
  let currentPlanId: string | null = null;
  const isAuthenticatedOwner = Boolean(authCtx?.activeOrganisation?.id);

  if (authCtx?.activeOrganisation?.id) {
    const ownerData = await getOwnerSubscriptionData(authCtx.activeOrganisation.id);
    trialEligible = !ownerData.trialUsed && !ownerData.activeSub;
    currentPlanId = ownerData.activeSub?.plan_id ?? null;
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#111827]">
      <header className="border-b border-[#E5E7EB] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="flex items-center gap-2 text-sm font-semibold text-[#111827] hover:text-[#E62E4D]"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E62E4D] font-bold text-white">
                W
              </span>
              <span>WEBLYFY</span>
            </Link>
            <span className="hidden text-xs text-[#64748B] sm:inline">
              Restaurant Operating System
            </span>
          </div>
          <div className="flex items-center gap-3">
            {isAuthenticatedOwner ? (
              <Link
                href="/dashboard/subscription"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#E62E4D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#D12240]"
              >
                Manage Subscription
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="text-sm font-medium text-[#64748B] hover:text-[#111827]"
                >
                  Log in
                </Link>
                <Link
                  href="/register/restaurant"
                  className="rounded-lg bg-[#E62E4D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#D12240]"
                >
                  Register Restaurant
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#FBCFE8] bg-[#FFF1F2] px-3 py-1 text-xs font-semibold text-[#E62E4D]">
            Transparent SaaS Pricing
          </div>
          <h1 className="mt-4 text-4xl font-bold tracking-tight text-[#111827] sm:text-5xl">
            Plans built for Indian restaurants, cafes &amp; hotels
          </h1>
          <p className="mt-4 text-base text-[#64748B]">
            Start with a free trial, scale across multiple outlets, and unlock KDS, POS, Floor
            Management, Loyalty, and Analytics as you grow.
          </p>
        </div>

        <div className="mt-12">
          <PricingPlansView
            plans={plans}
            isAuthenticatedOwner={isAuthenticatedOwner}
            trialEligible={trialEligible}
            currentPlanId={currentPlanId}
          />
        </div>

        <div className="mt-14 grid gap-6 rounded-2xl border border-[#E5E7EB] bg-white p-8 sm:grid-cols-3">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#E62E4D]" />
            <div>
              <p className="text-sm font-semibold text-[#111827]">GST-Compliant SaaS Invoices</p>
              <p className="mt-1 text-xs text-[#64748B]">
                Every subscription payment generates an itemized tax invoice with CGST/SGST/IGST.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#10B981]" />
            <div>
              <p className="text-sm font-semibold text-[#111827]">No Hidden Per-Order Fees</p>
              <p className="mt-1 text-xs text-[#64748B]">
                Zero commission on QR dine-in or takeaway orders processed through Weblyfy.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <ArrowLeft className="mt-0.5 h-5 w-5 shrink-0 text-[#64748B]" />
            <div>
              <p className="text-sm font-semibold text-[#111827]">Cancel or Switch Anytime</p>
              <p className="mt-1 text-xs text-[#64748B]">
                Upgrade immediately or schedule a plan change at the end of your billing cycle.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
