import type { Metadata } from "next";
import Link from "next/link";
import { PosShell } from "@/components/pos/pos-shell";
import { Badge } from "@/components/ui/badge";
import {
  getPosMenuAndOrdersData,
  requirePosOutletContext,
} from "@/services/billing-service";

export const metadata: Metadata = {
  title: "POS Tables",
};

export default async function PosTablesPage({
  searchParams,
}: {
  searchParams: Promise<{ outlet?: string }>;
}) {
  const sp = await searchParams;
  const { ctx, allowed, isManager, outlet } = await requirePosOutletContext(
    sp.outlet
  );
  if (!allowed || !outlet || !ctx.activeOrganisation) return null;

  const data = await getPosMenuAndOrdersData(
    outlet.id,
    ctx.activeOrganisation.id
  );
  const staffName =
    ctx.profile?.full_name || ctx.email.split("@")[0] || "Cashier";

  return (
    <PosShell
      outlet={outlet}
      outlets={ctx.outlets}
      staffName={staffName}
      isManager={isManager}
    >
      <div className="space-y-4">
        <h1 className="text-xl font-bold">POS Table Overview</h1>
        <div className="grid gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {data.tables.map((t) => (
            <Link
              key={t.id}
              href={`/pos?outlet=${outlet.id}`}
              className="rounded-xl border border-border bg-surface p-4 text-center space-y-2 hover:border-[#E62E4D]/50"
            >
              <p className="font-mono text-lg font-bold">{t.table_number}</p>
              <Badge variant="outline" className="capitalize text-[11px]">
                {t.status.replace("_", " ")}
              </Badge>
            </Link>
          ))}
        </div>
      </div>
    </PosShell>
  );
}
