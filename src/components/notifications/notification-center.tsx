"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck } from "lucide-react";
import { toast } from "sonner";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
  saveNotificationPreferencesAction,
} from "@/services/notification-actions";
import { Button } from "@/components/ui/button";

export function NotificationList({
  notifications,
}: {
  notifications: Array<{
    id: string;
    title: string;
    message: string;
    category?: string;
    priority?: string;
    is_read: boolean;
    created_at: string;
  }>;
}) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);

  async function markAll() {
    setBusy(true);
    const res = await markAllNotificationsReadAction();
    setBusy(false);
    if (res.error) return toast.error(res.error);
    toast.success("All notifications marked as read.");
    router.refresh();
  }

  async function markOne(id: string) {
    const res = await markNotificationReadAction(id);
    if (res.error) return toast.error(res.error);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button size="sm" variant="outline" disabled={busy || notifications.length === 0} onClick={markAll}>
          <CheckCheck className="mr-1.5 h-4 w-4" />
          Mark All Read
        </Button>
      </div>

      <div className="rounded-xl border border-[#E5E7EB] bg-white divide-y divide-[#E5E7EB]">
        {notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center">
            <Bell className="h-10 w-10 text-[#94A3B8]" />
            <p className="mt-3 text-sm font-medium text-[#111827]">No notifications yet</p>
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              className={`flex items-start justify-between gap-4 px-5 py-4 ${
                n.is_read ? "bg-white" : "bg-[#FFF1F2]/40"
              }`}
            >
              <div>
                <p className="text-sm font-semibold text-[#111827]">{n.title}</p>
                <p className="mt-0.5 text-xs text-[#64748B]">{n.message}</p>
                <p className="mt-1 text-[11px] text-[#94A3B8]">
                  {new Date(n.created_at).toLocaleString("en-IN")}
                </p>
              </div>
              {!n.is_read && (
                <Button size="sm" variant="ghost" onClick={() => markOne(n.id)}>
                  Mark read
                </Button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function NotificationPreferencesForm({
  preferences,
}: {
  preferences: {
    email_orders: boolean;
    email_inventory_alerts: boolean;
    email_billing_alerts: boolean;
    email_ai_insights: boolean;
    in_app_realtime: boolean;
  } | null;
}) {
  const router = useRouter();
  const [emailOrders, setEmailOrders] = React.useState(preferences?.email_orders ?? true);
  const [emailInventoryAlerts, setEmailInventoryAlerts] = React.useState(preferences?.email_inventory_alerts ?? true);
  const [emailBillingAlerts, setEmailBillingAlerts] = React.useState(preferences?.email_billing_alerts ?? true);
  const [emailAiInsights, setEmailAiInsights] = React.useState(preferences?.email_ai_insights ?? false);
  const [inAppRealtime, setInAppRealtime] = React.useState(preferences?.in_app_realtime ?? true);
  const [busy, setBusy] = React.useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await saveNotificationPreferencesAction({
      emailOrders,
      emailInventoryAlerts,
      emailBillingAlerts,
      emailAiInsights,
      inAppRealtime,
    });
    setBusy(false);
    if (res.error) return toast.error(res.error);
    toast.success("Notification preferences saved.");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-4">
      <div className="space-y-3 text-sm text-[#111827]">
        <label className="flex items-center gap-2.5">
          <input type="checkbox" checked={inAppRealtime} onChange={(e) => setInAppRealtime(e.target.checked)} />
          Enable real-time in-app notifications
        </label>
        <label className="flex items-center gap-2.5">
          <input type="checkbox" checked={emailOrders} onChange={(e) => setEmailOrders(e.target.checked)} />
          Email alerts for new orders &amp; kitchen delays
        </label>
        <label className="flex items-center gap-2.5">
          <input type="checkbox" checked={emailInventoryAlerts} onChange={(e) => setEmailInventoryAlerts(e.target.checked)} />
          Email alerts for low stock &amp; purchase approvals
        </label>
        <label className="flex items-center gap-2.5">
          <input type="checkbox" checked={emailBillingAlerts} onChange={(e) => setEmailBillingAlerts(e.target.checked)} />
          Email alerts for payment failures &amp; subscription renewals
        </label>
        <label className="flex items-center gap-2.5">
          <input type="checkbox" checked={emailAiInsights} onChange={(e) => setEmailAiInsights(e.target.checked)} />
          Email weekly AI Insights digest
        </label>
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={busy}>{busy ? "Saving..." : "Save Preferences"}</Button>
      </div>
    </form>
  );
}
