"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Bell,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Loader2,
  Send,
  Store,
  Upload,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { WeblyfyLogo } from "@/components/branding/weblyfy-logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ONBOARDING_STATUS_META } from "@/constants/onboarding";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  getSignedDocumentUrlAction,
  markNotificationReadAction,
  recordUploadedDocumentAction,
  resubmitApplicationAction,
} from "@/services/onboarding-actions";
import type { FullRestaurantApplication } from "@/services/onboarding-service";
import type { PlatformNotification } from "@/types/database";

interface ApplicantStatusViewProps {
  userId: string;
  userEmail: string;
  data: FullRestaurantApplication | null;
  notifications: PlatformNotification[];
}

export function ApplicantStatusView({
  userId,
  userEmail,
  data,
  notifications,
}: ApplicantStatusViewProps) {
  const router = useRouter();
  const [responseText, setResponseText] = React.useState("");
  const [isResubmitting, setIsResubmitting] = React.useState(false);
  const [isUploading, setIsUploading] = React.useState(false);
  const [openingDocId, setOpeningDocId] = React.useState<string | null>(null);

  if (!data) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <header className="border-b border-border bg-surface px-4 py-4 sm:px-6">
          <div className="mx-auto flex max-w-5xl items-center justify-between">
            <Link href="/">
              <WeblyfyLogo size="sm" />
            </Link>
            <ThemeToggle />
          </div>
        </header>
        <main className="mx-auto max-w-3xl px-4 py-12">
          <EmptyState
            icon={Building2}
            title="No restaurant application found"
            description="Start your 6-step restaurant onboarding application to launch on Weblyfy."
            action={
              <Button asChild>
                <Link href="/onboarding/restaurant">
                  Start Application
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            }
          />
        </main>
      </div>
    );
  }

  const { application: app, outlets, documents, history } = data;
  const statusMeta = ONBOARDING_STATUS_META[app.status];

  const badgeVariant =
    app.status === "approved"
      ? "success"
      : app.status === "rejected"
      ? "destructive"
      : app.status === "more_info_required"
      ? "warning"
      : "default";

  async function handleViewDocument(docId: string) {
    setOpeningDocId(docId);
    const res = await getSignedDocumentUrlAction(docId);
    setOpeningDocId(null);

    if (res.error || !res.url) {
      toast.error(res.error ?? "Unable to open document.");
      return;
    }

    window.open(res.url, "_blank", "noopener,noreferrer");
  }

  async function handleAdditionalUpload(file: File) {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    setIsUploading(true);
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const storagePath = `${userId}/${app.id}/additional-${Date.now()}-${safeName}`;

    const { error: uploadErr } = await supabase.storage
      .from("application-documents")
      .upload(storagePath, file, { upsert: false });

    if (uploadErr) {
      setIsUploading(false);
      toast.error(uploadErr.message);
      return;
    }

    const res = await recordUploadedDocumentAction({
      applicationId: app.id,
      documentType: "other",
      fileName: file.name,
      storagePath,
      mimeType: file.type || "application/octet-stream",
      fileSizeBytes: file.size,
      isRequired: false,
    });

    setIsUploading(false);

    if (res.error) {
      toast.error(res.error);
      return;
    }

    toast.success("Additional document uploaded.");
    router.refresh();
  }

  async function handleResubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsResubmitting(true);
    const res = await resubmitApplicationAction(app.id, responseText);
    setIsResubmitting(false);

    if (res.error) {
      toast.error(res.error);
      return;
    }

    toast.success("Application resubmitted for verification.");
    setResponseText("");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link href="/">
            <WeblyfyLogo size="sm" />
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-muted-foreground sm:inline">
              {userEmail}
            </span>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        {/* Status Banner */}
        <section className="rounded-2xl border border-border bg-surface p-6 shadow-xs">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5">
                <h1 className="text-xl font-semibold text-foreground sm:text-2xl">
                  {app.display_name || app.legal_business_name || "Draft Application"}
                </h1>
                <Badge variant={badgeVariant}>{statusMeta.label}</Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                {statusMeta.description}
              </p>
            </div>

            {app.status === "draft" && (
              <Button asChild>
                <Link href="/onboarding/restaurant">
                  Continue Draft
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            )}

            {app.status === "approved" && (
              <Button asChild>
                <Link href="/dashboard">
                  Open Owner Dashboard
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            )}
          </div>

          {/* Status-specific Alerts */}
          {app.status === "more_info_required" && (
            <div className="mt-5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <div className="space-y-1">
                  <p className="font-semibold text-foreground">
                    Reviewer Request for Additional Information
                  </p>
                  <p className="text-muted-foreground">
                    {app.info_request_message ||
                      "Please upload the requested documents and reply below."}
                  </p>
                </div>
              </div>
            </div>
          )}

          {app.status === "rejected" && (
            <div className="mt-5 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-xs">
              <div className="flex items-start gap-2.5">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                <div className="space-y-1">
                  <p className="font-semibold text-destructive">
                    Rejection Reason
                  </p>
                  <p className="text-foreground">
                    {app.rejection_reason ||
                      "Your application did not meet verification requirements."}
                  </p>
                </div>
              </div>
            </div>
          )}

          {app.status === "approved" && (
            <div className="mt-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <p className="font-semibold text-foreground">
                    Organisation &amp; Outlets Provisioned
                  </p>
                  <p className="text-muted-foreground">
                    Your owner membership and {outlets.length} outlet(s) are
                    active.
                  </p>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* More Info Response & Upload Form */}
        {app.status === "more_info_required" && (
          <section className="rounded-2xl border border-border bg-surface p-6 shadow-xs space-y-4">
            <h2 className="text-base font-semibold text-foreground">
              Respond &amp; Resubmit Application
            </h2>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-muted/50 px-3.5 py-2 text-xs font-medium text-foreground hover:bg-muted">
                {isUploading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Uploading...</span>
                  </>
                ) : (
                  <>
                    <Upload className="h-3.5 w-3.5 text-accent" />
                    <span>Upload Additional Document</span>
                  </>
                )}
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.webp"
                  className="sr-only"
                  disabled={isUploading}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleAdditionalUpload(f);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>

            <form onSubmit={handleResubmit} className="space-y-3">
              <textarea
                rows={3}
                value={responseText}
                onChange={(e) => setResponseText(e.target.value)}
                placeholder="Provide clarification or details requested by the reviewer..."
                className="w-full rounded-lg border border-input bg-surface p-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <Button
                type="submit"
                loading={isResubmitting}
                loadingText="Resubmitting..."
              >
                <Send className="h-4 w-4" />
                Resubmit for Verification
              </Button>
            </form>
          </section>
        )}

        {/* Details Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Submission Summary & Outlets */}
          <div className="space-y-6 lg:col-span-7">
            <section className="rounded-2xl border border-border bg-surface p-6 shadow-xs space-y-4">
              <h2 className="text-base font-semibold text-foreground">
                Submitted Business Details
              </h2>
              <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                <div>
                  <p className="text-muted-foreground">Legal Name</p>
                  <p className="mt-0.5 font-medium">
                    {app.legal_business_name || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Owner</p>
                  <p className="mt-0.5 font-medium">
                    {app.owner_full_name} ({app.owner_designation})
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Contact</p>
                  <p className="mt-0.5 font-medium">
                    {app.business_email} · {app.business_phone}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Address</p>
                  <p className="mt-0.5 font-medium">
                    {app.full_address}, {app.city}, {app.state} —{" "}
                    {app.postal_code}
                  </p>
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-border bg-surface p-6 shadow-xs space-y-3">
              <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
                <Store className="h-4 w-4 text-accent" />
                Registered Outlets ({outlets.length})
              </h2>
              <div className="space-y-2">
                {outlets.map((o) => (
                  <div
                    key={o.id}
                    className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-medium text-foreground">
                        {o.outlet_name}
                      </p>
                      <p className="text-muted-foreground">
                        {o.outlet_type} · {o.city}
                      </p>
                    </div>
                    {o.table_count !== null && (
                      <Badge variant="secondary">{o.table_count} tables</Badge>
                    )}
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-border bg-surface p-6 shadow-xs space-y-3">
              <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
                <FileText className="h-4 w-4 text-accent" />
                Uploaded Documents ({documents.length})
              </h2>
              {documents.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No documents uploaded.
                </p>
              ) : (
                <div className="space-y-2">
                  {documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0 pr-2">
                        <p className="truncate font-medium text-foreground">
                          {doc.file_name}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {doc.document_type.replace("_", " ")} ·{" "}
                          {Math.round(doc.file_size_bytes / 1024)} KB
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        loading={openingDocId === doc.id}
                        onClick={() => void handleViewDocument(doc.id)}
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        View
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right Column: Review History & Notifications */}
          <div className="space-y-6 lg:col-span-5">
            <section className="rounded-2xl border border-border bg-surface p-6 shadow-xs space-y-3">
              <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
                <Clock className="h-4 w-4 text-accent" />
                Review History
              </h2>
              {history.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No review events yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {history.map((h) => (
                    <div
                      key={h.id}
                      className="rounded-lg border border-border bg-muted/30 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <Badge variant="secondary">
                          {h.to_status.replace("_", " ")}
                        </Badge>
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {new Date(h.created_at).toLocaleDateString("en-IN")}
                        </span>
                      </div>
                      {h.note && (
                        <p className="mt-1.5 text-muted-foreground">{h.note}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-border bg-surface p-6 shadow-xs space-y-3">
              <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
                <Bell className="h-4 w-4 text-accent" />
                Notifications
              </h2>
              {notifications.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No notifications yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className="rounded-lg border border-border bg-muted/30 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-foreground">
                          {n.title}
                        </p>
                        {!n.is_read && (
                          <button
                            type="button"
                            onClick={() => {
                              void markNotificationReadAction(n.id);
                              router.refresh();
                            }}
                            className="text-[11px] text-accent hover:underline cursor-pointer"
                          >
                            Mark read
                          </button>
                        )}
                      </div>
                      <p className="mt-1 text-muted-foreground">{n.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
