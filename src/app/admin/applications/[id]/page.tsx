import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OnboardingApplicationDetail } from "@/components/admin/onboarding-application-detail";
import { getAdminOnboardingApplicationById } from "@/services/onboarding-service";

export const metadata: Metadata = {
  title: "Application Review",
};

export default async function AdminApplicationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await getAdminOnboardingApplicationById(id);

  if (!data) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-7xl">
      <OnboardingApplicationDetail data={data} />
    </div>
  );
}
