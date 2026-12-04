import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js";
import { configureAdminTokenProvider } from "../../api/admin/adminApi.config.ts";
import { isAdminAuthConfigured } from "./admin-auth.config.ts";

let client: SupabaseClient | undefined;

export function getAdminSupabaseClient(): SupabaseClient {
  if (client) return client;
  if (!isAdminAuthConfigured()) {
    throw new Error("Admin Authentication configuration is unavailable.");
  }

  const environment = (import.meta as ImportMeta & {
    env?: { VITE_ADMIN_SUPABASE_URL?: string; VITE_ADMIN_SUPABASE_PUBLISHABLE_KEY?: string };
  }).env;
  const supabaseUrl = environment?.VITE_ADMIN_SUPABASE_URL;
  const publishableKey = environment?.VITE_ADMIN_SUPABASE_PUBLISHABLE_KEY;
  if (!supabaseUrl || !publishableKey) {
    throw new Error("Admin Authentication configuration is unavailable.");
  }

  client = createClient(supabaseUrl, publishableKey, {
    auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
  });
  configureAdminTokenProvider(async () => {
    const { data, error } = await client!.auth.getSession();
    if (error) throw error;
    return data.session?.access_token ?? null;
  });
  return client;
}

export type AdminAuthSession = Session;
