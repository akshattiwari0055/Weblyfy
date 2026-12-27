"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Edit3,
  LayoutGrid,
  List,
  Plus,
  QrCode,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { FloorPlanEditor } from "@/components/tables/floor-plan-editor";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  TABLE_SHAPE_OPTIONS,
  TABLE_STATUS_META,
  type DiningSectionRecord,
  type RestaurantTableRecord,
  type TableShapeValue,
  type TableStatusValue,
} from "@/constants/tables";
import { cn } from "@/lib/utils/cn";
import {
  createSectionAction,
  createTableAction,
  deleteSectionAction,
  deleteTableAction,
  duplicateTableAction,
  reorderSectionsAction,
  updateSectionAction,
  updateTableAction,
  updateTableStatusAction,
} from "@/services/table-actions";

interface TableManagementDashboardProps {
  outletId: string;
  outletName: string;
  sections: DiningSectionRecord[];
  tables: RestaurantTableRecord[];
}

export function TableManagementDashboard({
  outletId,
  outletName,
  sections,
  tables,
}: TableManagementDashboardProps) {
  const router = useRouter();
  const [viewMode, setViewMode] = React.useState<"floor" | "list">("floor");
  const [selectedSectionId, setSelectedSectionId] =
    React.useState<string>("all");
  const [isBusy, setIsBusy] = React.useState(false);

  // Modals
  const [sectionModal, setSectionModal] = React.useState<{
    mode: "create" | "edit";
    section?: DiningSectionRecord;
  } | null>(null);
  const [tableModal, setTableModal] = React.useState<{
    mode: "create" | "edit";
    table?: RestaurantTableRecord;
  } | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<
    | { type: "section"; id: string; name: string }
    | { type: "table"; id: string; name: string }
    | null
  >(null);

  // Section form state
  const [secName, setSecName] = React.useState("");
  const [secDesc, setSecDesc] = React.useState("");

  // Table form state
  const [tblNumber, setTblNumber] = React.useState("");
  const [tblSectionId, setTblSectionId] = React.useState(
    sections[0]?.id ?? ""
  );
  const [tblCapacity, setTblCapacity] = React.useState(4);
  const [tblShape, setTblShape] = React.useState<TableShapeValue>("square");

  const stats = {
    total: tables.length,
    available: tables.filter((t) => t.status === "available").length,
    occupied: tables.filter((t) => t.status === "occupied").length,
    reserved: tables.filter((t) => t.status === "reserved").length,
    service: tables.filter(
      (t) => t.status === "cleaning" || t.status === "out_of_service"
    ).length,
  };

  const filteredTables = React.useMemo(() => {
    if (selectedSectionId === "all") return tables;
    return tables.filter((t) => t.section_id === selectedSectionId);
  }, [tables, selectedSectionId]);

  async function handleSaveSection(e: React.FormEvent) {
    e.preventDefault();
    if (!sectionModal) return;
    setIsBusy(true);
    const res =
      sectionModal.mode === "create"
        ? await createSectionAction({
            outletId,
            name: secName,
            description: secDesc,
            is_active: true,
          })
        : await updateSectionAction(sectionModal.section!.id, {
            outletId,
            name: secName,
            description: secDesc,
            is_active: sectionModal.section!.is_active,
          });
    setIsBusy(false);

    if (res.error) return toast.error(res.error);
    toast.success(
      sectionModal.mode === "create" ? "Section created." : "Section updated."
    );
    setSectionModal(null);
    router.refresh();
  }

  async function handleMoveSection(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= sections.length) return;
    const next = [...sections];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    const res = await reorderSectionsAction(
      outletId,
      next.map((s) => s.id)
    );
    if (res.error) return toast.error(res.error);
    router.refresh();
  }

  async function handleSaveTable(e: React.FormEvent) {
    e.preventDefault();
    if (!tableModal) return;
    setIsBusy(true);
    const payload = {
      outletId,
      section_id: tblSectionId,
      table_number: tblNumber,
      capacity: Number(tblCapacity) || 4,
      shape: tblShape,
      is_active: true,
    };
    const res =
      tableModal.mode === "create"
        ? await createTableAction(payload)
        : await updateTableAction(tableModal.table!.id, payload);
    setIsBusy(false);

    if (res.error) return toast.error(res.error);
    toast.success(
      tableModal.mode === "create"
        ? "Table created with unique QR token."
        : "Table updated."
    );
    setTableModal(null);
    router.refresh();
  }

  async function handleStatusChange(
    table: RestaurantTableRecord,
    nextStatus: TableStatusValue
  ) {
    const res = await updateTableStatusAction(outletId, {
      tableId: table.id,
      status: nextStatus,
      expectedVersion: table.version,
    });
    if (res.error) {
      toast.error(res.error);
      router.refresh();
      return;
    }
    toast.success(`${table.table_number} marked ${nextStatus}.`);
    router.refresh();
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setIsBusy(true);
    const res =
      deleteTarget.type === "section"
        ? await deleteSectionAction(deleteTarget.id, outletId)
        : await deleteTableAction(deleteTarget.id, outletId);
    setIsBusy(false);
    setDeleteTarget(null);
    if (res.error) return toast.error(res.error);
    toast.success(`${deleteTarget.name} deleted.`);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-border pb-5 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Table Management
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage dining sections, floor plan coordinates, live status, and QR
            codes for <strong>{outletName}</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => router.refresh()}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/tables/qr">
              <QrCode className="h-3.5 w-3.5" />
              QR Management
            </Link>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setSecName("");
              setSecDesc("");
              setSectionModal({ mode: "create" });
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            Add Section
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={sections.length === 0}
            onClick={() => {
              setTblNumber(`T${String(tables.length + 1).padStart(2, "0")}`);
              setTblSectionId(
                selectedSectionId !== "all"
                  ? selectedSectionId
                  : sections[0]?.id ?? ""
              );
              setTblCapacity(4);
              setTblShape("square");
              setTableModal({ mode: "create" });
            }}
            className="bg-[#E62E4D] text-white hover:bg-[#D12240]"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Table
          </Button>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        {[
          { label: "Total Tables", value: stats.total },
          { label: "Available", value: stats.available },
          { label: "Occupied", value: stats.occupied },
          { label: "Reserved", value: stats.reserved },
          { label: "Requiring Service", value: stats.service },
        ].map((m) => (
          <div
            key={m.label}
            className="rounded-xl border border-border bg-surface p-4 shadow-2xs"
          >
            <p className="text-xs text-muted-foreground">{m.label}</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold">
              {m.value}
            </p>
          </div>
        ))}
      </div>

      {/* Sections Filter & View Switcher */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedSectionId("all")}
            className={cn(
              "rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer",
              selectedSectionId === "all"
                ? "border-[#E62E4D] bg-[#E62E4D]/10 text-[#E62E4D]"
                : "border-border bg-background text-muted-foreground"
            )}
          >
            All Sections ({tables.length})
          </button>

          {sections.map((sec, idx) => {
            const count = tables.filter((t) => t.section_id === sec.id).length;
            return (
              <div
                key={sec.id}
                className={cn(
                  "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs",
                  selectedSectionId === sec.id
                    ? "border-[#E62E4D] bg-[#E62E4D]/10 text-[#E62E4D]"
                    : "border-border bg-background text-foreground"
                )}
              >
                <button
                  type="button"
                  onClick={() => setSelectedSectionId(sec.id)}
                  className="font-medium cursor-pointer"
                >
                  {sec.name} ({count})
                </button>
                <button
                  type="button"
                  onClick={() => void handleMoveSection(idx, -1)}
                  disabled={idx === 0}
                  aria-label="Move section left"
                  className="text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
                >
                  <ArrowUp className="h-3 w-3 -rotate-90" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleMoveSection(idx, 1)}
                  disabled={idx === sections.length - 1}
                  aria-label="Move section right"
                  className="text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
                >
                  <ArrowDown className="h-3 w-3 -rotate-90" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSecName(sec.name);
                    setSecDesc(sec.description ?? "");
                    setSectionModal({ mode: "edit", section: sec });
                  }}
                  aria-label={`Edit ${sec.name}`}
                  className="text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <Edit3 className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDeleteTarget({
                      type: "section",
                      id: sec.id,
                      name: sec.name,
                    })
                  }
                  aria-label={`Delete ${sec.name}`}
                  className="text-muted-foreground hover:text-destructive cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            );
          })}
        </div>

        <div className="inline-flex items-center rounded-lg border border-border bg-muted p-1">
          <button
            type="button"
            onClick={() => setViewMode("floor")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium cursor-pointer",
              viewMode === "floor"
                ? "bg-surface text-foreground shadow-2xs"
                : "text-muted-foreground"
            )}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Floor Plan
          </button>
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium cursor-pointer",
              viewMode === "list"
                ? "bg-surface text-foreground shadow-2xs"
                : "text-muted-foreground"
            )}
          >
            <List className="h-3.5 w-3.5" />
            List View
          </button>
        </div>
      </div>

      {/* Content */}
      {sections.length === 0 ? (
        <EmptyState
          icon={LayoutGrid}
          title="Create a dining section first"
          description="Add sections such as Indoor Dining, Outdoor, Rooftop, or Private Dining before placing tables."
          action={
            <Button
              type="button"
              onClick={() => {
                setSecName("");
                setSecDesc("");
                setSectionModal({ mode: "create" });
              }}
              className="bg-[#E62E4D] text-white"
            >
              <Plus className="h-4 w-4" />
              Add First Section
            </Button>
          }
        />
      ) : tables.length === 0 ? (
        <EmptyState
          icon={LayoutGrid}
          title="No tables in this outlet yet"
          description="Add your first table to start arranging the floor plan and generating QR codes."
        />
      ) : viewMode === "floor" ? (
        <FloorPlanEditor
          key={tables.map((t) => `${t.id}:${t.version}:${t.pos_x}:${t.pos_y}`).join(",")}
          outletId={outletId}
          sections={sections}
          initialTables={tables}
          selectedSectionId={selectedSectionId}
          onSaved={() => router.refresh()}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-muted/40 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Table</th>
                  <th className="px-4 py-3">Section</th>
                  <th className="px-4 py-3">Capacity</th>
                  <th className="px-4 py-3">Shape</th>
                  <th className="px-4 py-3">Live Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredTables.map((table) => {
                  const secName =
                    sections.find((s) => s.id === table.section_id)?.name ??
                    "â€”";
                  return (
                    <tr key={table.id} className="hover:bg-muted/30">
                      <td className="px-4 py-3.5 font-semibold text-foreground">
                        {table.table_number}
                      </td>
                      <td className="px-4 py-3.5 text-muted-foreground">
                        {secName}
                      </td>
                      <td className="px-4 py-3.5 font-mono">
                        {table.capacity} seats
                      </td>
                      <td className="px-4 py-3.5 capitalize text-muted-foreground">
                        {table.shape.replace("_", " ")}
                      </td>
                      <td className="px-4 py-3.5">
                        <select
                          aria-label={`Status for ${table.table_number}`}
                          value={table.status}
                          onChange={(e) =>
                            void handleStatusChange(
                              table,
                              e.target.value as TableStatusValue
                            )
                          }
                          className="h-8 rounded-md border border-border bg-background px-2 text-xs"
                        >
                          {Object.entries(TABLE_STATUS_META).map(([k, m]) => (
                            <option key={k} value={k}>
                              {m.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setTblNumber(table.table_number);
                              setTblSectionId(table.section_id);
                              setTblCapacity(table.capacity);
                              setTblShape(table.shape);
                              setTableModal({ mode: "edit", table });
                            }}
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={async () => {
                              const res = await duplicateTableAction(
                                table.id,
                                outletId
                              );
                              if (res.error) return toast.error(res.error);
                              toast.success("Table duplicated.");
                              router.refresh();
                            }}
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              setDeleteTarget({
                                type: "table",
                                id: table.id,
                                name: table.table_number,
                              })
                            }
                          >
                            <Trash2 className="h-3.5 w-3.5 text-destructive" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Section Modal */}
      <Dialog
        open={Boolean(sectionModal)}
        onOpenChange={(open) => !open && setSectionModal(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {sectionModal?.mode === "create"
                ? "Add Dining Section"
                : "Edit Dining Section"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveSection} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Section name *</Label>
              <Input
                value={secName}
                onChange={(e) => setSecName(e.target.value)}
                placeholder="Indoor Dining / Rooftop"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Input
                value={secDesc}
                onChange={(e) => setSecDesc(e.target.value)}
                placeholder="Main air-conditioned dining hall"
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setSectionModal(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                loading={isBusy}
                className="bg-[#E62E4D] text-white"
              >
                Save Section
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Table Modal */}
      <Dialog
        open={Boolean(tableModal)}
        onOpenChange={(open) => !open && setTableModal(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {tableModal?.mode === "create" ? "Add Table" : "Edit Table"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveTable} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Table number / name *</Label>
                <Input
                  value={tblNumber}
                  onChange={(e) => setTblNumber(e.target.value)}
                  placeholder="T01"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Seating capacity *</Label>
                <Input
                  type="number"
                  min={1}
                  max={50}
                  value={tblCapacity}
                  onChange={(e) => setTblCapacity(Number(e.target.value) || 1)}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Dining section *</Label>
                <select
                  value={tblSectionId}
                  onChange={(e) => setTblSectionId(e.target.value)}
                  className="flex h-10 w-full rounded-lg border border-input bg-surface px-3 text-sm"
                >
                  {sections.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Shape *</Label>
                <select
                  value={tblShape}
                  onChange={(e) =>
                    setTblShape(e.target.value as TableShapeValue)
                  }
                  className="flex h-10 w-full rounded-lg border border-input bg-surface px-3 text-sm"
                >
                  {TABLE_SHAPE_OPTIONS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setTableModal(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                loading={isBusy}
                className="bg-[#E62E4D] text-white"
              >
                Save Table
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {deleteTarget?.name}?</DialogTitle>
            <DialogDescription>
              {deleteTarget?.type === "section"
                ? "Sections containing tables cannot be deleted until tables are reassigned or deleted."
                : "Deleting this table also revokes and removes its QR code token."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              loading={isBusy}
              onClick={() => void handleConfirmDelete()}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
