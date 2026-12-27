import { redirect } from "next/navigation";
import { OwnerShell } from "@/components/owner/owner-shell";
import { requireApprovedOrganisation } from "@/services/owner-service";

export default async function OwnerPanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const authContext = await requireApprovedOrganisation();
  if (authContext.activeOrganisation?.business_mode === "lite") {
    redirect("/dashboard/lite");
  }

  return <OwnerShell authContext={authContext}>{children}</OwnerShell>;
}
