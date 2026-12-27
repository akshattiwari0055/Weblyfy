import type { Metadata } from "next";
import Link from "next/link";
import { ShieldAlert, Store } from "lucide-react";
import { KitchenBoard } from "@/components/kitchen/kitchen-board";
import { Button } from "@/components/ui/button";
import {
  getKitchenBoardData,
  requireKitchenOutletContext,
} from "@/services/kitchen-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Kitchen Display System",
  description: "Live kitchen order queue and station operations.",
};

export default async function KitchenPage({
  searchParams,
}: {
  searchParams: Promise<{ outlet?: string }>;
}) {
  const { outlet: requestedOutletId } = await searchParams;
  const { ctx, allowed, outlet } =
    await requireKitchenOutletContext(requestedOutletId);

  if (!allowed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B0F19] px-4 text-center text-[#F8FAFC]">
        <div className="max-w-md rounded-2xl border border-[#263244] bg-[#111827] p-8 space-y-4">
          <ShieldAlert className="mx-auto h-10 w-10 text-rose-400" />
          <h1 className="text-xl font-bold">Kitchen Access Restricted</h1>
          <p className="text-sm text-[#94A3B8]">
            Your role does not have permission to access the Kitchen Display
            System.
          </p>
          <Button asChild variant="outline" className="border-[#263244]">
            <Link href="/dashboard">Return to Dashboard</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (!outlet) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B0F19] px-4 text-center text-[#F8FAFC]">
        <div className="max-w-md rounded-2xl border border-[#263244] bg-[#111827] p-8 space-y-4">
          <Store className="mx-auto h-10 w-10 text-[#E62E4D]" />
          <h1 className="text-xl font-bold">No Outlet Found</h1>
          <p className="text-sm text-[#94A3B8]">
            Create an outlet first to launch the Kitchen Display System.
          </p>
          <Button asChild className="bg-[#E62E4D] text-white hover:bg-[#D12240]">
            <Link href="/dashboard/outlets/new">Create Outlet</Link>
          </Button>
        </div>
      </div>
    );
  }

  const data = await getKitchenBoardData(outlet.id);
  const staffName =
    ctx.profile?.full_name || ctx.email.split("@")[0] || "Kitchen Staff";

  return (
    <KitchenBoard
      outlet={outlet}
      outlets={ctx.outlets}
      staffName={staffName}
      initialOrders={data.orders}
      stations={data.stations}
      preferences={data.preferences}
      queryError={data.queryError}
    />
  );
}
