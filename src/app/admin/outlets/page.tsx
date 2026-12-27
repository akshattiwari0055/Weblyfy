import type { Metadata } from "next";
import { Store } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { getAdminOutlets } from "@/services/admin-service";

export const metadata: Metadata = {
  title: "Outlets",
};

export default async function AdminOutletsPage() {
  const outlets = await getAdminOutlets();

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Platform Outlets
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          All restaurant outlets across independent venues and hotel groups.
        </p>
      </div>

      {outlets.length === 0 ? (
        <EmptyState
          icon={Store}
          title="No outlets registered yet"
          description="Outlets created by approved organisations will appear here."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-muted/50 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Outlet</th>
                  <th className="px-4 py-3">Organisation</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Timezone</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {outlets.map((o) => (
                  <tr key={o.id} className="hover:bg-muted/40">
                    <td className="px-4 py-3.5 font-medium text-foreground">
                      <div>{o.name}</div>
                      <div className="font-mono text-[11px] text-muted-foreground">
                        /{o.slug}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-foreground">
                      {o.organisation?.name ?? "Unknown"}
                    </td>
                    <td className="px-4 py-3.5 text-muted-foreground">
                      {[o.city, o.state, o.country].filter(Boolean).join(", ") ||
                        "—"}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-muted-foreground">
                      {o.timezone}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge
                        variant={
                          o.status === "active"
                            ? "success"
                            : o.status === "setup"
                            ? "warning"
                            : "secondary"
                        }
                      >
                        {o.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
