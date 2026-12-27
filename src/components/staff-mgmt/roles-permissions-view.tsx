"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus, Shield } from "lucide-react";
import { toast } from "sonner";
import { ROLE_LABELS, ROLE_PERMISSIONS } from "@/constants/roles";
import {
  PERMISSION_GROUPS,
  type CustomRoleRow,
} from "@/constants/staff";
import { saveCustomRoleAction } from "@/services/staff-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function RolesPermissionsView({
  customRoles,
}: {
  customRoles: CustomRoleRow[];
}) {
  const router = useRouter();
  const [name, setName] = React.useState("");
  const [baseRole, setBaseRole] = React.useState<
    "restaurant_manager" | "kitchen_staff" | "waiter" | "cashier"
  >("waiter");
  const [selectedPerms, setSelectedPerms] = React.useState<string[]>([
    "Dashboard",
    "Floor Operations",
  ]);
  const [saving, setSaving] = React.useState(false);

  function togglePerm(p: string) {
    setSelectedPerms((prev) =>
      prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]
    );
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await saveCustomRoleAction({
      name,
      baseRole,
      permissions: selectedPerms,
    });
    setSaving(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Custom role saved.");
    setName("");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard/staff">
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Staff
          </Link>
        </Button>
        <div>
          <h1 className="text-xl font-bold">Roles &amp; Permissions</h1>
          <p className="text-xs text-muted-foreground">
            Canonical RBAC roles and organisation custom roles.
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-surface p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-[#E62E4D]" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
              Built-in Platform Roles
            </h2>
          </div>
          <div className="space-y-3">
            {(
              [
                "restaurant_owner",
                "restaurant_manager",
                "waiter",
                "kitchen_staff",
                "cashier",
              ] as const
            ).map((r) => (
              <div
                key={r}
                className="rounded-xl border border-border p-3.5 space-y-1.5"
              >
                <p className="text-sm font-semibold">{ROLE_LABELS[r]}</p>
                <div className="flex flex-wrap gap-1">
                  {ROLE_PERMISSIONS[r].map((perm) => (
                    <Badge
                      key={perm}
                      variant="secondary"
                      className="text-[10px] font-mono"
                    >
                      {perm}
                    </Badge>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-surface p-5 space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
            Create Custom Role
          </h2>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Role Name *</Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="E.g. Floor Supervisor"
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>Base Access Level</Label>
                <select
                  value={baseRole}
                  onChange={(e) =>
                    setBaseRole(e.target.value as typeof baseRole)
                  }
                  className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-sm"
                >
                  <option value="waiter">Waiter</option>
                  <option value="kitchen_staff">Kitchen Staff</option>
                  <option value="cashier">Cashier</option>
                  <option value="restaurant_manager">Manager</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Permission Groups</Label>
              <div className="grid grid-cols-2 gap-1.5 text-xs">
                {PERMISSION_GROUPS.map((grp) => (
                  <label
                    key={grp}
                    className="flex items-center gap-2 rounded-lg border border-border px-2.5 py-1.5 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedPerms.includes(grp)}
                      onChange={() => togglePerm(grp)}
                    />
                    <span>{grp}</span>
                  </label>
                ))}
              </div>
            </div>

            <Button
              type="submit"
              disabled={saving}
              className="bg-[#E62E4D] text-white hover:bg-[#D12240]"
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Save Custom Role
            </Button>
          </form>

          {customRoles.length > 0 && (
            <div className="space-y-2 border-t border-border pt-4">
              <h3 className="text-xs font-semibold uppercase text-muted-foreground">
                Saved Custom Roles
              </h3>
              {customRoles.map((cr) => (
                <div
                  key={cr.id}
                  className="rounded-xl border border-border p-3 text-xs space-y-1"
                >
                  <div className="flex justify-between">
                    <span className="font-semibold">{cr.name}</span>
                    <Badge variant="outline">
                      {ROLE_LABELS[cr.base_role]}
                    </Badge>
                  </div>
                  <p className="text-muted-foreground">
                    {cr.permissions.join(", ")}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
