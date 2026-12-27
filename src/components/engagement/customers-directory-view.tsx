"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download, Plus, Search, Upload, Users } from "lucide-react";
import { toast } from "sonner";
import type { CustomerRecord } from "@/constants/engagement";
import { formatMoney } from "@/constants/ordering";
import { createCustomerAction } from "@/services/engagement-actions";
import type { RestaurantOutlet } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function CustomersDirectoryView({
  customers,
  outlets,
}: {
  customers: CustomerRecord[];
  outlets: RestaurantOutlet[];
}) {
  const router = useRouter();
  const [search, setSearch] = React.useState("");
  const [typeFilter, setTypeFilter] = React.useState<
    "all" | "new" | "repeat"
  >("all");
  const [addOpen, setAddOpen] = React.useState(false);

  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [marketingConsent, setMarketingConsent] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (typeFilter === "new" && c.total_orders > 1) return false;
      if (typeFilter === "repeat" && c.total_orders < 2) return false;
      if (q) {
        const hay = `${c.full_name} ${c.email ?? ""} ${c.phone ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [customers, search, typeFilter]);

  function exportCsv() {
    const header = "Name,Email,Phone,Orders,Spend,LoyaltyPoints,Consent\n";
    const body = filtered
      .map((c) =>
        [
          `"${c.full_name}"`,
          c.email ?? "",
          c.phone ?? "",
          c.total_orders,
          c.total_spend,
          c.loyalty_points ?? 0,
          c.marketing_consent,
        ].join(",")
      )
      .join("\n");
    const blob = new Blob([header + body], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "weblyfy-customers.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await createCustomerAction({
      fullName,
      email,
      phone,
      marketingConsent,
      preferredOutletId: outlets[0]?.id ?? null,
    });
    setSaving(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Customer added to CRM.");
    setAddOpen(false);
    setFullName("");
    setEmail("");
    setPhone("");
    router.refresh();
  }

  const repeatCount = customers.filter((c) => c.total_orders >= 2).length;
  const repeatRate =
    customers.length > 0
      ? Math.round((repeatCount / customers.length) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Customer CRM</h1>
          <p className="text-sm text-muted-foreground">
            Centralized tenant-scoped customer directory, segments, and consent
            tracking.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/customers/segments">Segments</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/customers/import">
              <Upload className="mr-1.5 h-3.5 w-3.5" />
              Import
            </Link>
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={exportCsv}>
            <Download className="mr-1.5 h-3.5 w-3.5" />
            Export
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => setAddOpen(true)}
            className="bg-[#E62E4D] text-white hover:bg-[#D12240]"
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Add Customer
          </Button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs text-muted-foreground">Total Customers</p>
          <p className="mt-1 text-2xl font-bold font-mono">{customers.length}</p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs text-muted-foreground">Repeat Customers</p>
          <p className="mt-1 text-2xl font-bold font-mono">{repeatCount}</p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs text-muted-foreground">Repeat Rate</p>
          <p className="mt-1 text-2xl font-bold font-mono">{repeatRate}%</p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs text-muted-foreground">Opted-in Marketing</p>
          <p className="mt-1 text-2xl font-bold font-mono">
            {customers.filter((c) => c.marketing_consent).length}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-surface p-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, or phone..."
            className="h-8 pl-8 text-xs"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) =>
            setTypeFilter(e.target.value as "all" | "new" | "repeat")
          }
          className="h-8 rounded-lg border border-border bg-background px-2.5 text-xs"
        >
          <option value="all">All Customers</option>
          <option value="new">First-Time Visitors</option>
          <option value="repeat">Repeat Visitors</option>
        </select>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-12 text-center space-y-2">
          <Users className="mx-auto h-10 w-10 text-muted-foreground" />
          <p className="text-sm font-medium">No customers found</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Orders</th>
                <th className="px-4 py-3">Total Spend</th>
                <th className="px-4 py-3">Loyalty</th>
                <th className="px-4 py-3">Consent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((c) => (
                <tr key={c.id} className="hover:bg-muted/20">
                  <td className="px-4 py-3 font-semibold">
                    <Link
                      href={`/dashboard/customers/${c.id}`}
                      className="hover:text-[#E62E4D]"
                    >
                      {c.full_name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    <p>{c.phone || "-"}</p>
                    <p>{c.email || ""}</p>
                  </td>
                  <td className="px-4 py-3 font-mono">{c.total_orders}</td>
                  <td className="px-4 py-3 font-mono">
                    {formatMoney(c.total_spend)}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <span className="font-mono font-bold">
                      {c.loyalty_points ?? 0} pts
                    </span>
                    {c.tier_name && (
                      <Badge variant="outline" className="ml-1.5 text-[10px]">
                        {c.tier_name}
                      </Badge>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="outline" className="text-[11px]">
                      {c.marketing_consent ? "Opted In" : "No"}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Customer</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAdd} className="space-y-3">
            <div className="space-y-1">
              <Label className="text-xs">Full Name *</Label>
              <Input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Email</Label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Phone</Label>
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={marketingConsent}
                onChange={(e) => setMarketingConsent(e.target.checked)}
              />
              <span>Customer opted into promotional messages</span>
            </label>
            <Button
              type="submit"
              disabled={saving}
              className="w-full bg-[#E62E4D] text-white hover:bg-[#D12240]"
            >
              Save Customer
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
