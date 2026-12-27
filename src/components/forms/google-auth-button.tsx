"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface GoogleAuthButtonProps {
  nextPath?: string;
  label?: string;
}

export function GoogleAuthButton({
  nextPath = "/overview",
  label = "Continue with Google",
}: GoogleAuthButtonProps) {
  const [isLoading, setIsLoading] = React.useState(false);

  async function handleGoogleLogin() {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      toast.error("Supabase is not configured.");
      return;
    }

    setIsLoading(true);
    const origin = window.location.origin;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
      },
    });

    if (error) {
      setIsLoading(false);
      toast.error(error.message);
    }
  }

  return (
    <>
      <div className="relative flex items-center py-1">
        <span className="h-px flex-1 bg-white/[0.09]" aria-hidden="true" />
        <span className="px-3 text-[11px] font-medium uppercase tracking-[0.14em] text-zinc-500">
          OR
        </span>
        <span className="h-px flex-1 bg-white/[0.09]" aria-hidden="true" />
      </div>

      <button
        type="button"
        onClick={handleGoogleLogin}
        disabled={isLoading}
        aria-busy={isLoading || undefined}
        className="inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-lg border border-white/[0.12] bg-[#16161F] px-4 text-sm font-medium text-[#F4F4F6] transition-colors hover:border-white/25 hover:bg-[#1E1E29] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E92750]/60 disabled:pointer-events-none disabled:opacity-60 cursor-pointer"
      >
        {isLoading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin text-zinc-300" aria-hidden="true" />
            <span>Redirecting to Google...</span>
          </>
        ) : (
          <>
            {/* Official 4-color Google mark */}
            <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96Z"
              />
            </svg>
            <span>{label}</span>
          </>
        )}
      </button>
    </>
  );
}
