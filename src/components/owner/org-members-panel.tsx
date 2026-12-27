"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { UserPlus, Users } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ROLE_LABELS } from "@/constants/roles";
import { addOrganisationMemberByEmailAction } from "@/services/owner-actions";
import type { OrgMemberRow } from "@/services/owner-service";
import type { InviteMemberInput } from "@/lib/validations/owner";

interface OrgMembersPanelProps {
  members: OrgMemberRow[];
  canManage: boolean;
}

export function OrgMembersPanel({ members, canManage }: OrgMembersPanelProps) {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [role, setRole] =
    React.useState<InviteMemberInput["role"]>("restaurant_manager");
  const [isAdding, setIsAdding] = React.useState(false);

  async function handleAddMember(e: React.FormEvent) {
    e.preventDefault();
    setIsAdding(true);
    const res = await addOrganisationMemberByEmailAction({ email, role });
    setIsAdding(false);

    if (res.error) {
      toast.error(res.error);
      return;
    }

    toast.success("Member added to organisation.");
    setEmail("");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {canManage && (
        <form
          onSubmit={handleAddMember}
          className="rounded-xl border border-border bg-surface p-6 shadow-2xs space-y-4"
        >
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <UserPlus className="h-4 w-4 text-[#E62E4D]" />
              Add Organisation Member
            </h2>
            <p className="text-xs text-muted-foreground">
              Assign an existing registered Weblyfy user to this organisation.
              Platform Super Admin privileges cannot be granted here.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
            <div className="space-y-1 sm:col-span-6">
              <Label htmlFor="memberEmail">User email</Label>
              <Input
                id="memberEmail"
                type="email"
                placeholder="manager@malabarhospitality.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="space-y-1 sm:col-span-4">
              <Label htmlFor="memberRole">Role</Label>
              <select
                id="memberRole"
                value={role}
                onChange={(e) =>
                  setRole(e.target.value as InviteMemberInput["role"])
                }
                className="flex h-10 w-full rounded-lg border border-input bg-surface px-3 text-sm"
              >
                <option value="restaurant_manager">Restaurant Manager</option>
                <option value="kitchen_staff">Kitchen Staff</option>
                <option value="waiter">Waiter</option>
                <option value="cashier">Cashier</option>
                <option value="restaurant_owner">Restaurant Owner</option>
                <option value="hotel_owner">Hotel Owner</option>
              </select>
            </div>

            <div className="flex items-end sm:col-span-2">
              <Button
                type="submit"
                loading={isAdding}
                className="w-full bg-[#E62E4D] text-white"
              >
                Add
              </Button>
            </div>
          </div>
        </form>
      )}

      {/* Members Table */}
      <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-2xs">
        <div className="flex items-center gap-2 border-b border-border px-5 py-4">
          <Users className="h-4 w-4 text-[#E62E4D]" />
          <h2 className="text-sm font-semibold">
            Organisation Members ({members.length})
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-muted/40 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-5 py-3">Name</th>
                <th className="px-5 py-3">Email</th>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {members.map((m) => (
                <tr key={m.id}>
                  <td className="px-5 py-3.5 font-medium text-foreground">
                    {m.profile?.full_name || "â€”"}
                  </td>
                  <td className="px-5 py-3.5 text-muted-foreground">
                    {m.profile?.email || "â€”"}
                  </td>
                  <td className="px-5 py-3.5">
                    <Badge variant="default">{ROLE_LABELS[m.role]}</Badge>
                  </td>
                  <td className="px-5 py-3.5">
                    <Badge
                      variant={
                        m.status === "active" ? "success" : "secondary"
                      }
                    >
                      {m.status}
                    </Badge>
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono text-muted-foreground">
                    {new Date(m.created_at).toLocaleDateString("en-IN")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
