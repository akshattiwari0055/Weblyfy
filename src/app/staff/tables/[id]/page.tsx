import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { TableDetailView } from "@/components/floor/table-detail-view";
import { Button } from "@/components/ui/button";
import {
  getStaffTableDetailData,
  requireFloorStaffContext,
} from "@/services/floor-service";

export const metadata: Metadata = {
  title: "Table Details",
  description: "Manage table session, waiter assignment, and active orders.",
};

export default async function StaffTableDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ outlet?: string }>;
}) {
  const { id } = await params;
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
    notFound();
  }

  const detail = await getStaffTableDetailData(
    id,
    outlet.id,
    ctx.activeOrganisation.id,
    outlet.name
  );
  if (!detail) {
    notFound();
  }

  const staffName =
    ctx.profile?.full_name || ctx.email.split("@")[0] || "Staff";

  return (
    <TableDetailView
      outlet={outlet}
      outlets={ctx.outlets}
      staffName={staffName}
      isManager={isManager}
      table={detail.table}
      orders={detail.orders}
      requests={detail.requests}
      activities={detail.activities}
      staff={detail.staff}
      notes={detail.notes}
    />
  );
}
