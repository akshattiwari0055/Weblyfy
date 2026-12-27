import type { Metadata } from "next";
import Link from "next/link";
import { Store } from "lucide-react";
import { QrManagementView } from "@/components/tables/qr-management-view";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { requireApprovedOrganisation } from "@/services/owner-service";
import { getOutletFloorData } from "@/services/table-service";

export const metadata: Metadata = {
  title: "Table QR Management",
};

export default async function TableQrPage() {
  const ctx = await requireApprovedOrganisation();
  const outlet = ctx.activeOutlet;

  if (!outlet) {
    return (
      <div className="mx-auto max-w-3xl py-10">
        <EmptyState
          icon={Store}
          title="No outlet selected"
          description="Create an outlet first to manage table QR codes."
          action={
            <Button asChild>
              <Link href="/dashboard/outlets/new">Create Outlet</Link>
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
    <div className="mx-auto max-w-6xl">
      <QrManagementView
        organisationName={ctx.activeOrganisation!.name}
        outletId={outlet.id}
        outletName={outlet.name}
        sections={floor.sections}
        tables={floor.tables}
        qrTokens={floor.qrTokens}
      />
    </div>
  );
}
