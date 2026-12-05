import type { SupabaseClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL?.trim() ?? "";
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? "";

export const supabaseConfigured = url.length > 0 && anonKey.length > 0;

let cliente: Promise<SupabaseClient> | null = null;

/**
 * Carga el cliente solo cuando este entorno ya tiene proyecto. Hay una sola instancia:
 * varias pelean por la misma sesión guardada en el navegador.
 */
export function loadSupabase(): Promise<SupabaseClient | null> {
  if (!supabaseConfigured) {
    return Promise.resolve(null);
  }

  cliente ??= import("@supabase/supabase-js").then(({ createClient }) => createClient(url, anonKey));
  return cliente;
}
