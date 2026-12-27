import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/constants/ordering";
import {
  getOrganisationEngagementData,
  requireEngagementManagerContext,
} from "@/services/engagement-service";

export const metadata: Metadata = {
  title: "Customer Profile",
};

export default async function DashboardCustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { ctx } = await requireEngagementManagerContext();
  if (!ctx.activeOrganisation) notFound();

  const data = await getOrganisationEngagementData(ctx.activeOrganisation.id);
  const customer = data.customers.find((c) => c.id === id);
  if (!customer) notFound();

  const custFeedback = data.feedback.filter((f) => f.customer_id === id);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard/customers">
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Customers
          </Link>
        </Button>
        <div>
          <h1 className="text-xl font-bold">{customer.full_name}</h1>
          <p className="text-xs text-muted-foreground">
            {customer.email || "No email"} • {customer.phone || "No phone"}
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs text-muted-foreground">Total Orders</p>
          <p className="mt-1 text-2xl font-bold font-mono">
            {customer.total_orders}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs text-muted-foreground">Total Spend</p>
          <p className="mt-1 text-2xl font-bold font-mono">
            {formatMoney(customer.total_spend)}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs text-muted-foreground">Loyalty Points</p>
          <p className="mt-1 text-2xl font-bold font-mono text-[#E62E4D]">
            {customer.loyalty_points ?? 0}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs text-muted-foreground">Marketing Consent</p>
          <Badge variant="outline" className="mt-2">
            {customer.marketing_consent ? "Opted In" : "Not Opted In"}
          </Badge>
        </div>
      </div>

      <section className="rounded-2xl border border-border bg-surface p-5 space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
          Feedback History ({custFeedback.length})
        </h2>
        {custFeedback.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No feedback submitted by this customer.
          </p>
        ) : (
          custFeedback.map((f) => (
            <div
              key={f.id}
              className="rounded-xl border border-border p-3 text-sm"
            >
              <p className="font-semibold">{f.rating}/5 ★</p>
              {f.written_review && (
                <p className="text-xs text-muted-foreground">
                  {f.written_review}
                </p>
              )}
            </div>
          ))
        )}
      </section>
    </div>
  );
}
