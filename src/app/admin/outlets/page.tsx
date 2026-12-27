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
        <h1 className="text-2xl font-semibold tracking-tight text-[#F8FAFC]">
          Platform Outlets
        </h1>
        <p className="mt-1 text-sm text-[#94A3B8]">
          All restaurant outlets across independent venues and hotel groups.
        </p>
      </div>

      {outlets.length === 0 ? (
        <EmptyState
          icon={Store}
          title="No outlets registered yet"
          description="Outlets created by approved organisations will appear here."
          className="border-[#263244] bg-[#111827] text-[#F8FAFC]"
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#263244] bg-[#111827]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#263244] bg-[#182131] text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                <tr>
                  <th className="px-4 py-3">Outlet</th>
                  <th className="px-4 py-3">Organisation</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Timezone</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#263244]">
                {outlets.map((o) => (
                  <tr key={o.id} className="hover:bg-[#182131]/50">
                    <td className="px-4 py-3.5 font-medium text-[#F8FAFC]">
                      <div>{o.name}</div>
                      <div className="font-mono text-[11px] text-[#94A3B8]">
                        /{o.slug}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-[#F8FAFC]">
                      {o.organisation?.name ?? "Unknown"}
                    </td>
                    <td className="px-4 py-3.5 text-[#94A3B8]">
                      {[o.city, o.state, o.country].filter(Boolean).join(", ") ||
                        "—"}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[#94A3B8]">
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
