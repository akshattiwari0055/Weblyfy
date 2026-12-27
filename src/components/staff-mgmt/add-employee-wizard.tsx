"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Copy, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  DEPARTMENT_OPTIONS,
  EMPLOYMENT_TYPE_OPTIONS,
  type EmployeeProfileRow,
  type EmploymentType,
} from "@/constants/staff";
import { inviteEmployeeAction } from "@/services/staff-actions";
import type { OrganisationRole, RestaurantOutlet } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface AddEmployeeWizardProps {
  outlets: RestaurantOutlet[];
  existingEmployees: EmployeeProfileRow[];
  isOwner: boolean;
}

export function AddEmployeeWizard({
  outlets,
  existingEmployees,
  isOwner,
}: AddEmployeeWizardProps) {
  const router = useRouter();
  const [step, setStep] = React.useState(1);
  const [submitting, setSubmitting] = React.useState(false);
  const [inviteLink, setInviteLink] = React.useState<string | null>(null);
  const [gmailUrl, setGmailUrl] = React.useState<string | null>(null);
  const [emailSent, setEmailSent] = React.useState(false);

  // Step 1
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [emergencyContact, setEmergencyContact] = React.useState("");

  // Step 2
  const [employeeCode, setEmployeeCode] = React.useState(
    `EMP-${String(existingEmployees.length + 101)}`
  );
  const [jobTitle, setJobTitle] = React.useState("Server / Waiter");
  const [department, setDepartment] = React.useState("Front of House");
  const [employmentType, setEmploymentType] =
    React.useState<EmploymentType>("full_time");
  const [joiningDate, setJoiningDate] = React.useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [salaryMonthly, setSalaryMonthly] = React.useState("");

  // Step 3
  const [role, setRole] = React.useState<OrganisationRole>("waiter");
  const [outletIds, setOutletIds] = React.useState<string[]>(() =>
    outlets[0] ? [outlets[0].id] : []
  );
  const [reportingManagerId, setReportingManagerId] = React.useState("");

  function toggleOutlet(id: string) {
    setOutletIds((prev) =>
      prev.includes(id) ? prev.filter((o) => o !== id) : [...prev, id]
    );
  }

  async function handleSubmit() {
    setSubmitting(true);
    const res = await inviteEmployeeAction({
      fullName,
      email,
      phone,
      emergencyContact,
      employeeCode,
      jobTitle,
      department,
      employmentType,
      joiningDate,
      salaryMonthly:
        isOwner && salaryMonthly ? Number(salaryMonthly) : null,
      role,
      outletIds,
      reportingManagerId: reportingManagerId || null,
    });
    setSubmitting(false);

    if (res.error || !res.inviteUrl) {
      toast.error(res.error ?? "Unable to invite employee.");
      return;
    }

    const fullUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${res.inviteUrl}`
        : res.inviteUrl;
    setInviteLink(fullUrl);
    setGmailUrl(res.gmailComposeUrl ?? null);
    setEmailSent(Boolean(res.emailSent));
    toast.success(
      res.emailSent
        ? "Official invitation email sent!"
        : "Employee invitation created!"
    );
  }

  if (inviteLink) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-border bg-surface p-8 text-center space-y-5">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
        <h1 className="text-xl font-bold">Invitation Ready</h1>
        <p className="text-sm text-muted-foreground">
          {emailSent
            ? `An official HTML invitation email has been sent to ${email}.`
            : `Share this official onboarding link with ${fullName} (${email}) or send it directly via Gmail. It expires in 7 days.`}
        </p>
        <div className="flex items-center gap-2 rounded-xl border border-border bg-muted/40 p-3 text-left">
          <code className="flex-1 truncate text-xs">{inviteLink}</code>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              void navigator.clipboard.writeText(inviteLink);
              toast.success("Invite link copied");
            }}
          >
            <Copy className="h-3.5 w-3.5" />
          </Button>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          {gmailUrl && (
            <Button asChild type="button">
              <a href={gmailUrl} target="_blank" rel="noopener noreferrer">
                Send Official Invite via Gmail
              </a>
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/dashboard/staff")}
          >
            Back to Staff Directory
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard/staff">
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Staff Directory
          </Link>
        </Button>
        <div>
          <h1 className="text-xl font-bold">Add &amp; Invite Employee</h1>
          <p className="text-xs text-muted-foreground">Step {step} of 4</p>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-surface p-6 space-y-5">
        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
              Step 1 — Personal Information
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Full Name *</Label>
                <Input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="E.g. Priya Sharma"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Work Email *</Label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="priya@restaurant.in"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Phone Number</Label>
                <Input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Emergency Contact</Label>
                <Input
                  value={emergencyContact}
                  onChange={(e) => setEmergencyContact(e.target.value)}
                  placeholder="Name & phone"
                />
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
              Step 2 — Employment Details
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Employee ID *</Label>
                <Input
                  value={employeeCode}
                  onChange={(e) => setEmployeeCode(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Job Title *</Label>
                <Input
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Department</Label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-sm"
                >
                  {DEPARTMENT_OPTIONS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Employment Type</Label>
                <select
                  value={employmentType}
                  onChange={(e) =>
                    setEmploymentType(e.target.value as EmploymentType)
                  }
                  className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-sm"
                >
                  {EMPLOYMENT_TYPE_OPTIONS.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Joining Date</Label>
                <Input
                  type="date"
                  value={joiningDate}
                  onChange={(e) => setJoiningDate(e.target.value)}
                />
              </div>
              {isOwner && (
                <div className="space-y-1.5">
                  <Label>Monthly Salary (₹, Owner Only)</Label>
                  <Input
                    type="number"
                    min={0}
                    value={salaryMonthly}
                    onChange={(e) => setSalaryMonthly(e.target.value)}
                    placeholder="25000"
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
              Step 3 — Role &amp; Outlets
            </h2>
            <div className="space-y-1.5">
              <Label>Role *</Label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as OrganisationRole)}
                className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-sm"
              >
                <option value="waiter">Waiter / Floor Staff</option>
                <option value="kitchen_staff">Kitchen Staff</option>
                <option value="cashier">Cashier</option>
                <option value="restaurant_manager">Outlet Manager</option>
                {isOwner && (
                  <option value="restaurant_owner">Organisation Owner</option>
                )}
              </select>
            </div>

            <div className="space-y-2">
              <Label>Assign Outlets *</Label>
              <div className="grid gap-2 sm:grid-cols-2">
                {outlets.map((o) => (
                  <label
                    key={o.id}
                    className="flex items-center gap-2 rounded-lg border border-border p-2.5 text-sm cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={outletIds.includes(o.id)}
                      onChange={() => toggleOutlet(o.id)}
                    />
                    <span>{o.name}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Reporting Manager (optional)</Label>
              <select
                value={reportingManagerId}
                onChange={(e) => setReportingManagerId(e.target.value)}
                className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-sm"
              >
                <option value="">None</option>
                {existingEmployees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.full_name} ({emp.job_title})
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-3 text-sm">
            <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
              Step 4 — Review &amp; Invite
            </h2>
            <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-1.5">
              <p>
                <strong>Name:</strong> {fullName} ({employeeCode})
              </p>
              <p>
                <strong>Email:</strong> {email}
              </p>
              <p>
                <strong>Role &amp; Dept:</strong> {role} • {jobTitle} (
                {department})
              </p>
              <p>
                <strong>Outlets:</strong>{" "}
                {outlets
                  .filter((o) => outletIds.includes(o.id))
                  .map((o) => o.name)
                  .join(", ")}
              </p>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-border pt-4">
          <Button
            type="button"
            variant="outline"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
          >
            Back
          </Button>
          {step < 4 ? (
            <Button
              type="button"
              onClick={() => setStep((s) => Math.min(4, s + 1))}
              className="bg-[#E62E4D] text-white hover:bg-[#D12240]"
            >
              Continue
            </Button>
          ) : (
            <Button
              type="button"
              disabled={submitting}
              onClick={() => void handleSubmit()}
              className="bg-[#E62E4D] text-white hover:bg-[#D12240]"
            >
              {submitting ? (
                <>
                  <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                  Sending...
                </>
              ) : (
                "Create & Generate Invite"
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
