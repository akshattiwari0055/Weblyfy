import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DEFAULT_SEGMENT_PRESETS } from "@/constants/engagement";
import {
  getOrganisationEngagementData,
  requireEngagementManagerContext,
} from "@/services/engagement-service";

export const metadata: Metadata = {
  title: "Customer Segments",
};

export default async function DashboardCustomerSegmentsPage() {
  const { ctx } = await requireEngagementManagerContext();
  if (!ctx.activeOrganisation) return null;

  const data = await getOrganisationEngagementData(ctx.activeOrganisation.id);
  const allSegments =
    data.segments.length > 0 ? data.segments : DEFAULT_SEGMENT_PRESETS;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard/customers">
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Customers
          </Link>
        </Button>
        <h1 className="text-xl font-bold">Customer Segments</h1>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {allSegments.map((seg, idx) => {
          const rules = seg.rule_definition;
          const matchCount = data.customers.filter((c) => {
            if (rules.min_orders && c.total_orders < rules.min_orders) {
              return false;
            }
            if (rules.min_spend && c.total_spend < rules.min_spend) {
              return false;
            }
            return true;
          }).length;

          return (
            <div
              key={idx}
              className="rounded-xl border border-border bg-surface p-5 space-y-2"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-semibold">{seg.name}</h2>
                <Badge variant="outline" className="font-mono">
                  {matchCount} matched
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">{seg.description}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
