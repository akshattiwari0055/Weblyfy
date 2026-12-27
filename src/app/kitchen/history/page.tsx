import type { Metadata } from "next";
import Link from "next/link";
import { ShieldAlert, Store } from "lucide-react";
import { KitchenHistoryView } from "@/components/kitchen/kitchen-history-view";
import { Button } from "@/components/ui/button";
import {
  getKitchenHistoryData,
  requireKitchenOutletContext,
} from "@/services/kitchen-service";

export const metadata: Metadata = {
  title: "Kitchen Order History",
  description: "Completed, served, and cancelled kitchen orders.",
};

export default async function KitchenHistoryPage({
  searchParams,
}: {
  searchParams: Promise<{
    outlet?: string;
    q?: string;
    status?: string;
    date?: string;
    page?: string;
  }>;
}) {
  const sp = await searchParams;
  const { allowed, outlet } = await requireKitchenOutletContext(sp.outlet);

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

  if (!outlet) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B0F19] px-4 text-center text-[#F8FAFC]">
        <div className="max-w-md rounded-2xl border border-[#263244] bg-[#111827] p-8 space-y-4">
          <Store className="mx-auto h-10 w-10 text-[#E62E4D]" />
          <h1 className="text-xl font-bold">No Outlet Selected</h1>
          <Button asChild className="bg-[#E62E4D] text-white">
            <Link href="/dashboard/outlets">Go to Outlets</Link>
          </Button>
        </div>
      </div>
    );
  }

  const page = Math.max(1, Number(sp.page) || 1);
  const pageSize = 20;
  const { rows, total } = await getKitchenHistoryData(outlet.id, {
    query: sp.q,
    status: sp.status,
    dateFrom: sp.date,
    page,
    pageSize,
  });

  return (
    <KitchenHistoryView
      outlet={outlet}
      rows={rows}
      total={total}
      page={page}
      pageSize={pageSize}
      initialQuery={sp.q ?? ""}
      initialStatus={sp.status ?? "all"}
      initialDate={sp.date ?? ""}
    />
  );
}
