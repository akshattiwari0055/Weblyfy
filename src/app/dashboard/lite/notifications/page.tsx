import { LiteNotificationsView } from "@/components/lite/lite-history-customers-notifications";
import { getLiteUserNotifications } from "@/services/lite-ops-service";
import { requireLiteDashboardContext } from "@/services/lite-service";

export const dynamic = "force-dynamic";

export default async function LiteNotificationsPage() {
  const ctx = await requireLiteDashboardContext();
  const notifications = await getLiteUserNotifications(ctx.userId);

  return <LiteNotificationsView notifications={notifications} />;
}
