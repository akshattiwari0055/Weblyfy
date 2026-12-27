import { OwnerShell } from "@/components/owner/owner-shell";
import { requireApprovedOrganisation } from "@/services/owner-service";

export default async function OwnerPanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const authContext = await requireApprovedOrganisation();

  return <OwnerShell authContext={authContext}>{children}</OwnerShell>;
}
