import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MenuItemEditor } from "@/components/menu/menu-item-editor";
import { getMenuItemDetailData } from "@/services/menu-service";
import { requireApprovedOrganisation } from "@/services/owner-service";

export const metadata: Metadata = {
  title: "Edit Menu Item",
};

export default async function MenuItemDetailPage({
  params,
}: {
  params: Promise<{ itemId: string }>;
}) {
  const [{ itemId }, ctx] = await Promise.all([
    params,
    requireApprovedOrganisation(),
  ]);

  const data = await getMenuItemDetailData(itemId, ctx.activeOrganisation!.id);
  if (!data) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-5xl">
      <MenuItemEditor
        organisationId={ctx.activeOrganisation!.id}
        item={data.item}
        categories={data.categories}
        variants={data.variants}
        modifierGroups={data.modifierGroups}
        outlets={ctx.outlets}
        overrides={data.overrides}
      />
    </div>
  );
}
