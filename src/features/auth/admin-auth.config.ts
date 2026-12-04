import { isAdminApiConfigured } from "../../api/admin/adminApi.config.ts";

type AdminAuthEnvironment = {
  VITE_ADMIN_SUPABASE_URL?: string;
  VITE_ADMIN_SUPABASE_PUBLISHABLE_KEY?: string;
};

export function isBrowserSafeSupabaseKey(value: string): boolean {
  if (value.startsWith("sb_publishable_") && value.length > "sb_publishable_".length) {
    return true;
  }

  const parts = value.split(".");
  if (parts.length !== 3) return false;
  try {
    const payload = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const decoded = atob(payload.padEnd(Math.ceil(payload.length / 4) * 4, "="));
    return (JSON.parse(decoded) as { role?: unknown }).role === "anon";
  } catch {
    return false;
  }
}

export function isValidAdminSupabaseConfig(
  urlValue: string | undefined,
  keyValue: string | undefined,
): boolean {
  if (!urlValue || !keyValue || !isBrowserSafeSupabaseKey(keyValue)) return false;
  try {
    const url = new URL(urlValue);
    return (
      url.protocol === "https:" &&
      url.hostname.endsWith(".supabase.co") &&
      url.pathname === "/" &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash
    );
  } catch {
    return false;
  }
}

export function isAdminAuthConfigured(
  environment: AdminAuthEnvironment = (import.meta as ImportMeta & { env?: AdminAuthEnvironment }).env ?? {},
): boolean {
  return (
    isAdminApiConfigured() &&
    isValidAdminSupabaseConfig(
      environment.VITE_ADMIN_SUPABASE_URL,
      environment.VITE_ADMIN_SUPABASE_PUBLISHABLE_KEY,
    )
  );
}
