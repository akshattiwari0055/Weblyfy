import { LiteShell } from "@/components/lite/lite-shell";
import { requireLiteDashboardContext } from "@/services/lite-service";

export const dynamic = "force-dynamic";

export default async function LiteDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const authContext = await requireLiteDashboardContext();

  return <LiteShell authContext={authContext}>{children}</LiteShell>;
}
