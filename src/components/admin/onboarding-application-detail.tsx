"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Store,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  BUSINESS_TYPE_OPTIONS,
  ONBOARDING_STATUS_META,
} from "@/constants/onboarding";
import {
  adminReviewOnboardingAction,
  getSignedDocumentUrlAction,
} from "@/services/onboarding-actions";
import type { FullRestaurantApplication } from "@/services/onboarding-service";

interface OnboardingApplicationDetailProps {
  data: FullRestaurantApplication;
}

export function OnboardingApplicationDetail({
  data,
}: OnboardingApplicationDetailProps) {
  const router = useRouter();
  const { application: app, outlets, documents, history } = data;

  const [note, setNote] = React.useState(app.review_notes ?? "");
  const [confirmAction, setConfirmAction] = React.useState<
    "approved" | "rejected" | "more_info_required" | null
  >(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [openingDocId, setOpeningDocId] = React.useState<string | null>(null);

  async function handleViewDocument(docId: string) {
    setOpeningDocId(docId);
    const res = await getSignedDocumentUrlAction(docId);
    setOpeningDocId(null);

    if (res.error || !res.url) {
      toast.error(res.error ?? "Unable to generate signed URL.");
      return;
    }

    window.open(res.url, "_blank", "noopener,noreferrer");
  }

  async function handleReview(
    action: "under_review" | "more_info_required" | "approved" | "rejected"
  ) {
    setIsSubmitting(true);
    const res = await adminReviewOnboardingAction({
      applicationId: app.id,
      action,
      note,
    });
    setIsSubmitting(false);

    if (res.error) {
      toast.error(res.error);
      return;
    }

    toast.success(
      action === "approved"
        ? "Application approved. Organisation, owner membership, and outlets provisioned."
        : `Application updated to ${action.replace("_", " ")}.`
    );
    setConfirmAction(null);
    router.refresh();
  }

  const isApprovable = ["submitted", "under_review", "more_info_required"].includes(
    app.status
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#263244] pb-5 sm:flex-row sm:items-center">
        <div>
          <Link
            href="/admin/applications"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Applications
          </Link>
          <div className="mt-2 flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight text-[#F8FAFC]">
              {app.display_name || app.legal_business_name}
            </h1>
            <Badge
              variant={
                app.status === "approved"
                  ? "success"
                  : app.status === "rejected"
                  ? "destructive"
                  : "warning"
              }
            >
              {ONBOARDING_STATUS_META[app.status].label}
            </Badge>
          </div>
          <p className="mt-1 text-xs text-[#94A3B8]">
            Application ID: <span className="font-mono">{app.id}</span>
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Details */}
        <div className="space-y-6 lg:col-span-7">
          {/* Business & Owner */}
          <div className="rounded-xl border border-[#263244] bg-[#111827] p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#F8FAFC]">
              Business &amp; Owner Profile
            </h2>
            <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
              <div>
                <p className="text-[#94A3B8]">Legal Business Name</p>
                <p className="mt-0.5 font-medium text-[#F8FAFC]">
                  {app.legal_business_name}
                </p>
              </div>
              <div>
                <p className="text-[#94A3B8]">Business Type</p>
                <p className="mt-0.5 font-medium text-[#F8FAFC]">
                  {BUSINESS_TYPE_OPTIONS.find(
                    (b) => b.value === app.business_type
                  )?.label ?? app.business_type}
                </p>
              </div>
              <div>
                <p className="text-[#94A3B8]">Business Contact</p>
                <p className="mt-0.5 font-medium text-[#F8FAFC]">
                  {app.business_email} · {app.business_phone}
                </p>
              </div>
              <div>
                <p className="text-[#94A3B8]">Owner</p>
                <p className="mt-0.5 font-medium text-[#F8FAFC]">
                  {app.owner_full_name} ({app.owner_designation})
                </p>
                <p className="text-[#94A3B8]">
                  {app.owner_email} · {app.owner_phone}
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-[#94A3B8]">Registered Address</p>
                <p className="mt-0.5 font-medium text-[#F8FAFC]">
                  {app.full_address}, {app.city}, {app.state}, {app.country} —{" "}
                  {app.postal_code}
                </p>
              </div>
            </div>
          </div>

          {/* Outlets */}
          <div className="rounded-xl border border-[#263244] bg-[#111827] p-5 space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-[#F8FAFC]">
              <Store className="h-4 w-4 text-[#60A5FA]" />
              Registered Outlets ({outlets.length})
            </h2>
            <div className="space-y-2">
              {outlets.map((o) => (
                <div
                  key={o.id}
                  className="flex items-center justify-between rounded-lg border border-[#263244] bg-[#182131]/60 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-medium text-[#F8FAFC]">
                      {o.outlet_name}
                    </p>
                    <p className="text-[#94A3B8]">
                      {o.outlet_type} · {o.address}, {o.city}
                    </p>
                  </div>
                  {o.table_count !== null && (
                    <Badge variant="secondary">{o.table_count} tables</Badge>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Documents */}
          <div className="rounded-xl border border-[#263244] bg-[#111827] p-5 space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-[#F8FAFC]">
              <FileText className="h-4 w-4 text-[#60A5FA]" />
              Verification Documents ({documents.length})
            </h2>
            {documents.length === 0 ? (
              <p className="text-xs text-[#94A3B8]">
                No documents uploaded by the applicant.
              </p>
            ) : (
              <div className="space-y-2">
                {documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between rounded-lg border border-[#263244] bg-[#182131]/60 px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-medium text-[#F8FAFC]">
                        {doc.file_name}
                      </p>
                      <p className="text-[11px] text-[#94A3B8]">
                        {doc.document_type.replace("_", " ")} ·{" "}
                        {Math.round(doc.file_size_bytes / 1024)} KB
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      loading={openingDocId === doc.id}
                      onClick={() => void handleViewDocument(doc.id)}
                      className="h-8 border-[#263244] bg-[#0B0F19] text-xs text-[#F8FAFC]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Signed View
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Review Panel & History */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-xl border border-[#263244] bg-[#111827] p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#F8FAFC]">
              Verification Decision
            </h2>

            {app.applicant_response && (
              <div className="rounded-lg border border-[#60A5FA]/30 bg-[#60A5FA]/10 p-3 text-xs">
                <p className="font-semibold text-[#60A5FA]">
                  Applicant Response
                </p>
                <p className="mt-1 text-[#F8FAFC]">{app.applicant_response}</p>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="reviewNote" className="text-xs text-[#F8FAFC]">
                Review Notes / Info Request / Rejection Reason
              </Label>
              <textarea
                id="reviewNote"
                rows={4}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Enter internal notes, information request details, or rejection reason..."
                className="w-full rounded-lg border border-[#263244] bg-[#0B0F19] p-3 text-xs text-[#F8FAFC] placeholder:text-[#94A3B8] focus:border-[#60A5FA] focus:outline-none"
              />
            </div>

            {isApprovable ? (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  loading={isSubmitting}
                  onClick={() => void handleReview("under_review")}
                  className="border-[#263244] bg-[#0B0F19] text-[#F8FAFC]"
                >
                  <Clock className="h-3.5 w-3.5" />
                  Mark Under Review
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setConfirmAction("more_info_required")}
                  className="border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20"
                >
                  <AlertCircle className="h-3.5 w-3.5" />
                  Request Info
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => setConfirmAction("rejected")}
                >
                  <XCircle className="h-3.5 w-3.5" />
                  Reject
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setConfirmAction("approved")}
                  className="bg-emerald-600 text-white hover:bg-emerald-500"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Approve Application
                </Button>
              </div>
            ) : (
              <p className="rounded-lg border border-[#263244] bg-[#0B0F19] p-3 text-xs text-[#94A3B8]">
                This application is currently{" "}
                <strong className="text-[#F8FAFC]">{app.status}</strong>.
                {app.organisation_id && (
                  <>
                    {" "}
                    Provisioned Organisation ID:{" "}
                    <span className="font-mono text-[#60A5FA]">
                      {app.organisation_id}
                    </span>
                  </>
                )}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-[#263244] bg-[#111827] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#F8FAFC]">
              Audit &amp; Review History
            </h2>
            <div className="space-y-2.5">
              {history.map((h) => (
                <div
                  key={h.id}
                  className="rounded-lg border border-[#263244] bg-[#182131]/60 p-3 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <Badge variant="secondary">
                      {h.to_status.replace("_", " ")}
                    </Badge>
                    <span className="font-mono text-[11px] text-[#94A3B8]">
                      {new Date(h.created_at).toLocaleString("en-IN")}
                    </span>
                  </div>
                  {h.note && <p className="mt-1.5 text-[#94A3B8]">{h.note}</p>}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Dialog */}
      <Dialog
        open={Boolean(confirmAction)}
        onOpenChange={(open) => !open && setConfirmAction(null)}
      >
        <DialogContent className="border-[#263244] bg-[#111827] text-[#F8FAFC]">
          <DialogHeader>
            <DialogTitle>
              {confirmAction === "approved"
                ? "Confirm Application Approval"
                : confirmAction === "rejected"
                ? "Confirm Application Rejection"
                : "Request Additional Information"}
            </DialogTitle>
            <DialogDescription className="text-[#94A3B8]">
              {confirmAction === "approved"
                ? `Approving ${app.display_name || app.legal_business_name} will atomically: (1) create an approved organisation, (2) assign ${app.owner_email} as organisation owner, (3) provision all ${outlets.length} registered outlet(s), (4) record an audit log entry, and (5) notify the applicant.`
                : confirmAction === "rejected"
                ? "Rejecting this application will NOT create an active organisation. The rejection reason will be saved and sent to the applicant."
                : "The applicant will be notified and allowed to upload additional documents and resubmit."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmAction(null)}
              className="border-[#263244] bg-[#0B0F19] text-[#F8FAFC]"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant={confirmAction === "rejected" ? "destructive" : "default"}
              loading={isSubmitting}
              onClick={() => confirmAction && void handleReview(confirmAction)}
            >
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
