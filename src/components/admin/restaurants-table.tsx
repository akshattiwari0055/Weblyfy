"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Power,
  Search,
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
import { updateOrganisationStatusAction } from "@/services/admin-actions";
import type { AdminOrganisationRow } from "@/services/admin-service";

interface RestaurantsTableProps {
  organisations: AdminOrganisationRow[];
  initialQuery?: string;
}

const PAGE_SIZE = 10;

export function RestaurantsTable({
  organisations,
  initialQuery = "",
}: RestaurantsTableProps) {
  const router = useRouter();
  const [search, setSearch] = React.useState(initialQuery);
  const [statusFilter, setStatusFilter] = React.useState<string>("all");
  const [subFilter, setSubFilter] = React.useState<string>("all");
  const [modeFilter, setModeFilter] = React.useState<string>("all");
  const [page, setPage] = React.useState(1);

  const [selectedOrg, setSelectedOrg] =
    React.useState<AdminOrganisationRow | null>(null);
  const [confirmTarget, setConfirmTarget] = React.useState<{
    org: AdminOrganisationRow;
    nextStatus: "approved" | "suspended";
  } | null>(null);
  const [isUpdating, setIsUpdating] = React.useState(false);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return organisations.filter((org) => {
      const matchesSearch =
        !q ||
        org.name.toLowerCase().includes(q) ||
        org.ownerName.toLowerCase().includes(q) ||
        org.ownerEmail.toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === "all" || org.status === statusFilter;
      const matchesSub =
        subFilter === "all" || org.subscriptionStatus === subFilter;
      const matchesMode =
        modeFilter === "all" || org.business_mode === modeFilter;
      return matchesSearch && matchesStatus && matchesSub && matchesMode;
    });
  }, [organisations, search, statusFilter, subFilter, modeFilter]);

  const totalPages = Math.max(Math.ceil(filtered.length / PAGE_SIZE), 1);
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  async function handleConfirmStatus() {
    if (!confirmTarget) return;
    setIsUpdating(true);
    const res = await updateOrganisationStatusAction({
      organisationId: confirmTarget.org.id,
      status: confirmTarget.nextStatus,
    });
    setIsUpdating(false);

    if (res.error) {
      toast.error(res.error);
      return;
    }

    toast.success(
      `${confirmTarget.org.name} is now ${
        confirmTarget.nextStatus === "approved" ? "active" : "suspended"
      }.`
    );
    setConfirmTarget(null);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by restaurant or owner..."
            className="h-9 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter by approval status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-lg border border-border bg-background px-3 text-xs text-foreground focus:border-accent focus:outline-none"
          >
            <option value="all">All Approval Statuses</option>
            <option value="approved">Approved</option>
            <option value="pending">Pending</option>
            <option value="rejected">Rejected</option>
            <option value="suspended">Suspended</option>
          </select>

          <select
            aria-label="Filter by business mode"
            value={modeFilter}
            onChange={(e) => {
              setModeFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-lg border border-border bg-background px-3 text-xs text-foreground focus:border-accent focus:outline-none"
          >
            <option value="all">All Modes (Lite &amp; Pro)</option>
            <option value="lite">Weblyfy Lite</option>
            <option value="pro">Weblyfy Pro</option>
          </select>

          <select
            aria-label="Filter by subscription status"
            value={subFilter}
            onChange={(e) => {
              setSubFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-lg border border-border bg-background px-3 text-xs text-foreground focus:border-accent focus:outline-none"
          >
            <option value="all">All Subscriptions</option>
            <option value="Active">Active</option>
            <option value="Pending Setup">Pending Setup</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No matching restaurants found"
          description="Try clearing your search or status filters."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-muted/50 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Restaurant</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Owner</th>
                  <th className="px-4 py-3">Outlets</th>
                  <th className="px-4 py-3">Registered</th>
                  <th className="px-4 py-3">Subscription</th>
                  <th className="px-4 py-3">Approval</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {paginated.map((org) => (
                  <tr key={org.id} className="transition-colors hover:bg-muted/40">
                    <td className="px-4 py-3.5 font-medium text-foreground">
                      <div className="flex items-center gap-2">
                        <span>{org.name}</span>
                        <Badge variant="outline" className="text-[10px] uppercase">
                          {org.business_mode}
                        </Badge>
                      </div>
                      <div className="font-mono text-[11px] text-muted-foreground">
                        /{org.slug} • {org.business_type.replace(/_/g, " ")}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-muted-foreground">
                      {org.organisation_type === "hotel"
                        ? "Hotel Group"
                        : "Restaurant"}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="text-foreground">{org.ownerName}</div>
                      <div className="text-[11px] text-muted-foreground">
                        {org.ownerEmail}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-foreground">
                      {org.outletCount}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-muted-foreground">
                      {new Date(org.created_at).toLocaleDateString("en-IN")}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge
                        variant={
                          org.subscriptionStatus === "Active"
                            ? "success"
                            : "secondary"
                        }
                      >
                        {org.subscriptionStatus}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge
                        variant={
                          org.status === "approved"
                            ? "success"
                            : org.status === "pending"
                            ? "warning"
                            : "destructive"
                        }
                      >
                        {org.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedOrg(org)}
                          className="h-8 px-2.5 text-xs"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Details
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            setConfirmTarget({
                              org,
                              nextStatus:
                                org.status === "approved"
                                  ? "suspended"
                                  : "approved",
                            })
                          }
                          className="h-8 px-2.5 text-xs"
                        >
                          <Power className="h-3.5 w-3.5" />
                          {org.status === "approved" ? "Suspend" : "Activate"}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted-foreground">
            <span>
              Showing {(currentPage - 1) * PAGE_SIZE + 1}–
              {Math.min(currentPage * PAGE_SIZE, filtered.length)} of{" "}
              {filtered.length}
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="h-8"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="h-8"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </div>
      )}

      <Dialog
        open={Boolean(selectedOrg)}
        onOpenChange={(open) => !open && setSelectedOrg(null)}
      >
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{selectedOrg?.name}</DialogTitle>
            <DialogDescription>
              Organisation details and associated restaurant outlets.
            </DialogDescription>
          </DialogHeader>

          {selectedOrg && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-muted/40 p-4">
                <div>
                  <p className="text-muted-foreground">Owner</p>
                  <p className="mt-1 font-medium text-foreground">
                    {selectedOrg.ownerName}
                  </p>
                  <p className="text-muted-foreground">
                    {selectedOrg.ownerEmail}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Status &amp; Type</p>
                  <p className="mt-1 font-medium text-foreground">
                    {selectedOrg.organisation_type === "hotel"
                      ? "Hotel Group"
                      : "Independent Restaurant"}
                  </p>
                  <Badge className="mt-1" variant="secondary">
                    {selectedOrg.status}
                  </Badge>
                </div>
              </div>

              <div>
                <h4 className="mb-2 flex items-center gap-1.5 font-semibold text-foreground">
                  <Store className="h-3.5 w-3.5 text-accent" />
                  Associated Outlets ({selectedOrg.outlets.length})
                </h4>
                {selectedOrg.outlets.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-border p-4 text-center text-muted-foreground">
                    No outlets created under this organisation yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {selectedOrg.outlets.map((outlet) => (
                      <div
                        key={outlet.id}
                        className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3 py-2"
                      >
                        <div>
                          <p className="font-medium text-foreground">
                            {outlet.name}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {[outlet.city, outlet.state, outlet.country]
                              .filter(Boolean)
                              .join(", ") || outlet.timezone}
                          </p>
                        </div>
                        <Badge variant="secondary">{outlet.status}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(confirmTarget)}
        onOpenChange={(open) => !open && setConfirmTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {confirmTarget?.nextStatus === "suspended"
                ? "Suspend Organisation"
                : "Activate Organisation"}
            </DialogTitle>
            <DialogDescription>
              {confirmTarget?.nextStatus === "suspended"
                ? `Suspending ${confirmTarget.org.name} will restrict their operational dashboard access and log this action in the audit trail.`
                : `Activating ${confirmTarget?.org.name} will restore their approved workspace access.`}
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
                confirmTarget?.nextStatus === "suspended"
                  ? "destructive"
                  : "default"
              }
              loading={isUpdating}
              onClick={handleConfirmStatus}
            >
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
