import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Import Customers",
};

export default function DashboardCustomerImportPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard/customers">
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Customers
          </Link>
        </Button>
        <h1 className="text-xl font-bold">Import Customers</h1>
      </div>

      <div className="rounded-2xl border border-border bg-surface p-6 space-y-4">
        <Upload className="h-8 w-8 text-[#E62E4D]" />
        <h2 className="font-semibold">CSV Customer Onboarding</h2>
        <p className="text-sm text-muted-foreground">
          To prevent duplicate customer merges and preserve marketing consent
          compliance, imported records require explicit{" "}
          <code>marketing_consent</code> status and unique phone/email per
          organisation. Use the Add Customer form or Supabase SQL import into{" "}
          <code>public.customers</code>.
        </p>
        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard/customers">Back to Directory</Link>
        </Button>
      </div>
    </div>
  );
}
