import type { Metadata } from "next";
import Link from "next/link";
import { TableManagementDashboard } from "@/components/tables/table-management-dashboard";
import { Button } from "@/components/ui/button";
import { requireAuthContext } from "@/lib/auth/session";
import { getOutletFloorData } from "@/services/table-service";

export const metadata: Metadata = {
  title: "Manage Floor Sections",
  description: "Create, edit, and reorder restaurant dining sections and tables.",
};

export default async function OwnerFloorSectionsPage() {
  const ctx = await requireAuthContext();
  const outlet = ctx.activeOutlet ?? ctx.outlets[0] ?? null;

  if (!outlet || !ctx.activeOrganisation) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-8 text-center space-y-3">
        <h1 className="text-lg font-semibold">No Outlet Found</h1>
        <Button asChild className="bg-[#E62E4D] text-white">
          <Link href="/dashboard/outlets/new">Create Outlet</Link>
        </Button>
      </div>
    );
  }

  const floorData = await getOutletFloorData(
    outlet.id,
    ctx.activeOrganisation.id
  );

  return (
    <TableManagementDashboard
      outletId={outlet.id}
      outletName={outlet.name}
      sections={floorData.sections}
      tables={floorData.tables}
    />
  );
}
