import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  getOrganisationEngagementData,
  requireEngagementManagerContext,
} from "@/services/engagement-service";

export const metadata: Metadata = {
  title: "Customer Coupons",
};

export default async function DashboardMarketingCouponsPage() {
  const { ctx } = await requireEngagementManagerContext();
  if (!ctx.activeOrganisation) return null;
  const data = await getOrganisationEngagementData(ctx.activeOrganisation.id);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard/marketing">
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Marketing
          </Link>
        </Button>
        <h1 className="text-xl font-bold">
          Issued Customer Coupons ({data.coupons.length})
        </h1>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data.coupons.length === 0 ? (
              <tr>
                <td
                  colSpan={3}
                  className="px-4 py-10 text-center text-xs text-muted-foreground"
                >
                  No customer-specific coupons issued yet.
                </td>
              </tr>
            ) : (
              data.coupons.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-mono font-bold">
                    {c.coupon_code}
                  </td>
                  <td className="px-4 py-3">{c.customer_name}</td>
                  <td className="px-4 py-3">
                    <Badge variant="outline" className="capitalize">
                      {c.status}
                    </Badge>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
