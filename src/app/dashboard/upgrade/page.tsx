import { redirect } from "next/navigation";
import { LiteShell } from "@/components/lite/lite-shell";
import { LiteUpgradeView } from "@/components/lite/lite-upgrade-view";
import { getAuthContext } from "@/lib/auth/session";
import { getOwnerSubscriptionData } from "@/services/subscription-service";

export const dynamic = "force-dynamic";

export default async function UpgradePage() {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login?next=/dashboard/upgrade");
  if (!ctx.activeOrganisation) redirect("/register/business");

  const org = ctx.activeOrganisation;
  const subData = await getOwnerSubscriptionData(org.id);

  const content = (
    <div className="p-4 md:p-6">
      <LiteUpgradeView
        organisationName={org.name}
        businessMode={org.business_mode === "lite" ? "lite" : "pro"}
        plans={subData.plans}
        activeSub={subData.activeSub}
      />
    </div>
  );

  if (org.business_mode === "lite") {
    return <LiteShell authContext={ctx}>{content}</LiteShell>;
  }

  return content;
}
