import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OutletDetailTabs } from "@/components/owner/outlet-detail-tabs";
import {
  getOutletDetailData,
  requireApprovedOrganisation,
} from "@/services/owner-service";

export const metadata: Metadata = {
  title: "Outlet Settings",
};

export default async function OutletDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, ctx] = await Promise.all([
    params,
    requireApprovedOrganisation(),
  ]);

  const { outlet, hours, settings } = await getOutletDetailData(
    id,
    ctx.activeOrganisation!.id
  );

  if (!outlet) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-5xl">
      <OutletDetailTabs outlet={outlet} hours={hours} settings={settings} />
    </div>
  );
}
