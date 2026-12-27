"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Power,
  RotateCcw,
  Search,
  Store,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
  const [searchDraft, setSearchDraft] = React.useState<{
    source: string;
    value: string;
  } | null>(null);
  const search =
    searchDraft && searchDraft.source === initialQuery
      ? searchDraft.value
      : initialQuery;
  const [statusFilter, setStatusFilter] = React.useState<string>("all");
  const [subFilter, setSubFilter] = React.useState<string>("all");
  const [page, setPage] = React.useState(1);

  const [selectedOrg, setSelectedOrg] =
    React.useState<AdminOrganisationRow | null>(null);
  const [confirmTarget, setConfirmTarget] = React.useState<{
    org: AdminOrganisationRow;
    nextStatus: "approved" | "suspended";
  } | null>(null);
  const [isUpdating, setIsUpdating] = React.useState(false);

  const hasActiveFilters =
    Boolean(search.trim()) || statusFilter !== "all" || subFilter !== "all";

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
      return matchesSearch && matchesStatus && matchesSub;
    });
  }, [organisations, search, statusFilter, subFilter]);

  const totalPages = Math.max(Math.ceil(filtered.length / PAGE_SIZE), 1);
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  function resetFilters() {
    setSearchDraft({ source: initialQuery, value: "" });
    setStatusFilter("all");
    setSubFilter("all");
    setPage(1);
    if (initialQuery) {
      router.push("/admin/restaurants");
    }
  }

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
      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={search}
            onChange={(e) => {
              setSearchDraft({ source: initialQuery, value: e.target.value });
              setPage(1);
            }}
            placeholder="Search by restaurant or owner..."
            className="h-9 pl-9 text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Select
            aria-label="Filter by approval status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 text-xs"
          >
            <option value="all">All Approval Statuses</option>
            <option value="approved">Approved</option>
            <option value="pending">Pending</option>
            <option value="rejected">Rejected</option>
            <option value="suspended">Suspended</option>
          </Select>

          <Select
            aria-label="Filter by subscription status"
            value={subFilter}
            onChange={(e) => {
              setSubFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 text-xs"
          >
            <option value="all">All Subscriptions</option>
            <option value="Active">Active</option>
            <option value="Pending Setup">Pending Setup</option>
          </Select>

          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={resetFilters}
              className="h-9 px-2.5 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No matching restaurants found"
          description="Try clearing your search or status filters."
          action={
            hasActiveFilters ? (
              <Button type="button" variant="outline" size="sm" onClick={resetFilters}>
                Reset filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Restaurant</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Owner</TableHead>
                <TableHead>Outlets</TableHead>
                <TableHead>Registered</TableHead>
                <TableHead>Subscription</TableHead>
                <TableHead>Approval</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginated.map((org) => (
                <TableRow key={org.id}>
                  <TableCell className="font-medium">
                    <div>{org.name}</div>
                    <div className="font-mono text-[11px] font-normal text-muted-foreground">
                      /{org.slug}
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {org.organisation_type === "hotel"
                      ? "Hotel Group"
                      : "Restaurant"}
                  </TableCell>
                  <TableCell>
                    <div>{org.ownerName}</div>
                    <div className="text-[11px] text-muted-foreground">
                      {org.ownerEmail}
                    </div>
                  </TableCell>
                  <TableCell className="font-mono tabular-nums">
                    {org.outletCount}
                  </TableCell>
                  <TableCell className="font-mono text-muted-foreground tabular-nums">
                    {new Date(org.created_at).toLocaleDateString("en-IN")}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        org.subscriptionStatus === "Active"
                          ? "success"
                          : "secondary"
                      }
                    >
                      {org.subscriptionStatus}
                    </Badge>
                  </TableCell>
                  <TableCell>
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
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedOrg(org)}
                        className="h-8 px-2.5 text-xs"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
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
                        <Power className="h-3.5 w-3.5" aria-hidden="true" />
                        {org.status === "approved" ? "Suspend" : "Activate"}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {/* Pagination */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3 text-xs text-muted-foreground">
            <span className="tabular-nums">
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
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Prev
              </Button>
              <span className="px-2 font-mono text-[11px] tabular-nums">
                {currentPage} / {totalPages}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="h-8"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </TableContainer>
      )}

      {/* Details & Outlets Dialog */}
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
              <div className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-muted/40 p-4 sm:grid-cols-2">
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
                  <Store className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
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
                        className="flex items-center justify-between rounded-lg border border-border bg-background px-3 py-2"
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

      {/* Reusable Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(confirmTarget)}
        onOpenChange={(open) => !open && setConfirmTarget(null)}
        title={
          confirmTarget?.nextStatus === "suspended"
            ? "Suspend Organisation"
            : "Activate Organisation"
        }
        description={
          confirmTarget?.nextStatus === "suspended"
            ? `Suspending ${confirmTarget.org.name} will restrict their operational dashboard access and log this action in the audit trail.`
            : `Activating ${confirmTarget?.org.name} will restore their approved workspace access.`
        }
        variant={
          confirmTarget?.nextStatus === "suspended" ? "destructive" : "default"
        }
        confirmLabel={
          confirmTarget?.nextStatus === "suspended" ? "Suspend" : "Activate"
        }
        loading={isUpdating}
        onConfirm={handleConfirmStatus}
      />
    </div>
  );
}
