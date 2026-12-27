import type { Metadata } from "next";
import { SettingsForm } from "@/components/admin/settings-form";
import { getPlatformSettings } from "@/services/admin-service";

export const metadata: Metadata = {
  title: "Platform Settings",
};

export default async function AdminSettingsPage() {
  const settings = await getPlatformSettings();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Platform Settings
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Configure global branding, regional defaults, onboarding rules, and
          maintenance mode.
        </p>
      </div>

      <SettingsForm initialSettings={settings} />
    </div>
  );
}
