import type { Metadata } from "next";
import Link from "next/link";
import { ShieldAlert, Store } from "lucide-react";
import { PosTerminal } from "@/components/pos/pos-terminal";
import { Button } from "@/components/ui/button";
import {
  getPosMenuAndOrdersData,
  requirePosOutletContext,
} from "@/services/billing-service";

export const metadata: Metadata = {
  title: "POS Terminal",
};

export default async function PosPage({
  searchParams,
}: {
  searchParams: Promise<{ outlet?: string }>;
}) {
  const sp = await searchParams;
  const { ctx, allowed, isManager, outlet } = await requirePosOutletContext(
    sp.outlet
  );

  if (!allowed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4 text-center">
        <div className="max-w-md rounded-2xl border border-border bg-surface p-8 space-y-4">
          <ShieldAlert className="mx-auto h-10 w-10 text-destructive" />
          <h1 className="text-xl font-bold">POS Access Restricted</h1>
          <Button asChild variant="outline">
            <Link href="/dashboard">Return to Dashboard</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (!outlet || !ctx.activeOrganisation) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4 text-center">
        <div className="max-w-md rounded-2xl border border-border bg-surface p-8 space-y-4">
          <Store className="mx-auto h-10 w-10 text-[#E62E4D]" />
          <h1 className="text-xl font-bold">No Outlet Found</h1>
          <Button asChild className="bg-[#E62E4D] text-white">
            <Link href="/dashboard/outlets/new">Create Outlet</Link>
          </Button>
        </div>
      </div>
    );
  }

  const data = await getPosMenuAndOrdersData(
    outlet.id,
    ctx.activeOrganisation.id
  );
  const staffName =
    ctx.profile?.full_name || ctx.email.split("@")[0] || "Cashier";

  return (
    <PosTerminal
      outlet={outlet}
      outlets={ctx.outlets}
      staffName={staffName}
      isManager={isManager}
      categories={data.categories}
      items={data.items}
      tables={data.tables}
      heldCarts={data.heldCarts}
      settings={data.settings}
    />
  );
}
