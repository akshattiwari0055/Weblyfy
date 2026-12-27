import type { Metadata } from "next";
import Link from "next/link";
import { ShieldAlert, Store } from "lucide-react";
import { KitchenStationsView } from "@/components/kitchen/kitchen-stations-view";
import { MANAGEMENT_ROLES } from "@/constants/roles";
import { Button } from "@/components/ui/button";
import {
  getKitchenStationConfigData,
  requireKitchenOutletContext,
} from "@/services/kitchen-service";

export const metadata: Metadata = {
  title: "Kitchen Stations & Routing",
  description: "Configure kitchen stations, item routing, and prep timers.",
};

export default async function KitchenStationsPage({
  searchParams,
}: {
  searchParams: Promise<{ outlet?: string }>;
}) {
  const sp = await searchParams;
  const { ctx, allowed, outlet } = await requireKitchenOutletContext(sp.outlet);

  if (!allowed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B0F19] px-4 text-center text-[#F8FAFC]">
        <div className="max-w-md rounded-2xl border border-[#263244] bg-[#111827] p-8 space-y-4">
          <ShieldAlert className="mx-auto h-10 w-10 text-rose-400" />
          <h1 className="text-xl font-bold">Access Restricted</h1>
          <Button asChild variant="outline" className="border-[#263244]">
            <Link href="/dashboard">Return to Dashboard</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (!outlet || !ctx.activeOrganisation) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B0F19] px-4 text-center text-[#F8FAFC]">
        <div className="max-w-md rounded-2xl border border-[#263244] bg-[#111827] p-8 space-y-4">
          <Store className="mx-auto h-10 w-10 text-[#E62E4D]" />
          <h1 className="text-xl font-bold">No Outlet Found</h1>
          <Button asChild className="bg-[#E62E4D] text-white">
            <Link href="/dashboard/outlets">Go to Outlets</Link>
          </Button>
        </div>
      </div>
    );
  }

  const canManage =
    ctx.isPlatformAdmin ||
    Boolean(
      ctx.activeMembership &&
        MANAGEMENT_ROLES.includes(ctx.activeMembership.role)
    );

  const data = await getKitchenStationConfigData(
    outlet.id,
    ctx.activeOrganisation.id
  );

  return (
    <KitchenStationsView
      outlet={outlet}
      canManage={canManage}
      stations={data.stations}
      menuItems={data.menuItems}
      preferences={data.preferences}
    />
  );
}
