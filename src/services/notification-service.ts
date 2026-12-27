import nodemailer from "nodemailer";
import type { SupabaseClient } from "@supabase/supabase-js";

async function sendPlatformEmail(params: {
  to: string;
  subject: string;
  text: string;
  html?: string;
}): Promise<{
  emailSent: boolean;
  emailStatus: "sent" | "skipped_no_provider" | "failed";
  emailError?: string;
}> {
  const gmailUser = process.env.GMAIL_USER?.trim();
  const gmailPass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, "").trim();

  if (gmailUser && gmailPass) {
    try {
      const transporter = nodemailer.createTransport({
        host: "smtp.gmail.com",
        port: 465,
        secure: true,
        auth: {
          user: gmailUser,
          pass: gmailPass,
        },
      });
      await transporter.sendMail({
        from: `Weblyfy Restaurant OS <${gmailUser}>`,
        to: params.to,
        subject: params.subject,
        text: params.text,
        html: params.html,
      });
      return { emailSent: true, emailStatus: "sent" };
    } catch (e) {
      return {
        emailSent: false,
        emailStatus: "failed",
        emailError: e instanceof Error ? e.message : "Gmail SMTP send failed.",
      };
    }
  }

  const resendKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail = process.env.RESEND_FROM_EMAIL?.trim();

  if (!resendKey || !fromEmail) {
    return {
      emailSent: false,
      emailStatus: "skipped_no_provider",
      emailError:
        "No email provider configured. Set GMAIL_USER + GMAIL_APP_PASSWORD (free) or RESEND_API_KEY.",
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
        to: [params.to],
        subject: params.subject,
        text: params.text,
        html: params.html,
      }),
    });

    if (!res.ok) {
      let msg = `Resend API error (${res.status})`;
      try {
        const errJson = (await res.json()) as { message?: string };
        if (errJson?.message) msg = errJson.message;
      } catch {
        // Ignore parse failure
      }
      return { emailSent: false, emailStatus: "failed", emailError: msg };
    }

    return { emailSent: true, emailStatus: "sent" };
  } catch (e) {
    return {
      emailSent: false,
      emailStatus: "failed",
      emailError: e instanceof Error ? e.message : "Email request failed.",
    };
  }
}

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

  if (!recipientEmail) {
    return {
      inAppSent,
      emailSent: false,
      emailStatus: "skipped_no_provider",
    };
  }

  const sent = await sendPlatformEmail({
    to: recipientEmail,
    subject: `[Weblyfy] ${title}`,
    text: `${title}\n\n${message}`,
  });

  return {
    inAppSent,
    emailSent: sent.emailSent,
    emailStatus: sent.emailStatus,
  };
}

export function buildStaffInvitationEmailBody(params: {
  recipientName: string;
  organisationName: string;
  roleLabel: string;
  outletNames: string[];
  inviteUrl: string;
  inviterName: string;
}) {
  const outletText =
    params.outletNames.length > 0
      ? params.outletNames.join(", ")
      : "Assigned Outlets";
  const subject = `Official Staff Invitation: Join ${params.organisationName} on Weblyfy Restaurant OS`;
  const textBody = [
    `Dear ${params.recipientName},`,
    ``,
    `You have been invited by ${params.inviterName} to join ${params.organisationName} on Weblyfy Restaurant OS.`,
    ``,
    `Invitation Details:`,
    `- Organisation: ${params.organisationName}`,
    `- Assigned Role: ${params.roleLabel}`,
    `- Outlet(s): ${outletText}`,
    `- Validity: 7 days`,
    ``,
    `Please click the link below to verify your email and activate your staff account:`,
    `${params.inviteUrl}`,
    ``,
    `If you were not expecting this invitation, you may safely ignore this email.`,
    ``,
    `Warm regards,`,
    `${params.organisationName} Operations Team`,
    `Powered by Weblyfy Restaurant OS`,
  ].join("\n");

  const htmlBody = `
  <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #F8FAFC; padding: 32px 16px; color: #111827;">
    <div style="max-width: 560px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E5E7EB; border-radius: 16px; overflow: hidden;">
      <div style="background: #111827; padding: 24px 28px; color: #FFFFFF;">
        <div style="font-size: 18px; font-weight: 700; letter-spacing: 0.04em;">WEBLYFY <span style="color: #E62E4D;">OS</span></div>
        <div style="font-size: 12px; color: #94A3B8; margin-top: 4px;">Official Staff Onboarding Invitation</div>
      </div>
      <div style="padding: 28px;">
        <p style="margin: 0 0 14px; font-size: 15px;">Dear <strong>${params.recipientName}</strong>,</p>
        <p style="margin: 0 0 20px; font-size: 14px; line-height: 1.6; color: #475569;">
          <strong>${params.inviterName}</strong> has invited you to join <strong>${params.organisationName}</strong> on Weblyfy Restaurant OS.
        </p>
        <div style="background: #F8FAFC; border: 1px solid #E5E7EB; border-radius: 12px; padding: 16px 18px; margin-bottom: 24px; font-size: 13px;">
          <div style="margin-bottom: 6px;"><span style="color: #64748B;">Organisation:</span> <strong>${params.organisationName}</strong></div>
          <div style="margin-bottom: 6px;"><span style="color: #64748B;">Assigned Role:</span> <strong>${params.roleLabel}</strong></div>
          <div><span style="color: #64748B;">Outlet(s):</span> <strong>${outletText}</strong></div>
        </div>
        <div style="text-align: center; margin: 24px 0;">
          <a href="${params.inviteUrl}" style="display: inline-block; background-color: #E62E4D; color: #FFFFFF; text-decoration: none; font-weight: 600; font-size: 14px; padding: 12px 24px; border-radius: 10px;">
            Accept Invitation &amp; Activate Account
          </a>
        </div>
        <p style="margin: 0 0 8px; font-size: 12px; color: #64748B;">
          This invitation link is valid for <strong>7 days</strong> and is tied to your official email address.
        </p>
        <p style="margin: 0; font-size: 11px; color: #94A3B8; word-break: break-all;">
          Direct link: ${params.inviteUrl}
        </p>
      </div>
      <div style="border-top: 1px solid #E5E7EB; background: #F8FAFC; padding: 14px 28px; font-size: 11px; color: #64748B;">
        Weblyfy Restaurant OS • One platform. Every table. Every order.
      </div>
    </div>
  </div>`;

  return { subject, textBody, htmlBody };
}

export async function sendStaffInvitationEmail(params: {
  recipientEmail: string;
  recipientName: string;
  organisationName: string;
  roleLabel: string;
  outletNames: string[];
  inviteUrl: string;
  inviterName: string;
}): Promise<{
  emailSent: boolean;
  emailStatus: "sent" | "skipped_no_provider" | "failed";
  emailError?: string;
}> {
  const { subject, textBody, htmlBody } = buildStaffInvitationEmailBody(params);
  return sendPlatformEmail({
    to: params.recipientEmail,
    subject,
    text: textBody,
    html: htmlBody,
  });
}

export function buildInvoiceBillEmailBody(params: {
  organisationName: string;
  outletName: string;
  invoiceNumber: string;
  orderNumber: string;
  grandTotal: string;
  amountDue: string;
  billUrl: string;
  customerName?: string | null;
}) {
  const greeting = params.customerName ? `Dear ${params.customerName},` : "Hello,";
  const subject = `Invoice ${params.invoiceNumber} & Payment Link — ${params.outletName}`;
  const isPaid = Number(params.amountDue.replace(/[^0-9.]/g, "")) <= 0;

  const textBody = [
    greeting,
    ``,
    `Thank you for dining with ${params.outletName} (${params.organisationName}).`,
    ``,
    `Bill Summary:`,
    `- Invoice Number: ${params.invoiceNumber}`,
    `- Order Number: ${params.orderNumber}`,
    `- Grand Total: ${params.grandTotal}`,
    `- Balance Due: ${isPaid ? "Paid in Full" : params.amountDue}`,
    ``,
    isPaid
      ? `View or download your official GST receipt here:`
      : `View your itemized GST bill and complete payment here:`,
    `${params.billUrl}`,
    ``,
    `Warm regards,`,
    `${params.outletName}`,
    `Powered by Weblyfy Restaurant OS`,
  ].join("\n");

  const htmlBody = `
  <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #F8FAFC; padding: 32px 16px; color: #111827;">
    <div style="max-width: 560px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E5E7EB; border-radius: 16px; overflow: hidden;">
      <div style="background: #111827; padding: 22px 26px; color: #FFFFFF;">
        <div style="font-size: 17px; font-weight: 700;">${params.outletName}</div>
        <div style="font-size: 12px; color: #94A3B8; margin-top: 3px;">${params.organisationName} • Official GST Invoice</div>
      </div>
      <div style="padding: 26px;">
        <p style="margin: 0 0 12px; font-size: 14px;">${greeting}</p>
        <p style="margin: 0 0 18px; font-size: 14px; line-height: 1.6; color: #475569;">
          Here is your official bill for order <strong>#${params.orderNumber}</strong>.
        </p>
        <div style="background: #F8FAFC; border: 1px solid #E5E7EB; border-radius: 12px; padding: 16px; margin-bottom: 22px; font-size: 13px;">
          <div style="margin-bottom: 6px;"><span style="color: #64748B;">Invoice #:</span> <strong>${params.invoiceNumber}</strong></div>
          <div style="margin-bottom: 6px;"><span style="color: #64748B;">Grand Total:</span> <strong>${params.grandTotal}</strong></div>
          <div><span style="color: #64748B;">Balance Due:</span> <strong style="color: ${isPaid ? "#059669" : "#E62E4D"};">${isPaid ? "Paid in Full" : params.amountDue}</strong></div>
        </div>
        <div style="text-align: center; margin: 24px 0;">
          <a href="${params.billUrl}" style="display: inline-block; background-color: #E62E4D; color: #FFFFFF; text-decoration: none; font-weight: 600; font-size: 14px; padding: 12px 24px; border-radius: 10px;">
            ${isPaid ? "View Official GST Bill" : "View Bill & Pay Now"}
          </a>
        </div>
        <p style="margin: 0; font-size: 11px; color: #94A3B8; word-break: break-all;">
          Link: ${params.billUrl}
        </p>
      </div>
    </div>
  </div>`;

  return { subject, textBody, htmlBody };
}

export async function sendInvoiceBillEmail(params: {
  recipientEmail: string;
  organisationName: string;
  outletName: string;
  invoiceNumber: string;
  orderNumber: string;
  grandTotal: string;
  amountDue: string;
  billUrl: string;
  customerName?: string | null;
}): Promise<{
  emailSent: boolean;
  emailStatus: "sent" | "skipped_no_provider" | "failed";
  emailError?: string;
}> {
  const { subject, textBody, htmlBody } = buildInvoiceBillEmailBody(params);
  return sendPlatformEmail({
    to: params.recipientEmail,
    subject,
    text: textBody,
    html: htmlBody,
  });
}
