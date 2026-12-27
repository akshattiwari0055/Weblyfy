import type { Metadata } from "next";
import Link from "next/link";
import { Store } from "lucide-react";
import { getAuthContext } from "@/lib/auth/session";
import { LiteBusinessWizard } from "@/components/lite/lite-business-wizard";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Register Your Business — Weblyfy Lite",
  description: "Set up your café, bakery, shop, salon, or local service on Weblyfy Lite.",
};

export default async function RegisterLiteBusinessPage() {
  const authCtx = await getAuthContext().catch(() => null);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#111827]">
      <header className="border-b border-[#E5E7EB] bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <Link href="/" className="flex items-center gap-2 font-bold text-[#111827]">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E62E4D] text-white">
              W
            </span>
            <span>WEBLYFY</span>
            <span className="rounded-full bg-[#FFF1F3] px-2 py-0.5 text-[10px] font-semibold text-[#E62E4D]">
              LITE
            </span>
          </Link>
          <div className="flex items-center gap-3">
            {authCtx ? (
              <span className="text-xs text-[#64748B]">{authCtx.email}</span>
            ) : (
              <Link
                href="/login?next=/register/business"
                className="text-xs font-semibold text-[#E62E4D] hover:underline"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-10">
        {!authCtx ? (
          <div className="mx-auto max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center space-y-5">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF1F3] text-[#E62E4D]">
              <Store className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#111827]">
                Create your Weblyfy account first
              </h1>
              <p className="mt-1.5 text-sm text-[#64748B]">
                Sign in or create a free account so your business is securely linked to you.
              </p>
            </div>
            <div className="flex flex-col gap-2.5">
              <Button asChild className="w-full">
                <Link href="/register?next=/register/business">Create Free Account</Link>
              </Button>
              <Button asChild variant="outline" className="w-full">
                <Link href="/login?next=/register/business">I Already Have an Account</Link>
              </Button>
            </div>
          </div>
        ) : (
          <LiteBusinessWizard
            defaultOwnerName={authCtx.profile?.full_name ?? ""}
            defaultEmail={authCtx.email}
          />
        )}
      </main>
    </div>
  );
}
