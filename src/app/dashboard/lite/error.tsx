"use client";

import * as React from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function LiteDashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error("LiteDashboardError:", error);
  }, [error]);

  return (
    <div className="mx-auto my-12 max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-6 text-center space-y-4">
      <h2 className="text-base font-bold text-[#111827]">
        Could not load this page
      </h2>
      <p className="text-xs text-[#64748B]">
        Your connection may have timed out. Try refreshing or returning to Home.
      </p>
      <div className="flex justify-center gap-2">
        <Button type="button" size="sm" onClick={() => reset()}>
          <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
          Try Again
        </Button>
        <Button asChild type="button" size="sm" variant="outline">
          <Link href="/dashboard/lite">Go to Home</Link>
        </Button>
      </div>
    </div>
  );
}
