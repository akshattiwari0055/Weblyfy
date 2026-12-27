import { Clock } from "lucide-react";
import { getAdminSaaSBillingData } from "@/services/subscription-service";
import { AdminExtendTrialButton } from "@/components/subscriptions/admin-extend-trial-button";

export const dynamic = "force-dynamic";

export default async function AdminTrialsPage() {
  const data = await getAdminSaaSBillingData();
  const trials = data.subscriptions.filter(
    (s) => s.subscription_status === "trialing"
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">
          Trial Management
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Monitor active restaurant free trials and grant audited trial extensions.
        </p>
      </div>

      <div className="rounded-xl border border-[#E5E7EB] bg-white">
        {trials.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center">
            <Clock className="h-10 w-10 text-[#94A3B8]" />
            <p className="mt-3 text-sm font-medium text-[#111827]">No active trials</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5E7EB] bg-[#F8FAFC] text-xs uppercase text-[#64748B]">
                <tr>
                  <th className="px-5 py-3">Organisation</th>
                  <th className="px-5 py-3">Trial Plan</th>
                  <th className="px-5 py-3">Trial Ends</th>
                  <th className="px-5 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {trials.map((t) => (
                  <tr key={t.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-5 py-3 font-medium text-[#111827]">
                      {t.organisation_name}
                    </td>
                    <td className="px-5 py-3 text-[#111827]">{t.plan_name}</td>
                    <td className="px-5 py-3 text-[#64748B]">
                      {t.trial_end
                        ? new Date(t.trial_end).toLocaleDateString("en-IN")
                        : "—"}
                    </td>
                    <td className="px-5 py-3">
                      <AdminExtendTrialButton subscriptionId={t.id} days={7} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
