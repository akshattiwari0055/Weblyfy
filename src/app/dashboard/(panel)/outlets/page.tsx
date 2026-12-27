import type { Metadata } from "next";
import { OutletsList } from "@/components/owner/outlets-list";
import { requireApprovedOrganisation } from "@/services/owner-service";

export const metadata: Metadata = {
  title: "Outlets",
};

export default async function OutletsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const [{ q }, ctx] = await Promise.all([
    searchParams,
    requireApprovedOrganisation(),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Outlet Management
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage all dining venues and branches under {ctx.activeOrganisation?.name}.
        </p>
      </div>

      <OutletsList outlets={ctx.outlets} initialQuery={q ?? ""} />
    </div>
  );
}
