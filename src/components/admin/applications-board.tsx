"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileCheck2,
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
import { EmptyState } from "@/components/ui/empty-state";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils/cn";
import { reviewApplicationAction } from "@/services/admin-actions";
import type { OrganisationApplication } from "@/types/database";

interface ApplicationsBoardProps {
  applications: OrganisationApplication[];
}

const STATUS_TABS = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "under_review", label: "Under Review" },
  { id: "approved", label: "Approved" },
  { id: "rejected", label: "Rejected" },
] as const;

const PAGE_SIZE = 10;

export function ApplicationsBoard({ applications }: ApplicationsBoardProps) {
  const router = useRouter();
  const [tab, setTab] = React.useState<string>("all");
  const [page, setPage] = React.useState(1);
  const [selected, setSelected] =
    React.useState<OrganisationApplication | null>(null);
  const [notes, setNotes] = React.useState("");
  const [confirmDecision, setConfirmDecision] = React.useState<
    "approved" | "rejected" | null
  >(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const filtered = React.useMemo(() => {
    if (tab === "all") return applications;
    return applications.filter((a) => a.status === tab);
  }, [applications, tab]);

  const totalPages = Math.max(Math.ceil(filtered.length / PAGE_SIZE), 1);
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  function openDetail(app: OrganisationApplication) {
    setSelected(app);
    setNotes(app.internal_notes ?? "");
    setConfirmDecision(null);
  }

  async function submitDecision(
    decision: "under_review" | "approved" | "rejected"
  ) {
    if (!selected) return;
    setIsSubmitting(true);
    const res = await reviewApplicationAction({
      applicationId: selected.id,
      decision,
      internalNotes: notes,
    });
    setIsSubmitting(false);

    if (res.error) {
      toast.error(res.error);
      return;
    }

    toast.success(`Application marked as ${decision.replace("_", " ")}.`);
    setConfirmDecision(null);
    setSelected(null);
    router.refresh();
  }

  return (
    <div className="space-y-5">
      {/* Status Tabs */}
      <div
        role="tablist"
        aria-label="Filter applications by status"
        className="flex flex-wrap items-center gap-2"
      >
        {STATUS_TABS.map((t) => {
          const count =
            t.id === "all"
              ? applications.length
              : applications.filter((a) => a.status === t.id).length;
          const isSelected = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => {
                setTab(t.id);
                setPage(1);
              }}
              className={cn(
                "inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer",
                isSelected
                  ? "border-accent bg-accent/10 text-accent"
                  : "border-border bg-surface text-muted-foreground hover:text-foreground"
              )}
            >
              <span>{t.label}</span>
              <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-foreground tabular-nums">
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Applications Table */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={FileCheck2}
          title="No applications in this queue"
          description="Applications submitted during restaurant or hotel onboarding appear here."
        />
      ) : (
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Business</TableHead>
                <TableHead>Applicant</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Outlets</TableHead>
                <TableHead>Applied</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginated.map((app) => (
                <TableRow key={app.id}>
                  <TableCell className="font-medium">
                    {app.business_name}
                  </TableCell>
                  <TableCell>{app.applicant_name}</TableCell>
                  <TableCell>
                    <div>{app.email}</div>
                    <div className="text-[11px] text-muted-foreground">
                      {app.phone || "No phone"}
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {app.business_type === "hotel"
                      ? "Hotel Group"
                      : "Restaurant"}
                  </TableCell>
                  <TableCell className="font-mono tabular-nums">
                    {app.outlet_count}
                  </TableCell>
                  <TableCell className="font-mono text-muted-foreground tabular-nums">
                    {new Date(app.created_at).toLocaleDateString("en-IN")}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        app.status === "approved"
                          ? "success"
                          : app.status === "rejected"
                          ? "destructive"
                          : app.status === "under_review"
                          ? "info"
                          : "warning"
                      }
                    >
                      {app.status.replace("_", " ")}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => openDetail(app)}
                      className="h-8 text-xs"
                    >
                      Review
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3 text-xs text-muted-foreground">
              <span className="tabular-nums">
                Showing {(currentPage - 1) * PAGE_SIZE + 1}–
                {Math.min(currentPage * PAGE_SIZE, filtered.length)} of{" "}
                {filtered.length}
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="h-8"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Prev
                </Button>
                <span className="px-2 font-mono text-[11px] tabular-nums">
                  {currentPage} / {totalPages}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="h-8"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </div>
            </div>
          )}
        </TableContainer>
      )}

      {/* Application Detail & Review Modal */}
      <Dialog
        open={Boolean(selected)}
        onOpenChange={(open) => !open && !isSubmitting && setSelected(null)}
      >
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{selected?.business_name}</DialogTitle>
            <DialogDescription>
              Review business details, record internal notes, and approve or
              reject onboarding.
            </DialogDescription>
          </DialogHeader>

          {selected && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-muted/40 p-4 sm:grid-cols-2">
                <div>
                  <p className="text-muted-foreground">Applicant</p>
                  <p className="mt-1 font-medium text-foreground">
                    {selected.applicant_name}
                  </p>
                  <p className="text-muted-foreground">{selected.email}</p>
                  <p className="text-muted-foreground">
                    {selected.phone || "No phone provided"}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Business Profile</p>
                  <p className="mt-1 font-medium text-foreground">
                    {selected.business_type === "hotel"
                      ? "Hotel / Hospitality Group"
                      : "Independent Restaurant"}
                  </p>
                  <p className="text-muted-foreground tabular-nums">
                    Planned Outlets: {selected.outlet_count}
                  </p>
                  <Badge className="mt-1" variant="secondary">
                    {selected.status.replace("_", " ")}
                  </Badge>
                </div>
              </div>

              {Object.keys(selected.submitted_details ?? {}).length > 0 && (
                <div className="rounded-lg border border-border bg-background p-3">
                  <p className="mb-1.5 font-semibold text-muted-foreground">
                    Submitted Metadata
                  </p>
                  <pre className="max-h-40 overflow-auto font-mono text-[11px] text-foreground">
                    {JSON.stringify(selected.submitted_details, null, 2)}
                  </pre>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="internalNotes">Internal Review Notes</Label>
                <Textarea
                  id="internalNotes"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add verification notes for audit records..."
                  className="text-xs"
                />
              </div>

              {selected.reviewed_at && (
                <p className="text-[11px] text-muted-foreground tabular-nums">
                  Last reviewed on{" "}
                  {new Date(selected.reviewed_at).toLocaleString("en-IN")}
                </p>
              )}

              {confirmDecision ? (
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs">
                  <p className="font-semibold text-amber-700 dark:text-amber-300">
                    Confirm {confirmDecision.toUpperCase()} decision?
                  </p>
                  <p className="mt-1 text-muted-foreground">
                    This updates the application and linked organisation status
                    and writes an audit log entry.
                  </p>
                  <div className="mt-3 flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant={
                        confirmDecision === "rejected"
                          ? "destructive"
                          : "default"
                      }
                      loading={isSubmitting}
                      onClick={() => submitDecision(confirmDecision)}
                    >
                      Yes, {confirmDecision}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={isSubmitting}
                      onClick={() => setConfirmDecision(null)}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <DialogFooter className="gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    loading={isSubmitting}
                    onClick={() => submitDecision("under_review")}
                  >
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    Mark Under Review
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={() => setConfirmDecision("rejected")}
                  >
                    <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    Reject
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setConfirmDecision("approved")}
                    className="bg-emerald-600 text-white hover:bg-emerald-500"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Approve
                  </Button>
                </DialogFooter>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
