import type { Metadata } from "next";
import { RestaurantsTable } from "@/components/admin/restaurants-table";
import { PageHeader } from "@/components/ui/page-header";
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
      <PageHeader
        title="Restaurant & Hotel Organisations"
        description="Manage registered hospitality organisations, approval states, and linked outlets."
      />

      <RestaurantsTable organisations={organisations} initialQuery={q ?? ""} />
    </div>
  );
}
