"use client";

import * as React from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function PublicBusinessError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error("PublicBusinessError:", error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-4">
      <div className="w-full max-w-sm rounded-2xl border border-[#E5E7EB] bg-white p-6 text-center space-y-4">
        <h2 className="text-base font-bold text-[#111827]">
          Temporary connection issue
        </h2>
        <p className="text-xs text-[#64748B]">
          Please tap Try Again to reload the menu and your cart.
        </p>
        <div className="flex justify-center gap-2">
          <Button type="button" size="sm" onClick={() => reset()}>
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Try Again
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => window.location.reload()}
          >
            Reload
          </Button>
        </div>
      </div>
    </div>
  );
}
