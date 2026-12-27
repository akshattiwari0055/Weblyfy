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
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Platform Activity Logs
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Immutable server-side audit trail of administrative and onboarding
          events.
        </p>
      </div>

      {logs.length === 0 ? (
        <EmptyState
          icon={Activity}
          title="No audit events recorded yet"
          description="Events such as restaurant registrations, application reviews, user suspensions, and settings updates will appear here."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-muted/50 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Actor</th>
                  <th className="px-4 py-3">Target</th>
                  <th className="px-4 py-3">Metadata</th>
                  <th className="px-4 py-3 text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-muted/40">
                    <td className="px-4 py-3.5">
                      <Badge variant="default">{log.action}</Badge>
                    </td>
                    <td className="px-4 py-3.5 text-foreground">
                      {log.actor_email}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-foreground">
                        {log.target_label || "—"}
                      </div>
                      <div className="font-mono text-[11px] text-muted-foreground">
                        {log.target_type}
                        {log.target_id ? ` · ${log.target_id.slice(0, 8)}` : ""}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[11px] text-muted-foreground">
                      {Object.keys(log.metadata ?? {}).length > 0
                        ? JSON.stringify(log.metadata)
                        : "—"}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-muted-foreground">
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
