"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import {
  ArrowLeft,
  Download,
  Printer,
  QrCode,
  RefreshCw,
  ShieldOff,
} from "lucide-react";
import { toast } from "sonner";
import { WeblyfyLogo } from "@/components/branding/weblyfy-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import type {
  DiningSectionRecord,
  RestaurantTableRecord,
  TableQrTokenRecord,
} from "@/constants/tables";
import {
  regenerateTableQrAction,
  revokeTableQrAction,
} from "@/services/table-actions";

interface QrManagementViewProps {
  organisationName: string;
  outletId: string;
  outletName: string;
  sections: DiningSectionRecord[];
  tables: RestaurantTableRecord[];
  qrTokens: TableQrTokenRecord[];
}

export function QrManagementView({
  organisationName,
  outletId,
  outletName,
  sections,
  tables,
  qrTokens,
}: QrManagementViewProps) {
  const router = useRouter();
  const origin = React.useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => "https://weblyfy.vercel.app"
  );
  const [qrImages, setQrImages] = React.useState<Record<string, string>>({});
  const [selectedIds, setSelectedIds] = React.useState<string[]>(() =>
    tables.map((t) => t.id)
  );
  const [confirmAction, setConfirmAction] = React.useState<{
    type: "regenerate" | "revoke";
    table: RestaurantTableRecord;
  } | null>(null);
  const [isBusy, setIsBusy] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    async function generateAll() {
      const next: Record<string, string> = {};
      for (const qt of qrTokens) {
        const url = `${origin}/menu/${qt.token}`;
        next[qt.table_id] = await QRCode.toDataURL(url, {
          width: 320,
          margin: 3,
          color: { dark: "#111827", light: "#FFFFFF" },
          errorCorrectionLevel: "M",
        });
      }
      if (active) setQrImages(next);
    }
    void generateAll();
    return () => {
      active = false;
    };
  }, [qrTokens, origin]);

  async function downloadPng(table: RestaurantTableRecord, token: string) {
    const url = `${origin}/menu/${token}`;
    const dataUrl = await QRCode.toDataURL(url, {
      width: 600,
      margin: 4,
      color: { dark: "#111827", light: "#FFFFFF" },
      errorCorrectionLevel: "H",
    });
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `${outletName.toLowerCase().replace(/\s+/g, "-")}-${table.table_number}-qr.png`;
    a.click();
    toast.success(`Downloaded PNG for ${table.table_number}`);
  }

  async function downloadSvg(table: RestaurantTableRecord, token: string) {
    const url = `${origin}/menu/${token}`;
    const svg = await QRCode.toString(url, {
      type: "svg",
      margin: 4,
      color: { dark: "#111827", light: "#FFFFFF" },
      errorCorrectionLevel: "H",
    });
    const blob = new Blob([svg], { type: "image/svg+xml" });
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = blobUrl;
    a.download = `${outletName.toLowerCase().replace(/\s+/g, "-")}-${table.table_number}-qr.svg`;
    a.click();
    URL.revokeObjectURL(blobUrl);
    toast.success(`Downloaded SVG for ${table.table_number}`);
  }

  async function handleBulkDownload() {
    let count = 0;
    for (const table of tables) {
      if (!selectedIds.includes(table.id)) continue;
      const qt = qrTokens.find((q) => q.table_id === table.id);
      if (!qt) continue;
      await downloadPng(table, qt.token);
      count++;
    }
    if (count === 0) {
      toast.error("Select at least one table with an active QR code.");
    }
  }

  async function handleConfirmTokenAction() {
    if (!confirmAction) return;
    setIsBusy(true);
    const res =
      confirmAction.type === "regenerate"
        ? await regenerateTableQrAction(confirmAction.table.id, outletId)
        : await revokeTableQrAction(confirmAction.table.id, outletId);
    setIsBusy(false);

    if (res.error) return toast.error(res.error);
    toast.success(
      confirmAction.type === "regenerate"
        ? `Generated new QR code for ${confirmAction.table.table_number}. Previous QR is now invalid.`
        : `Revoked QR code for ${confirmAction.table.table_number}.`
    );
    setConfirmAction(null);
    router.refresh();
  }

  const printableTables = tables.filter(
    (t) =>
      selectedIds.includes(t.id) &&
      qrTokens.some((qt) => qt.table_id === t.id)
  );

  return (
    <div className="space-y-6">
      {/* Screen Header (Hidden in Print) */}
      <div className="flex flex-col justify-between gap-4 border-b border-border pb-5 print:hidden lg:flex-row lg:items-center">
        <div>
          <Link
            href="/dashboard/tables"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Table Management
          </Link>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
            Table QR Management
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Download PNG/SVG codes, revoke or regenerate tokens, and print A4 QR
            stands for <strong>{outletName}</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void handleBulkDownload()}
          >
            <Download className="h-3.5 w-3.5" />
            Download Selected ({selectedIds.length})
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => window.print()}
            className="bg-[#E62E4D] text-white hover:bg-[#D12240]"
          >
            <Printer className="h-3.5 w-3.5" />
            Print A4 QR Sheet
          </Button>
        </div>
      </div>

      {/* Screen QR Gallery (Hidden in Print) */}
      <div className="print:hidden">
        {tables.length === 0 ? (
          <EmptyState
            icon={QrCode}
            title="No tables found"
            description="Create tables in Table Management to generate unique QR codes."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tables.map((table) => {
              const qt = qrTokens.find((q) => q.table_id === table.id);
              const secName =
                sections.find((s) => s.id === table.section_id)?.name ?? "â€”";
              const imgSrc = qrImages[table.id];
              const checked = selectedIds.includes(table.id);

              return (
                <div
                  key={table.id}
                  className="flex flex-col justify-between rounded-xl border border-border bg-surface p-5 shadow-2xs"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <Checkbox
                          checked={checked}
                          onCheckedChange={(v) =>
                            setSelectedIds((prev) =>
                              v
                                ? [...prev, table.id]
                                : prev.filter((id) => id !== table.id)
                            )
                          }
                        />
                        <span className="text-base font-semibold">
                          {table.table_number}
                        </span>
                      </label>
                      <Badge variant={qt ? "success" : "destructive"}>
                        {qt ? "Active QR" : "Revoked"}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {secName} Â· {table.capacity} seats
                    </p>

                    <div className="my-4 flex items-center justify-center rounded-xl border border-border bg-white p-4">
                      {qt && imgSrc ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={imgSrc}
                          alt={`QR code for ${table.table_number}`}
                          className="h-40 w-40"
                        />
                      ) : (
                        <div className="flex h-40 w-40 flex-col items-center justify-center text-center text-xs text-muted-foreground">
                          <ShieldOff className="mb-2 h-6 w-6" />
                          <span>QR Revoked</span>
                        </div>
                      )}
                    </div>

                    {qt && (
                      <p className="truncate rounded bg-muted px-2.5 py-1.5 font-mono text-[10px] text-muted-foreground">
                        {origin}/menu/{qt.token}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-border pt-3">
                    {qt && (
                      <>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => void downloadPng(table, qt.token)}
                        >
                          PNG
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => void downloadSvg(table, qt.token)}
                        >
                          SVG
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          title="Revoke QR"
                          onClick={() =>
                            setConfirmAction({ type: "revoke", table })
                          }
                        >
                          <ShieldOff className="h-3.5 w-3.5 text-destructive" />
                        </Button>
                      </>
                    )}
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      title="Regenerate QR"
                      onClick={() =>
                        setConfirmAction({ type: "regenerate", table })
                      }
                      className="ml-auto"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Regenerate
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* A4 Printable QR Stand Sheet (Visible on Print) */}
      <section className="hidden print:grid print:grid-cols-2 print:gap-6 print:bg-white print:text-black">
        {printableTables.map((table) => {
          const imgSrc = qrImages[table.id];
          return (
            <div
              key={table.id}
              className="flex flex-col items-center justify-between rounded-2xl border-2 border-slate-200 bg-white p-6 text-center break-inside-avoid"
            >
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
                  {organisationName}
                </p>
                <h2 className="text-lg font-bold text-slate-900">
                  {outletName}
                </h2>
              </div>

              {imgSrc && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={imgSrc}
                  alt={`QR ${table.table_number}`}
                  className="my-4 h-48 w-48"
                />
              )}

              <div className="space-y-1.5">
                <div className="inline-block rounded-full border border-slate-900 px-4 py-1 text-sm font-bold text-slate-900">
                  Table {table.table_number}
                </div>
                <p className="text-xs font-medium text-slate-700">
                  Scan to View Menu &amp; Order
                </p>
                <div className="pt-2 flex justify-center">
                  <WeblyfyLogo size="sm" />
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* Confirm Regenerate / Revoke */}
      <Dialog
        open={Boolean(confirmAction)}
        onOpenChange={(open) => !open && setConfirmAction(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {confirmAction?.type === "regenerate"
                ? `Regenerate QR for ${confirmAction.table.table_number}?`
                : `Revoke QR for ${confirmAction?.table.table_number}?`}
            </DialogTitle>
            <DialogDescription>
              {confirmAction?.type === "regenerate"
                ? "Regenerating immediately invalidates the old QR code. Any printed stands with the old code must be replaced."
                : "Revoking disables customer scanning for this table until a new QR code is generated."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmAction(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              loading={isBusy}
              onClick={() => void handleConfirmTokenAction()}
            >
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
