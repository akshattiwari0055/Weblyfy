import type { Metadata } from "next";
import { NewOutletForm } from "@/components/owner/new-outlet-form";
import { requireApprovedOrganisation } from "@/services/owner-service";

export const metadata: Metadata = {
  title: "Add Outlet",
};

export default async function NewOutletPage() {
  const ctx = await requireApprovedOrganisation();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Add New Outlet
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Create a new restaurant or hotel dining venue under{" "}
          {ctx.activeOrganisation?.name}.
        </p>
      </div>

      <NewOutletForm organisationId={ctx.activeOrganisation!.id} />
    </div>
  );
}
