import type { Metadata } from "next";
import { NewMenuForm } from "@/components/menu/new-menu-form";
import { requireApprovedOrganisation } from "@/services/owner-service";

export const metadata: Metadata = {
  title: "Create Menu",
};

export default async function NewMenuPage() {
  const ctx = await requireApprovedOrganisation();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Create Menu</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Define menu details, schedule, and outlet assignments.
        </p>
      </div>

      <NewMenuForm outlets={ctx.outlets} />
    </div>
  );
}
