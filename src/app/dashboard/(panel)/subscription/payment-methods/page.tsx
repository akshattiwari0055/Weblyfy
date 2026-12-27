import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, CreditCard, ShieldCheck } from "lucide-react";
import { requireAuthContext } from "@/lib/auth/session";
import { getOwnerSubscriptionData } from "@/services/subscription-service";

export const dynamic = "force-dynamic";

export default async function OwnerSubscriptionPaymentMethodsPage() {
  const ctx = await requireAuthContext();
  if (!ctx.activeOrganisation?.id) {
    redirect("/onboarding/restaurant");
  }

  const data = await getOwnerSubscriptionData(ctx.activeOrganisation.id);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link
          href="/dashboard/subscription"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] hover:text-[#111827]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Subscription
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#111827]">
          Payment Methods
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Manage your Razorpay billing authorization and payment methods for Weblyfy.
        </p>
      </div>

      <div className="rounded-xl border border-[#E5E7EB] bg-white p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="rounded-lg bg-[#FFF1F2] p-2.5 text-[#E62E4D]">
              <CreditCard className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#111827]">
                Razorpay Subscription Mandate
              </h2>
              <p className="mt-1 text-sm text-[#64748B]">
                {data.activeSub?.provider === "razorpay"
                  ? "Razorpay recurring billing is linked to your active subscription."
                  : "No recurring card or UPI AutoPay mandate linked yet. Complete a paid checkout to authorize recurring billing."}
              </p>
            </div>
          </div>
          <Link
            href="/dashboard/subscription/plans"
            className="rounded-lg border border-[#E5E7EB] px-3 py-2 text-xs font-semibold text-[#111827] hover:bg-[#F8FAFC]"
          >
            {data.activeSub ? "Change Plan" : "Choose Plan"}
          </Link>
        </div>

        <div className="mt-6 flex items-center gap-2 rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] p-3 text-xs text-[#64748B]">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#10B981]" />
          <span>
            Weblyfy never stores raw card numbers or UPI PINs. All payment tokens are encrypted and
            managed via Razorpay.
          </span>
        </div>
      </div>
    </div>
  );
}
