import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MenuEditor } from "@/components/menu/menu-editor";
import { getMenuDetailData } from "@/services/menu-service";
import { requireApprovedOrganisation } from "@/services/owner-service";

export const metadata: Metadata = {
  title: "Edit Menu",
};

export default async function MenuDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ menuId: string }>;
  searchParams: Promise<{ preview?: string }>;
}) {
  const [{ menuId }, { preview }, ctx] = await Promise.all([
    params,
    searchParams,
    requireApprovedOrganisation(),
  ]);

  const data = await getMenuDetailData(menuId, ctx.activeOrganisation!.id);
  if (!data) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-6xl">
      <MenuEditor
        key={data.categories
          .map((c) => `${c.id}:${c.name}:${c.display_order}:${c.is_active}`)
          .join("|")}
        organisationId={ctx.activeOrganisation!.id}
        organisationName={ctx.activeOrganisation!.name}
        outlets={ctx.outlets}
        menu={data.menu}
        initialCategories={data.categories}
        items={data.items}
        variants={data.variants}
        modifierGroups={data.modifierGroups}
        assignedOutletIds={data.assignedOutletIds}
        defaultPreviewOpen={preview === "1"}
      />
    </div>
  );
}
