import type { Metadata } from "next";
import { MenuDashboard } from "@/components/menu/menu-dashboard";
import { getMenuDashboardData } from "@/services/menu-service";
import { requireApprovedOrganisation } from "@/services/owner-service";

export const metadata: Metadata = {
  title: "Menus",
};

export default async function MenuDashboardPage() {
  const ctx = await requireApprovedOrganisation();
  const data = await getMenuDashboardData(ctx.activeOrganisation!.id);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Menu Management
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Create, organise, publish, and preview digital menus for{" "}
          {ctx.activeOrganisation?.name}.
        </p>
      </div>

      <MenuDashboard
        menus={data.menus}
        categories={data.categories}
        items={data.items}
        assignments={data.assignments}
      />
    </div>
  );
}
