"use server";

import { revalidatePath } from "next/cache";
import { requireAuthContext } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface OnboardingGuideRecord {
  id: string;
  user_id: string;
  business_id: string;
  onboarding_version: number;
  welcome_completed: boolean;
  welcome_dismissed: boolean;
  experience_selected: "lite" | "pro" | null;
  active_guide: string | null;
  active_step_index: number;
  completed_steps: string[];
  dismissed_guides: string[];
  checklist_state: Record<string, unknown>;
  last_active_at: string;
  completed_at: string | null;
}

export async function getOnboardingGuideStateAction(
  businessId: string
): Promise<OnboardingGuideRecord | null> {
  const ctx = await requireAuthContext();
  const supabase = await createSupabaseServerClient();
  if (!supabase || !businessId) return null;

  const { data } = await supabase
    .from("user_onboarding_guides")
    .select("*")
    .eq("user_id", ctx.userId)
    .eq("business_id", businessId)
    .maybeSingle();

  return (data as OnboardingGuideRecord | null) ?? null;
}

export async function saveOnboardingGuideStateAction(
  businessId: string,
  patch: {
    welcome_completed?: boolean;
    welcome_dismissed?: boolean;
    experience_selected?: "lite" | "pro" | null;
    active_guide?: string | null;
    active_step_index?: number;
    completed_steps?: string[];
    dismissed_guides?: string[];
    checklist_state?: Record<string, unknown>;
    completed_at?: string | null;
  }
) {
  const ctx = await requireAuthContext();
  const supabase = await createSupabaseServerClient();
  if (!supabase || !businessId) return { error: "Not configured" };

  const { error } = await supabase.from("user_onboarding_guides").upsert(
    {
      user_id: ctx.userId,
      business_id: businessId,
      ...patch,
      last_active_at: new Date().toISOString(),
    },
    { onConflict: "user_id,business_id" }
  );

  if (error) return { error: error.message };
  return { success: true };
}

export async function trackOnboardingEventAction(params: {
  businessId: string;
  eventName: string;
  guideId?: string | null;
  stepId?: string | null;
  metadata?: Record<string, unknown>;
}) {
  try {
    const ctx = await requireAuthContext();
    const supabase = await createSupabaseServerClient();
    if (!supabase || !params.businessId) return;

    await supabase.from("onboarding_analytics_events").insert({
      user_id: ctx.userId,
      business_id: params.businessId,
      event_name: params.eventName,
      guide_id: params.guideId ?? null,
      step_id: params.stepId ?? null,
      metadata: params.metadata ?? {},
    });
  } catch {
    // Non-blocking analytics
  }
}

export async function selectBusinessExperienceAction(params: {
  businessId: string;
  experience: "lite" | "pro";
}) {
  const ctx = await requireAuthContext();
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase.from("user_onboarding_guides").upsert(
    {
      user_id: ctx.userId,
      business_id: params.businessId,
      welcome_completed: true,
      experience_selected: params.experience,
      last_active_at: new Date().toISOString(),
    },
    { onConflict: "user_id,business_id" }
  );

  if (error) return { error: error.message };

  await trackOnboardingEventAction({
    businessId: params.businessId,
    eventName: "experience_selected",
    metadata: { experience: params.experience },
  });

  revalidatePath("/dashboard/lite");
  revalidatePath("/dashboard");
  return { success: true };
}
