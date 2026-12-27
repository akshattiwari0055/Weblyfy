import type { Metadata } from "next";
import Link from "next/link";
import { Store } from "lucide-react";
import { TableManagementDashboard } from "@/components/tables/table-management-dashboard";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { requireApprovedOrganisation } from "@/services/owner-service";
import { getOutletFloorData } from "@/services/table-service";

export const metadata: Metadata = {
  title: "Table Management",
};

export default async function TablesPage() {
  const ctx = await requireApprovedOrganisation();
  const outlet = ctx.activeOutlet;

  if (!outlet) {
    return (
      <div className="mx-auto max-w-3xl py-10">
        <EmptyState
          icon={Store}
          title="No outlet selected"
          description="Create an outlet first before setting up dining sections, floor plans, and table QR codes."
          action={
            <Button asChild className="bg-[#2563EB] text-white">
              <Link href="/dashboard/outlets/new">Create First Outlet</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const floor = await getOutletFloorData(
    outlet.id,
    ctx.activeOrganisation!.id
  );

  return (
    <div className="mx-auto max-w-7xl">
      <TableManagementDashboard
        outletId={outlet.id}
        outletName={outlet.name}
        sections={floor.sections}
        tables={floor.tables}
      />
    </div>
  );
}
