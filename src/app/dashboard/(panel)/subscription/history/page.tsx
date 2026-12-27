import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, History } from "lucide-react";
import { requireAuthContext } from "@/lib/auth/session";
import { getOwnerSubscriptionData } from "@/services/subscription-service";

export const dynamic = "force-dynamic";

export default async function OwnerSubscriptionHistoryPage() {
  const ctx = await requireAuthContext();
  if (!ctx.activeOrganisation?.id) {
    redirect("/onboarding/restaurant");
  }

  const data = await getOwnerSubscriptionData(ctx.activeOrganisation.id);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <Link
          href="/dashboard/subscription"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] hover:text-[#111827]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Subscription
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#111827]">
          Subscription History
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          History of trials, active subscriptions, renewals, and cancellations.
        </p>
      </div>

      <div className="rounded-xl border border-[#E5E7EB] bg-white">
        {data.history.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center">
            <History className="h-10 w-10 text-[#94A3B8]" />
            <p className="mt-3 text-sm font-medium text-[#111827]">
              No subscription records yet
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E5E7EB]">
            {data.history.map((sub) => (
              <div key={sub.id} className="flex items-center justify-between px-5 py-4">
                <div>
                  <p className="text-sm font-medium text-[#111827]">
                    {sub.plan_name ?? "Plan"} ({sub.billing_interval})
                  </p>
                  <p className="mt-0.5 text-xs text-[#64748B] capitalize">
                    Status: {sub.subscription_status.replace(/_/g, " ")}
                    {sub.cancellation_reason ? ` — ${sub.cancellation_reason}` : ""}
                  </p>
                </div>
                <span className="text-xs text-[#64748B]">
                  {new Date(sub.created_at).toLocaleString("en-IN")}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
