import Link from "next/link";
import { Settings } from "lucide-react";
import { getUserNotifications } from "@/services/notification-actions";
import { NotificationList } from "@/components/notifications/notification-center";

export const dynamic = "force-dynamic";

export default async function DashboardNotificationsPage() {
  const { notifications } = await getUserNotifications();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Notifications</h1>
          <p className="mt-1 text-sm text-[#64748B]">Central inbox for orders, inventory alerts, billing, and approvals.</p>
        </div>
        <Link href="/dashboard/notifications/settings" className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs font-semibold text-[#111827]">
          <Settings className="h-3.5 w-3.5" /> Preferences
        </Link>
      </div>
      <NotificationList notifications={notifications} />
    </div>
  );
}
