import type { SupabaseClient } from "@supabase/supabase-js";

export type NotificationEventType =
  | "application.submitted"
  | "application.under_review"
  | "application.more_info_required"
  | "application.approved"
  | "application.rejected";

interface DispatchNotificationParams {
  supabase: SupabaseClient;
  userId: string;
  recipientEmail?: string | null;
  eventType: NotificationEventType;
  title: string;
  message: string;
  actionUrl?: string;
  metadata?: Record<string, unknown>;
}

export interface NotificationDispatchResult {
  inAppSent: boolean;
  emailSent: boolean;
  emailStatus: "sent" | "skipped_no_provider" | "failed";
}

/**
 * Extensible notification dispatcher.
 * Always writes in-app notifications to `public.notifications`.
 * Sends transactional email ONLY when an email provider API key is configured.
 */
export async function dispatchNotification({
  supabase,
  userId,
  recipientEmail,
  eventType,
  title,
  message,
  actionUrl,
  metadata = {},
}: DispatchNotificationParams): Promise<NotificationDispatchResult> {
  const { error: insertError } = await supabase.from("notifications").insert({
    user_id: userId,
    event_type: eventType,
    title,
    message,
    action_url: actionUrl ?? null,
    metadata,
  });

  const inAppSent = !insertError;

  // Optional Resend email integration when RESEND_API_KEY is configured
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail = process.env.RESEND_FROM_EMAIL?.trim();

  if (!resendKey || !fromEmail || !recipientEmail) {
    return {
      inAppSent,
      emailSent: false,
      emailStatus: "skipped_no_provider",
    };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [recipientEmail],
        subject: `[Weblyfy] ${title}`,
        text: `${title}\n\n${message}`,
      }),
    });

    return {
      inAppSent,
      emailSent: res.ok,
      emailStatus: res.ok ? "sent" : "failed",
    };
  } catch {
    return {
      inAppSent,
      emailSent: false,
      emailStatus: "failed",
    };
  }
}
