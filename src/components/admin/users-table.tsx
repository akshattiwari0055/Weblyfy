"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Eye, Search, ShieldAlert, UserCheck, Users } from "lucide-react";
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
import { ROLE_LABELS } from "@/constants/roles";
import type { AdminUserRow } from "@/services/admin-service";
import { updateUserAccountStatusAction } from "@/services/admin-actions";

interface UsersTableProps {
  users: AdminUserRow[];
}

export function UsersTable({ users }: UsersTableProps) {
  const router = useRouter();
  const [search, setSearch] = React.useState("");
  const [roleFilter, setRoleFilter] = React.useState("all");
  const [selectedUser, setSelectedUser] = React.useState<AdminUserRow | null>(
    null
  );
  const [confirmTarget, setConfirmTarget] = React.useState<{
    user: AdminUserRow;
    nextStatus: "active" | "suspended";
  } | null>(null);
  const [isUpdating, setIsUpdating] = React.useState(false);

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
      <div className="flex flex-col gap-3 rounded-xl border border-[#263244] bg-[#111827] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by user name or email..."
            className="h-9 w-full rounded-lg border border-[#263244] bg-[#0B0F19] pl-9 pr-3 text-xs text-[#F8FAFC] placeholder:text-[#94A3B8] focus:border-[#60A5FA] focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter by role"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="h-9 rounded-lg border border-[#263244] bg-[#0B0F19] px-3 text-xs text-[#F8FAFC] focus:border-[#60A5FA] focus:outline-none"
        >
          <option value="all">All Roles</option>
          {Object.entries(ROLE_LABELS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No matching users found"
          description="Try adjusting your search query or role filter."
          className="border-[#263244] bg-[#111827] text-[#F8FAFC]"
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#263244] bg-[#111827]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#263244] bg-[#182131] text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Primary Role</th>
                  <th className="px-4 py-3">Organisation(s)</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Registered</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#263244]">
                {filtered.map((user) => {
                  const primaryRole = user.isPlatformAdmin
                    ? "Platform Super Admin"
                    : user.memberships[0]
                    ? ROLE_LABELS[user.memberships[0].role]
                    : "Unaffiliated";

                  return (
                    <tr
                      key={user.id}
                      className="transition-colors hover:bg-[#182131]/50"
                    >
                      <td className="px-4 py-3.5">
                        <div className="font-medium text-[#F8FAFC]">
                          {user.full_name}
                        </div>
                        <div className="text-[11px] text-[#94A3B8]">
                          {user.email}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge
                          variant={
                            user.isPlatformAdmin ? "default" : "secondary"
                          }
                        >
                          {primaryRole}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-[#94A3B8]">
                        {user.memberships.length === 0
                          ? "None"
                          : user.memberships
                              .map((m) => m.organisation_name)
                              .join(", ")}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge
                          variant={
                            user.account_status === "active"
                              ? "success"
                              : "destructive"
                          }
                        >
                          {user.account_status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[#94A3B8]">
                        {new Date(user.created_at).toLocaleDateString("en-IN")}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setSelectedUser(user)}
                            className="h-8 px-2.5 text-xs text-[#94A3B8] hover:bg-[#182131] hover:text-[#F8FAFC]"
                          >
                            <Eye className="h-3.5 w-3.5" />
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
                              className="h-8 px-2.5 text-xs text-[#94A3B8] hover:bg-[#182131] hover:text-[#F8FAFC]"
                            >
                              {user.account_status === "active" ? (
                                <>
                                  <ShieldAlert className="h-3.5 w-3.5" />
                                  Suspend
                                </>
                              ) : (
                                <>
                                  <UserCheck className="h-3.5 w-3.5" />
                                  Reactivate
                                </>
                              )}
                            </Button>
                          )}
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

      {/* User Profile & Memberships Modal */}
      <Dialog
        open={Boolean(selectedUser)}
        onOpenChange={(open) => !open && setSelectedUser(null)}
      >
        <DialogContent className="border-[#263244] bg-[#111827] text-[#F8FAFC] max-w-lg">
          <DialogHeader>
            <DialogTitle>{selectedUser?.full_name}</DialogTitle>
            <DialogDescription className="text-[#94A3B8]">
              {selectedUser?.email}
            </DialogDescription>
          </DialogHeader>

          {selectedUser && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#263244] bg-[#182131] p-4">
                <div>
                  <p className="text-[#94A3B8]">Account Status</p>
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
                  <p className="text-[#94A3B8]">Phone</p>
                  <p className="mt-1 font-medium text-[#F8FAFC]">
                    {selectedUser.phone || "Not provided"}
                  </p>
                </div>
              </div>

              <div>
                <h4 className="mb-2 font-semibold text-[#F8FAFC]">
                  Organisation Memberships ({selectedUser.memberships.length})
                </h4>
                {selectedUser.memberships.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-[#263244] p-4 text-center text-[#94A3B8]">
                    No organisation memberships assigned.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {selectedUser.memberships.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between rounded-lg border border-[#263244] bg-[#0B0F19] px-3 py-2"
                      >
                        <div>
                          <p className="font-medium text-[#F8FAFC]">
                            {m.organisation_name}
                          </p>
                          <p className="text-[11px] text-[#94A3B8]">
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

      {/* Suspend / Reactivate Confirmation */}
      <Dialog
        open={Boolean(confirmTarget)}
        onOpenChange={(open) => !open && setConfirmTarget(null)}
      >
        <DialogContent className="border-[#263244] bg-[#111827] text-[#F8FAFC]">
          <DialogHeader>
            <DialogTitle>
              {confirmTarget?.nextStatus === "suspended"
                ? "Suspend User Account"
                : "Reactivate User Account"}
            </DialogTitle>
            <DialogDescription className="text-[#94A3B8]">
              {confirmTarget?.nextStatus === "suspended"
                ? `Suspending ${confirmTarget.user.email} updates their account_status to suspended and logs the action.`
                : `Reactivating ${confirmTarget?.user.email} restores their active account status.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmTarget(null)}
              className="border-[#263244] bg-[#0B0F19] text-[#F8FAFC]"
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
