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
        <div className="flex min-h-screen w-full bg-background">
          <aside className="hidden w-64 shrink-0 border-r border-border bg-surface p-4 lg:block">
            <Skeleton className="h-8 w-32" />
            <Skeleton className="mt-6 h-12 w-full rounded-lg" />
            <div className="mt-6 space-y-2">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-9 w-full rounded-lg" />
              ))}
            </div>
          </aside>
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex h-16 items-center justify-between border-b border-border bg-surface px-6">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-9 w-32 rounded-lg" />
            </div>
            <div className="mx-auto w-full max-w-6xl space-y-6 p-6 lg:p-8">
              <Skeleton className="h-8 w-56" />
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <Skeleton className="h-32 rounded-xl" />
                <Skeleton className="h-32 rounded-xl" />
                <Skeleton className="h-32 rounded-xl" />
              </div>
              <Skeleton className="h-64 rounded-xl" />
            </div>
          </div>
        </div>
      }
    >
      <DashboardLayoutGate>{children}</DashboardLayoutGate>
    </Suspense>
  );
}
