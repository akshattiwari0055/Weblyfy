"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error("Dashboard route error:", error);
  }, [error]);

  return (
    <div className="mx-auto max-w-lg py-12 text-center">
      <div className="space-y-4 rounded-2xl border border-border bg-surface p-8 shadow-xs">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
        </div>
        <h2 className="text-lg font-semibold text-foreground">
          Unable to load this workspace view
        </h2>
        <p className="text-sm text-muted-foreground">
          Your session and data are safe. Try reloading this view or head back
          to the overview.
        </p>
        {error.digest && (
          <p className="mx-auto w-fit rounded bg-muted px-2.5 py-1 font-mono text-[11px] text-muted-foreground">
            Ref: {error.digest}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <Button type="button" size="sm" onClick={reset}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Retry
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/overview">Back to overview</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
