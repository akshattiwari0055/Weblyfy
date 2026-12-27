import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function sanitizeRedirectPath(rawNext: string | null): string {
  if (!rawNext || !rawNext.startsWith("/") || rawNext.startsWith("//")) {
    return "/overview";
  }
  return rawNext;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedProto = request.headers.get("x-forwarded-proto") ?? "https";
  const isLocalEnv = process.env.NODE_ENV === "development";
  const redirectOrigin =
    !isLocalEnv && forwardedHost
      ? `${forwardedProto}://${forwardedHost}`
      : origin;

  const code = searchParams.get("code");
  const errorDescription =
    searchParams.get("error_description") ?? searchParams.get("error");
  const next = sanitizeRedirectPath(searchParams.get("next"));

  if (errorDescription) {
    const loginUrl = new URL("/login", redirectOrigin);
    loginUrl.searchParams.set("error", errorDescription);
    return NextResponse.redirect(loginUrl);
  }

  if (!code) {
    const loginUrl = new URL("/login", redirectOrigin);
    loginUrl.searchParams.set("error", "Missing authentication code.");
    return NextResponse.redirect(loginUrl);
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    const loginUrl = new URL("/login", redirectOrigin);
    loginUrl.searchParams.set("error", "Supabase is not configured.");
    return NextResponse.redirect(loginUrl);
  }

  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    const loginUrl = new URL("/login", redirectOrigin);
    loginUrl.searchParams.set(
      "error",
      error.message || "Unable to verify authentication session."
    );
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.redirect(new URL(next, redirectOrigin));
}
