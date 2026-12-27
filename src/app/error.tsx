"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error("Unhandled route error:", error);
  }, [error]);

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 py-12 text-center">
      <div className="max-w-md space-y-4 rounded-2xl border border-border bg-surface p-8 shadow-xs">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-xl font-bold tracking-tight text-foreground">
          Something went wrong
        </h1>
        <p className="text-sm text-muted-foreground">
          We hit an unexpected issue while loading this screen. You can try
          again or return to the home page.
        </p>
        {error.digest && (
          <p className="rounded-md bg-muted px-2.5 py-1 font-mono text-[11px] text-muted-foreground">
            Ref: {error.digest}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <Button type="button" size="sm" onClick={reset}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Try again
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/">Back home</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
