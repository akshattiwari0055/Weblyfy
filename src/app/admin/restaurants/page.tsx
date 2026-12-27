import type { Metadata } from "next";
import { RestaurantsTable } from "@/components/admin/restaurants-table";
import { getAdminOrganisations } from "@/services/admin-service";

export const metadata: Metadata = {
  title: "Restaurants",
};

export default async function AdminRestaurantsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const [{ q }, organisations] = await Promise.all([
    searchParams,
    getAdminOrganisations(),
  ]);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Restaurant &amp; Hotel Organisations
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage registered hospitality organisations, approval states, and
          linked outlets.
        </p>
      </div>

      <RestaurantsTable organisations={organisations} initialQuery={q ?? ""} />
    </div>
  );
}
