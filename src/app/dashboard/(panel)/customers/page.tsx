import type { Metadata } from "next";
import { CustomersDirectoryView } from "@/components/engagement/customers-directory-view";
import {
  getOrganisationEngagementData,
  requireEngagementManagerContext,
} from "@/services/engagement-service";

export const metadata: Metadata = {
  title: "Customer CRM",
};

export default async function DashboardCustomersPage() {
  const { ctx } = await requireEngagementManagerContext();
  if (!ctx.activeOrganisation) return null;

  const data = await getOrganisationEngagementData(ctx.activeOrganisation.id);
  return (
    <CustomersDirectoryView
      customers={data.customers}
      outlets={ctx.outlets}
    />
  );
}
