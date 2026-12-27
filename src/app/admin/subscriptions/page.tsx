import type { Metadata } from "next";
import { AlertCircle, CreditCard } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { DEMO_SUBSCRIPTIONS } from "@/constants/admin-demo";

export const metadata: Metadata = {
  title: "Subscriptions",
};

export default function AdminSubscriptionsPage() {
  const total = DEMO_SUBSCRIPTIONS.length;
  const active = DEMO_SUBSCRIPTIONS.filter((s) => s.status === "Active").length;
  const trial = DEMO_SUBSCRIPTIONS.filter((s) => s.status === "Trial").length;
  const expired = DEMO_SUBSCRIPTIONS.filter(
    (s) => s.status === "Expired"
  ).length;
  const mrr = DEMO_SUBSCRIPTIONS.filter((s) => s.status === "Active").reduce(
    (sum, s) => sum + s.amountInr,
    0
  );

  const summary = [
    { label: "Total Subscriptions", value: total.toString() },
    { label: "Active Subscriptions", value: active.toString() },
    { label: "Trial Subscriptions", value: trial.toString() },
    { label: "Expired Subscriptions", value: expired.toString() },
    {
      label: "Monthly Recurring Revenue",
      value: `₹${mrr.toLocaleString("en-IN")}`,
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#F8FAFC]">
          Subscriptions &amp; Billing
        </h1>
        <p className="mt-1 text-sm text-[#94A3B8]">
          Monitor SaaS plan distribution and recurring revenue across
          organisations.
        </p>
      </div>

      {/* Explicit Demo Notice */}
      <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
        <div>
          <p className="font-semibold">
            Demo Billing Preview — Payment Gateway Integration Pending
          </p>
          <p className="mt-0.5 text-amber-200/80">
            Subscription records below are clearly labelled demo data. Live
            billing requires Stripe/Razorpay webhook tables and{" "}
            <code className="font-mono">organisation_subscriptions</code>{" "}
            persistence in a future module.
          </p>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {summary.map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-[#263244] bg-[#111827] p-4"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#94A3B8]">{item.label}</span>
              <CreditCard className="h-3.5 w-3.5 text-[#60A5FA]" />
            </div>
            <p className="mt-2 font-mono text-xl font-semibold text-[#F8FAFC]">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {/* Subscriptions Table */}
      <div className="overflow-hidden rounded-xl border border-[#263244] bg-[#111827]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#263244] bg-[#182131] text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
              <tr>
                <th className="px-4 py-3">Organisation</th>
                <th className="px-4 py-3">Plan</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Start Date</th>
                <th className="px-4 py-3">Renewal Date</th>
                <th className="px-4 py-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#263244]">
              {DEMO_SUBSCRIPTIONS.map((sub) => (
                <tr key={sub.id} className="hover:bg-[#182131]/50">
                  <td className="px-4 py-3.5 font-medium text-[#F8FAFC]">
                    {sub.organisation}
                  </td>
                  <td className="px-4 py-3.5 text-[#94A3B8]">{sub.plan}</td>
                  <td className="px-4 py-3.5">
                    <Badge
                      variant={
                        sub.status === "Active"
                          ? "success"
                          : sub.status === "Trial"
                          ? "warning"
                          : "destructive"
                      }
                    >
                      {sub.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-[#94A3B8]">
                    {sub.startDate}
                  </td>
                  <td className="px-4 py-3.5 font-mono text-[#94A3B8]">
                    {sub.renewalDate}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono font-medium text-[#F8FAFC]">
                    ₹{sub.amountInr.toLocaleString("en-IN")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
