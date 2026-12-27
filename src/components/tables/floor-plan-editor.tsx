"use client";

import * as React from "react";
import {
  Hand,
  Maximize2,
  Minimize2,
  RotateCw,
  RotateCcw,
  Save,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  TABLE_SHAPE_OPTIONS,
  TABLE_STATUS_META,
  type DiningSectionRecord,
  type RestaurantTableRecord,
  type TableShapeValue,
} from "@/constants/tables";
import { cn } from "@/lib/utils/cn";
import { saveFloorLayoutAction } from "@/services/table-actions";

interface FloorPlanEditorProps {
  outletId: string;
  sections: DiningSectionRecord[];
  initialTables: RestaurantTableRecord[];
  selectedSectionId: string;
  onSaved: () => void;
}

export function FloorPlanEditor({
  outletId,
  sections,
  initialTables,
  selectedSectionId,
  onSaved,
}: FloorPlanEditorProps) {
  const [tables, setTables] = React.useState<RestaurantTableRecord[]>(initialTables);
  const [selectedTableId, setSelectedTableId] = React.useState<string | null>(
    initialTables[0]?.id ?? null
  );
  const [zoom, setZoom] = React.useState(1);
  const [pan, setPan] = React.useState({ x: 0, y: 0 });
  const [panMode, setPanMode] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);

  const dragState = React.useRef<{
    type: "table" | "pan";
    tableId?: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const visibleTables = React.useMemo(() => {
    if (selectedSectionId === "all") return tables;
    return tables.filter((t) => t.section_id === selectedSectionId);
  }, [tables, selectedSectionId]);

  const selectedTable = tables.find((t) => t.id === selectedTableId) ?? null;

  function handlePointerDownTable(
    e: React.PointerEvent,
    table: RestaurantTableRecord
  ) {
    if (panMode) return;
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setSelectedTableId(table.id);
    dragState.current = {
      type: "table",
      tableId: table.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: table.pos_x,
      origY: table.pos_y,
    };
  }

  function handlePointerDownCanvas(e: React.PointerEvent) {
    if (!panMode) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragState.current = {
      type: "pan",
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
  }

  function handlePointerMove(e: React.PointerEvent) {
    if (!dragState.current) return;
    const dx = e.clientX - dragState.current.startX;
    const dy = e.clientY - dragState.current.startY;

    if (dragState.current.type === "pan") {
      setPan({
        x: dragState.current.origX + dx,
        y: dragState.current.origY + dy,
      });
      return;
    }

    if (dragState.current.type === "table" && dragState.current.tableId) {
      const snap = 10;
      const nextX = Math.max(
        0,
        Math.round((dragState.current.origX + dx / zoom) / snap) * snap
      );
      const nextY = Math.max(
        0,
        Math.round((dragState.current.origY + dy / zoom) / snap) * snap
      );
      const tid = dragState.current.tableId;
      setTables((prev) =>
        prev.map((t) =>
          t.id === tid ? { ...t, pos_x: nextX, pos_y: nextY } : t
        )
      );
    }
  }

  function handlePointerUp() {
    dragState.current = null;
  }

  function updateSelectedTable(patch: Partial<RestaurantTableRecord>) {
    if (!selectedTable) return;
    setTables((prev) =>
      prev.map((t) => (t.id === selectedTable.id ? { ...t, ...patch } : t))
    );
  }

  async function handleSaveLayout() {
    setIsSaving(true);
    const res = await saveFloorLayoutAction({
      outletId,
      tables: tables.map((t) => ({
        id: t.id,
        pos_x: t.pos_x,
        pos_y: t.pos_y,
        width: t.width,
        height: t.height,
        rotation: t.rotation,
        shape: t.shape,
      })),
    });
    setIsSaving(false);

    if (res.error) return toast.error(res.error);
    toast.success("Floor plan layout saved.");
    onSaved();
  }

  function handleResetLayout() {
    setTables(initialTables);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    toast.info("Layout reset to last saved positions.");
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant={panMode ? "default" : "outline"}
            onClick={() => setPanMode((p) => !p)}
          >
            <Hand className="h-3.5 w-3.5" />
            {panMode ? "Panning On" : "Pan Canvas"}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setZoom((z) => Math.min(1.5, +(z + 0.1).toFixed(2)))}
            aria-label="Zoom in"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </Button>
          <span className="font-mono text-xs text-muted-foreground">
            {Math.round(zoom * 100)}%
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.1).toFixed(2)))}
            aria-label="Zoom out"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </Button>
        </div>

        {/* Contextual Controls for Selected Table */}
        {selectedTable && (
          <div className="flex flex-wrap items-center gap-2 border-l border-border pl-3 text-xs">
            <span className="font-semibold text-foreground">
              {selectedTable.table_number}
            </span>
            <select
              aria-label="Table shape"
              value={selectedTable.shape}
              onChange={(e) => {
                const nextShape = e.target.value as TableShapeValue;
                const meta = TABLE_SHAPE_OPTIONS.find(
                  (s) => s.value === nextShape
                );
                updateSelectedTable({
                  shape: nextShape,
                  width: meta?.defaultWidth ?? selectedTable.width,
                  height: meta?.defaultHeight ?? selectedTable.height,
                });
              }}
              className="h-8 rounded-md border border-border bg-background px-2 text-xs"
            >
              {TABLE_SHAPE_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                updateSelectedTable({
                  rotation: (selectedTable.rotation + 45) % 360,
                })
              }
              title="Rotate +45Â°"
            >
              <RotateCw className="h-3.5 w-3.5" />
              {selectedTable.rotation}Â°
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                updateSelectedTable({
                  width: Math.min(320, selectedTable.width + 16),
                  height: Math.min(260, selectedTable.height + 12),
                })
              }
              title="Increase size"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                updateSelectedTable({
                  width: Math.max(60, selectedTable.width - 16),
                  height: Math.max(60, selectedTable.height - 12),
                })
              }
              title="Decrease size"
            >
              <Minimize2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}

        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleResetLayout}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </Button>
          <Button
            type="button"
            size="sm"
            loading={isSaving}
            onClick={() => void handleSaveLayout()}
            className="bg-[#E62E4D] text-white hover:bg-[#D12240]"
          >
            <Save className="h-3.5 w-3.5" />
            Save Layout
          </Button>
        </div>
      </div>

      {/* Interactive Grid Canvas */}
      <div
        onPointerDown={handlePointerDownCanvas}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className={cn(
          "relative h-[540px] w-full overflow-hidden rounded-xl border border-border bg-surface shadow-inner select-none",
          panMode ? "cursor-grab active:cursor-grabbing" : "cursor-default"
        )}
        style={{
          backgroundImage:
            "radial-gradient(circle, rgba(100,116,139,0.22) 1px, transparent 1px)",
          backgroundSize: "20px 20px",
        }}
      >
        <div
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: "top left",
          }}
          className="relative h-full w-full"
        >
          {visibleTables.map((table) => {
            const statusMeta = TABLE_STATUS_META[table.status];
            const isSelected = table.id === selectedTableId;
            const secName =
              sections.find((s) => s.id === table.section_id)?.name ?? "";

            return (
              <div
                key={table.id}
                onPointerDown={(e) => handlePointerDownTable(e, table)}
                style={{
                  left: table.pos_x,
                  top: table.pos_y,
                  width: table.width,
                  height: table.height,
                  transform: `rotate(${table.rotation}deg)`,
                }}
                className={cn(
                  "absolute flex flex-col items-center justify-center border-2 bg-surface p-2 text-center shadow-xs transition-shadow",
                  !panMode && "cursor-move",
                  table.shape === "circle" ? "rounded-full" : "rounded-xl",
                  statusMeta.cardBorder,
                  isSelected && "ring-2 ring-[#E62E4D] ring-offset-2"
                )}
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className={cn(
                      "h-2 w-2 rounded-full",
                      statusMeta.dotClass
                    )}
                  />
                  <span className="text-xs font-bold text-foreground">
                    {table.table_number}
                  </span>
                </div>
                <span className="mt-0.5 text-[10px] text-muted-foreground">
                  {table.capacity} seats
                </span>
                {secName && (
                  <span className="max-w-full truncate text-[9px] text-muted-foreground/80">
                    {secName}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
