"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  RotateCcw,
  Search,
  ShieldAlert,
  UserCheck,
  Users,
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
import { ROLE_LABELS } from "@/constants/roles";
import { updateUserAccountStatusAction } from "@/services/admin-actions";
import type { AdminUserRow } from "@/services/admin-service";

interface UsersTableProps {
  users: AdminUserRow[];
}

const PAGE_SIZE = 10;

export function UsersTable({ users }: UsersTableProps) {
  const router = useRouter();
  const [search, setSearch] = React.useState("");
  const [roleFilter, setRoleFilter] = React.useState("all");
  const [page, setPage] = React.useState(1);
  const [selectedUser, setSelectedUser] = React.useState<AdminUserRow | null>(
    null
  );
  const [confirmTarget, setConfirmTarget] = React.useState<{
    user: AdminUserRow;
    nextStatus: "active" | "suspended";
  } | null>(null);
  const [isUpdating, setIsUpdating] = React.useState(false);

  const hasActiveFilters = Boolean(search.trim()) || roleFilter !== "all";

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      const matchesSearch =
        !q ||
        u.full_name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q);
      const matchesRole =
        roleFilter === "all" ||
        (roleFilter === "platform_super_admin" && u.isPlatformAdmin) ||
        u.memberships.some((m) => m.role === roleFilter);
      return matchesSearch && matchesRole;
    });
  }, [users, search, roleFilter]);

  const totalPages = Math.max(Math.ceil(filtered.length / PAGE_SIZE), 1);
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  function resetFilters() {
    setSearch("");
    setRoleFilter("all");
    setPage(1);
  }

  async function handleConfirmStatus() {
    if (!confirmTarget) return;
    setIsUpdating(true);
    const res = await updateUserAccountStatusAction({
      userId: confirmTarget.user.id,
      accountStatus: confirmTarget.nextStatus,
    });
    setIsUpdating(false);

    if (res.error) {
      toast.error(res.error);
      return;
    }

    toast.success(
      `User ${confirmTarget.user.email} is now ${confirmTarget.nextStatus}.`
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
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by user name or email..."
            className="h-9 pl-9 text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Select
            aria-label="Filter by role"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 text-xs"
          >
            <option value="all">All Roles</option>
            {Object.entries(ROLE_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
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
          icon={Users}
          title="No matching users found"
          description="Try adjusting your search query or role filter."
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
                <TableHead>User</TableHead>
                <TableHead>Primary Role</TableHead>
                <TableHead>Organisation(s)</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Registered</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginated.map((user) => {
                const primaryRole = user.isPlatformAdmin
                  ? "Platform Super Admin"
                  : user.memberships[0]
                  ? ROLE_LABELS[user.memberships[0].role]
                  : "Unaffiliated";

                return (
                  <TableRow key={user.id}>
                    <TableCell>
                      <div className="font-medium">{user.full_name}</div>
                      <div className="text-[11px] text-muted-foreground">
                        {user.email}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={user.isPlatformAdmin ? "default" : "secondary"}
                      >
                        {primaryRole}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {user.memberships.length === 0
                        ? "None"
                        : user.memberships
                            .map((m) => m.organisation_name)
                            .join(", ")}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          user.account_status === "active"
                            ? "success"
                            : "destructive"
                        }
                      >
                        {user.account_status}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-muted-foreground tabular-nums">
                      {new Date(user.created_at).toLocaleDateString("en-IN")}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedUser(user)}
                          className="h-8 px-2.5 text-xs"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          Profile
                        </Button>
                        {!user.isPlatformAdmin && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              setConfirmTarget({
                                user,
                                nextStatus:
                                  user.account_status === "active"
                                    ? "suspended"
                                    : "active",
                              })
                            }
                            className="h-8 px-2.5 text-xs"
                          >
                            {user.account_status === "active" ? (
                              <>
                                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                                Suspend
                              </>
                            ) : (
                              <>
                                <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                Reactivate
                              </>
                            )}
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>

          {totalPages > 1 && (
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
          )}
        </TableContainer>
      )}

      {/* User Profile & Memberships Modal */}
      <Dialog
        open={Boolean(selectedUser)}
        onOpenChange={(open) => !open && setSelectedUser(null)}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{selectedUser?.full_name}</DialogTitle>
            <DialogDescription>{selectedUser?.email}</DialogDescription>
          </DialogHeader>

          {selectedUser && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-muted/40 p-4 sm:grid-cols-2">
                <div>
                  <p className="text-muted-foreground">Account Status</p>
                  <Badge
                    className="mt-1"
                    variant={
                      selectedUser.account_status === "active"
                        ? "success"
                        : "destructive"
                    }
                  >
                    {selectedUser.account_status}
                  </Badge>
                </div>
                <div>
                  <p className="text-muted-foreground">Phone</p>
                  <p className="mt-1 font-medium text-foreground">
                    {selectedUser.phone || "Not provided"}
                  </p>
                </div>
              </div>

              <div>
                <h4 className="mb-2 font-semibold text-foreground">
                  Organisation Memberships ({selectedUser.memberships.length})
                </h4>
                {selectedUser.memberships.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-border p-4 text-center text-muted-foreground">
                    No organisation memberships assigned.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {selectedUser.memberships.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between rounded-lg border border-border bg-background px-3 py-2"
                      >
                        <div>
                          <p className="font-medium text-foreground">
                            {m.organisation_name}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {ROLE_LABELS[m.role]}
                          </p>
                        </div>
                        <Badge variant="secondary">{m.status}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Reusable Suspend / Reactivate Confirmation */}
      <ConfirmDialog
        open={Boolean(confirmTarget)}
        onOpenChange={(open) => !open && setConfirmTarget(null)}
        title={
          confirmTarget?.nextStatus === "suspended"
            ? "Suspend User Account"
            : "Reactivate User Account"
        }
        description={
          confirmTarget?.nextStatus === "suspended"
            ? `Suspending ${confirmTarget.user.email} updates their account status to suspended and logs the action.`
            : `Reactivating ${confirmTarget?.user.email} restores their active account status.`
        }
        variant={
          confirmTarget?.nextStatus === "suspended" ? "destructive" : "default"
        }
        confirmLabel={
          confirmTarget?.nextStatus === "suspended" ? "Suspend" : "Reactivate"
        }
        loading={isUpdating}
        onConfirm={handleConfirmStatus}
      />
    </div>
  );
}
