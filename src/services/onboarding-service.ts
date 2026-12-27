import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  ApplicationReviewHistoryItem,
  PlatformNotification,
  RestaurantApplication,
  RestaurantApplicationDocument,
  RestaurantApplicationOutlet,
} from "@/types/database";

export interface FullRestaurantApplication {
  application: RestaurantApplication;
  outlets: RestaurantApplicationOutlet[];
  documents: RestaurantApplicationDocument[];
  history: ApplicationReviewHistoryItem[];
}

export async function getApplicantLatestApplication(): Promise<FullRestaurantApplication | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: app } = await supabase
    .from("restaurant_applications")
    .select("*")
    .eq("applicant_user_id", user.id)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!app) return null;

  const [outletsRes, docsRes, historyRes] = await Promise.all([
    supabase
      .from("restaurant_application_outlets")
      .select("*")
      .eq("application_id", app.id)
      .order("created_at", { ascending: true }),
    supabase
      .from("restaurant_application_documents")
      .select("*")
      .eq("application_id", app.id)
      .order("created_at", { ascending: true }),
    supabase
      .from("application_review_history")
      .select("*")
      .eq("application_id", app.id)
      .order("created_at", { ascending: false }),
  ]);

  return {
    application: app as RestaurantApplication,
    outlets: (outletsRes.data as RestaurantApplicationOutlet[] | null) ?? [],
    documents:
      (docsRes.data as RestaurantApplicationDocument[] | null) ?? [],
    history:
      (historyRes.data as ApplicationReviewHistoryItem[] | null) ?? [],
  };
}

export async function getUserNotifications(): Promise<PlatformNotification[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(20);

  return (data as PlatformNotification[] | null) ?? [];
}

export async function getAdminOnboardingApplications(): Promise<
  RestaurantApplication[]
> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("restaurant_applications")
    .select("*")
    .neq("status", "draft")
    .order("submitted_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });

  return (data as RestaurantApplication[] | null) ?? [];
}

export async function getAdminOnboardingApplicationById(
  applicationId: string
): Promise<FullRestaurantApplication | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data: app } = await supabase
    .from("restaurant_applications")
    .select("*")
    .eq("id", applicationId)
    .maybeSingle();

  if (!app) return null;

  const [outletsRes, docsRes, historyRes] = await Promise.all([
    supabase
      .from("restaurant_application_outlets")
      .select("*")
      .eq("application_id", applicationId)
      .order("created_at", { ascending: true }),
    supabase
      .from("restaurant_application_documents")
      .select("*")
      .eq("application_id", applicationId)
      .order("created_at", { ascending: true }),
    supabase
      .from("application_review_history")
      .select("*")
      .eq("application_id", applicationId)
      .order("created_at", { ascending: false }),
  ]);

  return {
    application: app as RestaurantApplication,
    outlets: (outletsRes.data as RestaurantApplicationOutlet[] | null) ?? [],
    documents:
      (docsRes.data as RestaurantApplicationDocument[] | null) ?? [],
    history:
      (historyRes.data as ApplicationReviewHistoryItem[] | null) ?? [],
  };
}
