import { LiteInsightsView } from "@/components/lite/lite-insights-view";
import { getLiteAiInsightsData } from "@/services/lite-ops-service";
import { requireLiteDashboardContext } from "@/services/lite-service";

export const dynamic = "force-dynamic";

export default async function LiteInsightsPage() {
  const ctx = await requireLiteDashboardContext();
  const org = ctx.activeOrganisation!;
  const insights = await getLiteAiInsightsData(org.id);

  return <LiteInsightsView businessName={org.name} insights={insights} />;
}
