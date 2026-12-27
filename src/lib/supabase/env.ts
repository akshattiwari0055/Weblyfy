export interface SupabaseEnvStatus {
  isConfigured: boolean;
  url: string | null;
  anonKey: string | null;
  googleAuthEnabled: boolean;
}

export function getSupabaseEnv(): SupabaseEnvStatus {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || null;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || null;
  const googleAuthEnabled =
    process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED === "true";

  const isValidUrl =
    Boolean(url) &&
    (url!.startsWith("https://") || url!.startsWith("http://"));

  return {
    isConfigured: Boolean(isValidUrl && anonKey),
    url,
    anonKey,
    googleAuthEnabled,
  };
}
