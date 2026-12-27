import type { Metadata } from "next";
import Link from "next/link";
import { ShieldAlert, Store } from "lucide-react";
import { LiveFloorDashboard } from "@/components/floor/live-floor-dashboard";
import { Button } from "@/components/ui/button";
import {
  getLiveFloorData,
  requireFloorStaffContext,
} from "@/services/floor-service";

export const metadata: Metadata = {
  title: "Live Floor",
  description: "Real-time restaurant floor, table status, and waiter queue.",
};

export default async function StaffFloorPage({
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
          <h1 className="text-xl font-bold">Floor Access Restricted</h1>
          <p className="text-sm text-muted-foreground">
            Your role does not have permission to access live floor operations.
          </p>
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

  const data = await getLiveFloorData(
    outlet.id,
    ctx.activeOrganisation.id,
    outlet.name
  );
  const staffName =
    ctx.profile?.full_name || ctx.email.split("@")[0] || "Staff";

  return (
    <LiveFloorDashboard
      outlet={outlet}
      outlets={ctx.outlets}
      currentUserId={ctx.userId}
      staffName={staffName}
      isManager={isManager}
      sections={data.sections}
      tables={data.tables}
      requests={data.requests}
      staff={data.staff}
      activities={data.activities}
    />
  );
}
