import type { Metadata } from "next";
import { Activity } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { getAdminActivityLogs } from "@/services/admin-service";

export const metadata: Metadata = {
  title: "Activity Logs",
};

export default async function AdminActivityPage() {
  const logs = await getAdminActivityLogs();

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#F8FAFC]">
          Platform Activity Logs
        </h1>
        <p className="mt-1 text-sm text-[#94A3B8]">
          Immutable server-side audit trail of administrative and onboarding
          events.
        </p>
      </div>

      {logs.length === 0 ? (
        <EmptyState
          icon={Activity}
          title="No audit events recorded yet"
          description="Events such as restaurant registrations, application reviews, user suspensions, and settings updates will appear here."
          className="border-[#263244] bg-[#111827] text-[#F8FAFC]"
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#263244] bg-[#111827]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#263244] bg-[#182131] text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                <tr>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Actor</th>
                  <th className="px-4 py-3">Target</th>
                  <th className="px-4 py-3">Metadata</th>
                  <th className="px-4 py-3 text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#263244]">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#182131]/50">
                    <td className="px-4 py-3.5">
                      <Badge variant="default">{log.action}</Badge>
                    </td>
                    <td className="px-4 py-3.5 text-[#F8FAFC]">
                      {log.actor_email}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-[#F8FAFC]">
                        {log.target_label || "—"}
                      </div>
                      <div className="font-mono text-[11px] text-[#94A3B8]">
                        {log.target_type}
                        {log.target_id ? ` · ${log.target_id.slice(0, 8)}` : ""}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[11px] text-[#94A3B8]">
                      {Object.keys(log.metadata ?? {}).length > 0
                        ? JSON.stringify(log.metadata)
                        : "—"}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-[#94A3B8]">
                      {new Date(log.created_at).toLocaleString("en-IN")}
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
