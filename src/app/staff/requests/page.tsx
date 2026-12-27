import type { Metadata } from "next";
import Link from "next/link";
import { ShieldAlert, Store } from "lucide-react";
import { ServiceRequestsView } from "@/components/floor/service-requests-view";
import { Button } from "@/components/ui/button";
import {
  getLiveFloorData,
  requireFloorStaffContext,
} from "@/services/floor-service";

export const metadata: Metadata = {
  title: "Waiter Service Requests",
  description: "Live service request queue for restaurant floor staff.",
};

export default async function StaffRequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ outlet?: string }>;
}) {
  const sp = await searchParams;
  const { ctx, allowed, isManager, outlet } =
    await requireFloorStaffContext(sp.outlet);

  if (!allowed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4 text-center">
        <div className="max-w-md rounded-2xl border border-border bg-surface p-8 space-y-4">
          <ShieldAlert className="mx-auto h-10 w-10 text-destructive" />
          <h1 className="text-xl font-bold">Access Restricted</h1>
          <Button asChild variant="outline">
            <Link href="/dashboard">Return</Link>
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
        </div>
      </div>
    );
  }

  const data = await getLiveFloorData(
    outlet.id,
    ctx.activeOrganisation.id,
    outlet.name
  );
  const staffName =
    ctx.profile?.full_name || ctx.email.split("@")[0] || "Staff";

  return (
    <ServiceRequestsView
      outlet={outlet}
      outlets={ctx.outlets}
      staffName={staffName}
      isManager={isManager}
      requests={data.requests}
      staff={data.staff}
    />
  );
}
