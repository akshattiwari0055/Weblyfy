import { redirect } from "next/navigation";
import { LiteShell } from "@/components/lite/lite-shell";
import { OwnerShell } from "@/components/owner/owner-shell";
import { getAuthContext } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function BusinessPageLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login?next=/dashboard/business-page");
  if (!ctx.activeOrganisation) redirect("/register/business");

  if (ctx.activeOrganisation.business_mode === "lite") {
    return <LiteShell authContext={ctx}>{children}</LiteShell>;
  }

  return <OwnerShell authContext={ctx}>{children}</OwnerShell>;
}
