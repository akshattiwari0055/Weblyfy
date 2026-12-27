import type { Metadata } from "next";
import { SettingsForm } from "@/components/admin/settings-form";
import { PageHeader } from "@/components/ui/page-header";
import { getPlatformSettings } from "@/services/admin-service";

export const metadata: Metadata = {
  title: "Platform Settings",
};

export default async function AdminSettingsPage() {
  const settings = await getPlatformSettings();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title="Platform Settings"
        description="Configure global branding, regional defaults, onboarding rules, and maintenance mode."
      />

      <SettingsForm initialSettings={settings} />
    </div>
  );
}
