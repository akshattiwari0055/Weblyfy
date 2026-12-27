import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseEnv } from "@/lib/supabase/env";

const AUTH_ROUTES = [
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
];

const PROTECTED_PREFIXES = [
  "/overview",
  "/onboarding",
  "/pending-approval",
  "/dashboard",
  "/admin",
  "/kitchen",
  "/staff",
  "/pos",
  "/customer",
];

export async function updateSessionAndGuard(request: NextRequest) {
  let response = NextResponse.next({
    request,
  });

  const { isConfigured, url, anonKey } = getSupabaseEnv();
  const pathname = request.nextUrl.pathname;

  const isProtectedRoute = PROTECTED_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix)
  );
  const isAuthRoute =
    pathname !== "/register/restaurant" &&
    pathname !== "/register/business" &&
    AUTH_ROUTES.some((route) => pathname.startsWith(route));

  // If Supabase is not configured yet, allow auth/marketing pages so users see the setup notice,
  // and redirect protected dashboard routes to /login with a setup banner.
  if (!isConfigured || !url || !anonKey) {
    if (isProtectedRoute) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.searchParams.set("setup", "required");
      return NextResponse.redirect(loginUrl);
    }
    return response;
  }

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        response = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  // Always validate the user with getUser() on the server — never trust getSession() alone.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && isProtectedRoute) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (user && isAuthRoute && !pathname.startsWith("/reset-password")) {
    const overviewUrl = request.nextUrl.clone();
    overviewUrl.pathname = "/overview";
    overviewUrl.search = "";
    return NextResponse.redirect(overviewUrl);
  }

  return response;
}
