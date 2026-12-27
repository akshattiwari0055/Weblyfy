import type { Metadata } from "next";
import Link from "next/link";
import { ShieldAlert, UtensilsCrossed } from "lucide-react";
import { WeblyfyLogo } from "@/components/branding/weblyfy-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { resolvePublicTableQr } from "@/services/table-service";

export const metadata: Metadata = {
  title: "Table Menu",
  description: "Digital table menu powered by Weblyfy Restaurant OS.",
};

export default async function PublicTableQrPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const resolved = await resolvePublicTableQr(token);

  if (!resolved) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-surface-tint px-4 text-center">
        <div className="max-w-md rounded-2xl border border-border bg-surface p-8 shadow-xs space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-semibold text-foreground">
            QR Code Unavailable
          </h1>
          <p className="text-sm text-muted-foreground">
            This table QR code has been revoked or is no longer active. Please
            ask your server for assistance.
          </p>
          <Button asChild variant="outline">
            <Link href="/">Return to Weblyfy</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-surface-tint text-foreground">
      <header className="border-b border-border bg-surface px-4 py-4">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <WeblyfyLogo size="sm" />
          <Badge variant="default">Table {resolved.table_number}</Badge>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-10">
        <div className="rounded-2xl border border-border bg-surface p-7 shadow-xs space-y-5 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-accent-subtle text-accent">
            <UtensilsCrossed className="h-6 w-6" />
          </div>

          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-widest text-accent">
              {resolved.organisation_name}
            </p>
            <h1 className="text-2xl font-bold text-foreground">
              {resolved.outlet_name}
            </h1>
            {resolved.outlet_city && (
              <p className="text-xs text-muted-foreground">
                {resolved.outlet_city}
              </p>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3 rounded-xl border border-border bg-muted/40 p-4 text-xs">
            <div>
              <p className="text-muted-foreground">Section</p>
              <p className="mt-1 font-semibold">{resolved.section_name}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Table</p>
              <p className="mt-1 font-mono font-semibold">
                {resolved.table_number}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Seats</p>
              <p className="mt-1 font-mono font-semibold">
                {resolved.capacity}
              </p>
            </div>
          </div>

          <p className="text-xs text-muted-foreground">
            QR table verified securely. Customer digital menu &amp; self-ordering
            launches in Part 08.
          </p>
        </div>
      </main>
    </div>
  );
}
