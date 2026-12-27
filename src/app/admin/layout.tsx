import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/admin-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { requirePlatformAdmin } from "@/lib/auth/admin";
import { getAdminOverviewData } from "@/services/admin-service";

export const metadata: Metadata = {
  title: {
    default: "Platform Admin",
    template: "%s | Weblyfy Admin",
  },
};

async function AdminLayoutGate({ children }: { children: React.ReactNode }) {
  const authContext = await requirePlatformAdmin();
  const overview = await getAdminOverviewData();
  const pendingCount = overview?.liveStats.pendingApplications ?? 0;

  return (
    <AdminShell
      authContext={authContext}
      pendingApplicationsCount={pendingCount}
    >
      {children}
    </AdminShell>
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0B0F19] p-6">
          <Skeleton className="h-12 w-full bg-[#111827]" />
        </div>
      }
    >
      <AdminLayoutGate>{children}</AdminLayoutGate>
    </Suspense>
  );
}
