import type { Metadata } from "next";
import { PublicFeedbackForm } from "@/components/customer-portal/public-feedback-form";
import { QrInvalidView } from "@/components/ordering/qr-invalid-view";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Guest Feedback",
};

export default async function PublicFeedbackPage({
  params,
}: {
  params: Promise<{ secureToken: string }>;
}) {
  const { secureToken } = await params;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return <QrInvalidView title="Feedback Unavailable" />;

  const { data } = await supabase.rpc("get_public_feedback_context", {
    p_token: secureToken,
  });

  if (!data) {
    return (
      <QrInvalidView
        title="Feedback Link Invalid"
        message="This feedback link could not be found or has expired."
      />
    );
  }

  const ctx = data as {
    public_token: string;
    already_submitted: boolean;
    outlet_name: string;
    organisation_name: string;
    allow_anonymous: boolean;
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] px-4 py-12">
      <PublicFeedbackForm
        token={ctx.public_token}
        outletName={ctx.outlet_name}
        organisationName={ctx.organisation_name}
        allowAnonymous={ctx.allow_anonymous}
        alreadySubmitted={ctx.already_submitted}
      />
    </div>
  );
}
