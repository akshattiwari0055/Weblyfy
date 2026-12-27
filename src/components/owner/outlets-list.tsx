"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  MapPin,
  Phone,
  Plus,
  Power,
  Search,
  Settings2,
  Store,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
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
import { toggleOutletStatusAction } from "@/services/owner-actions";
import type { RestaurantOutlet } from "@/types/database";

interface OutletsListProps {
  outlets: RestaurantOutlet[];
  initialQuery?: string;
}

export function OutletsList({ outlets, initialQuery = "" }: OutletsListProps) {
  const router = useRouter();
  const [search, setSearch] = React.useState(initialQuery);
  const [confirmTarget, setConfirmTarget] = React.useState<{
    outlet: RestaurantOutlet;
    nextStatus: "active" | "inactive";
  } | null>(null);
  const [isUpdating, setIsUpdating] = React.useState(false);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return outlets;
    return outlets.filter(
      (o) =>
        o.name.toLowerCase().includes(q) ||
        (o.city ?? "").toLowerCase().includes(q) ||
        (o.outlet_type ?? "").toLowerCase().includes(q)
    );
  }, [outlets, search]);

  async function handleConfirmToggle() {
    if (!confirmTarget) return;
    setIsUpdating(true);
    const res = await toggleOutletStatusAction(
      confirmTarget.outlet.id,
      confirmTarget.nextStatus
    );
    setIsUpdating(false);

    if (res.error) {
      toast.error(res.error);
      return;
    }

    toast.success(
      `${confirmTarget.outlet.name} is now ${confirmTarget.nextStatus}.`
    );
    setConfirmTarget(null);
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search outlets by name, type, or city..."
            className="h-9 w-full rounded-lg border border-border bg-surface pl-9 pr-3 text-xs focus:border-[#E62E4D] focus:outline-none"
          />
        </div>

        <Button
          asChild
          size="sm"
          className="bg-[#E62E4D] text-white hover:bg-[#D12240]"
        >
          <Link href="/dashboard/outlets/new">
            <Plus className="h-4 w-4" />
            Add Outlet
          </Link>
        </Button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Store}
          title="No outlets found"
          description="Add a restaurant or hotel dining outlet to configure hours, preferences, and branding."
          action={
            <Button asChild className="bg-[#E62E4D] text-white">
              <Link href="/dashboard/outlets/new">
                <Plus className="h-4 w-4" />
                Add Outlet
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((outlet) => (
            <div
              key={outlet.id}
              className="flex flex-col justify-between rounded-xl border border-border bg-surface p-5 shadow-2xs"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-foreground">
                      {outlet.name}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      {outlet.outlet_type || "Fine Dining"}
                    </p>
                  </div>
                  <Badge
                    variant={
                      outlet.status === "active"
                        ? "success"
                        : outlet.status === "setup"
                        ? "warning"
                        : "secondary"
                    }
                  >
                    {outlet.status}
                  </Badge>
                </div>

                <div className="mt-4 space-y-1.5 text-xs text-muted-foreground">
                  <p className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">
                      {[outlet.address, outlet.city]
                        .filter(Boolean)
                        .join(", ") || "No address"}
                    </span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 shrink-0" />
                    <span>{outlet.phone || "No phone"}</span>
                  </p>
                  <p className="flex items-center justify-between pt-1">
                    <span>{outlet.table_count ?? 0} tables</span>
                    <span className="font-mono text-[11px]">
                      {new Date(outlet.created_at).toLocaleDateString("en-IN")}
                    </span>
                  </p>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between gap-2 border-t border-border pt-3.5">
                <Button asChild variant="outline" size="sm" className="flex-1">
                  <Link href={`/dashboard/outlets/${outlet.id}`}>
                    <Settings2 className="h-3.5 w-3.5" />
                    Manage
                  </Link>
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    setConfirmTarget({
                      outlet,
                      nextStatus:
                        outlet.status === "active" ? "inactive" : "active",
                    })
                  }
                >
                  <Power className="h-3.5 w-3.5" />
                  {outlet.status === "active" ? "Deactivate" : "Activate"}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog
        open={Boolean(confirmTarget)}
        onOpenChange={(open) => !open && setConfirmTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {confirmTarget?.nextStatus === "inactive"
                ? "Deactivate Outlet"
                : "Activate Outlet"}
            </DialogTitle>
            <DialogDescription>
              {confirmTarget?.nextStatus === "inactive"
                ? `Deactivating ${confirmTarget.outlet.name} marks it inactive for operations.`
                : `Activating ${confirmTarget?.outlet.name} restores active operational status.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant={
                confirmTarget?.nextStatus === "inactive"
                  ? "destructive"
                  : "default"
              }
              loading={isUpdating}
              onClick={handleConfirmToggle}
            >
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
