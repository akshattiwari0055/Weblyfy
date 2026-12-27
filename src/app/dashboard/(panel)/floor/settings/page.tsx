import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, LayoutGrid, QrCode, Users } from "lucide-react";
import { requireAuthContext } from "@/lib/auth/session";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Floor Settings",
  description: "Configure floor layout, QR stands, and staff floor access.",
};

export default async function OwnerFloorSettingsPage() {
  const ctx = await requireAuthContext();
  const outlet = ctx.activeOutlet ?? ctx.outlets[0] ?? null;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard/floor">
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Floor Overview
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Floor Settings</h1>
          <p className="text-sm text-muted-foreground">
            Manage floor layouts, QR stands, and waiter permissions
            {outlet ? ` for ${outlet.name}` : ""}.
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-border bg-surface p-5 space-y-3">
          <LayoutGrid className="h-6 w-6 text-[#E62E4D]" />
          <h2 className="font-semibold">Visual Floor Plan Editor</h2>
          <p className="text-xs text-muted-foreground">
            Position, rotate, resize, and organise tables across dining sections.
          </p>
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/tables">Open Floor Editor</Link>
          </Button>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5 space-y-3">
          <QrCode className="h-6 w-6 text-[#E62E4D]" />
          <h2 className="font-semibold">Table QR Codes</h2>
          <p className="text-xs text-muted-foreground">
            Download, print A4 QR stands, or revoke and regenerate table tokens.
          </p>
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/tables/qr">Manage QR Codes</Link>
          </Button>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5 space-y-3">
          <Users className="h-6 w-6 text-[#E62E4D]" />
          <h2 className="font-semibold">Live Waiter Operations</h2>
          <p className="text-xs text-muted-foreground">
            Monitor active table sessions, waiter assignments, and service calls.
          </p>
          <Button
            asChild
            size="sm"
            className="bg-[#E62E4D] text-white hover:bg-[#D12240]"
          >
            <Link href="/staff/floor">Open Live Floor</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
