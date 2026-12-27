"use client";

import * as React from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error("GlobalError:", error);
  }, [error]);

  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-6 text-[#111827]">
        <div className="w-full max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-6 text-center shadow-xs space-y-4">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFF1F3] text-lg font-bold text-[#E62E4D]">
            !
          </div>
          <h2 className="text-lg font-bold">Something went wrong</h2>
          <p className="text-xs text-[#64748B]">
            A temporary connection issue occurred. Tap below to reload cleanly.
          </p>
          <div className="flex justify-center gap-2">
            <button
              type="button"
              onClick={() => reset()}
              className="rounded-lg bg-[#E62E4D] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
            >
              Try Again
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-lg border border-[#E5E7EB] bg-white px-4 py-2 text-xs font-semibold text-[#111827]"
            >
              Reload Page
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
