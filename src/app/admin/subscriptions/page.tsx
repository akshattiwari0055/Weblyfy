import type { Metadata } from "next";
import { AlertCircle, CheckCircle2, Clock, CreditCard, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DEMO_SUBSCRIPTIONS } from "@/constants/admin-demo";

export const metadata: Metadata = {
  title: "Subscriptions",
};

export default function AdminSubscriptionsPage() {
  const total = DEMO_SUBSCRIPTIONS.length;
  const active = DEMO_SUBSCRIPTIONS.filter((s) => s.status === "Active").length;
  const trial = DEMO_SUBSCRIPTIONS.filter((s) => s.status === "Trial").length;
  const expired = DEMO_SUBSCRIPTIONS.filter(
    (s) => s.status === "Expired"
  ).length;
  const mrr = DEMO_SUBSCRIPTIONS.filter((s) => s.status === "Active").reduce(
    (sum, s) => sum + s.amountInr,
    0
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        title="Subscriptions & Billing"
        description="Monitor SaaS plan distribution and recurring revenue across organisations."
        badge={<Badge variant="warning">Demo Preview</Badge>}
      />

      {/* Explicit Demo Notice */}
      <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-800 dark:text-amber-200">
        <AlertCircle
          className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
          aria-hidden="true"
        />
        <div>
          <p className="font-semibold">
            Demo Billing Preview — Payment Gateway Integration Pending
          </p>
          <p className="mt-0.5 opacity-90">
            Subscription records below are clearly labelled demo data. Live
            billing requires Stripe/Razorpay webhook tables and{" "}
            <code className="font-mono">organisation_subscriptions</code>{" "}
            persistence in a future module.
          </p>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label="Total" value={total} icon={CreditCard} tone="neutral" />
        <StatCard label="Active" value={active} icon={CheckCircle2} tone="success" />
        <StatCard label="Trial" value={trial} icon={Clock} tone="warning" />
        <StatCard label="Expired" value={expired} icon={XCircle} tone="accent" />
        <StatCard
          label="Monthly MRR"
          value={`₹${mrr.toLocaleString("en-IN")}`}
          icon={CreditCard}
          tone="info"
        />
      </div>

      {/* Subscriptions Table */}
      <TableContainer>
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Organisation</TableHead>
              <TableHead>Plan</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Start Date</TableHead>
              <TableHead>Renewal Date</TableHead>
              <TableHead className="text-right">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {DEMO_SUBSCRIPTIONS.map((sub) => (
              <TableRow key={sub.id}>
                <TableCell className="font-medium">{sub.organisation}</TableCell>
                <TableCell className="text-muted-foreground">{sub.plan}</TableCell>
                <TableCell>
                  <Badge
                    variant={
                      sub.status === "Active"
                        ? "success"
                        : sub.status === "Trial"
                        ? "warning"
                        : "destructive"
                    }
                  >
                    {sub.status}
                  </Badge>
                </TableCell>
                <TableCell className="font-mono text-muted-foreground tabular-nums">
                  {sub.startDate}
                </TableCell>
                <TableCell className="font-mono text-muted-foreground tabular-nums">
                  {sub.renewalDate}
                </TableCell>
                <TableCell className="text-right font-mono font-medium tabular-nums">
                  ₹{sub.amountInr.toLocaleString("en-IN")}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </div>
  );
}
