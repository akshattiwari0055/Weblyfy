import { Suspense } from "react";
import { DashboardShell } from "@/components/layouts/dashboard-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAuthContext } from "@/lib/auth/session";

async function DashboardLayoutGate({
  children,
}: {
  children: React.ReactNode;
}) {
  const authContext = await requireAuthContext();

  return <DashboardShell authContext={authContext}>{children}</DashboardShell>;
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background p-6">
          <Skeleton className="h-12 w-full" />
        </div>
      }
    >
      <DashboardLayoutGate>{children}</DashboardLayoutGate>
    </Suspense>
  );
}
