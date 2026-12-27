import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getUserNotifications } from "@/services/notification-actions";
import { NotificationPreferencesForm } from "@/components/notifications/notification-center";

export const dynamic = "force-dynamic";

export default async function DashboardNotificationSettingsPage() {
  const { preferences } = await getUserNotifications(1);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link href="/dashboard/notifications" className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] hover:text-[#111827]">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Notifications
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#111827]">Notification Preferences</h1>
        <p className="mt-1 text-sm text-[#64748B]">Control email and real-time in-app alerts.</p>
      </div>
      <NotificationPreferencesForm preferences={preferences} />
    </div>
  );
}
