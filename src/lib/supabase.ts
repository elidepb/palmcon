const url = import.meta.env.VITE_SUPABASE_URL?.trim() ?? "";
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? "";

export const supabaseConfigured = url.length > 0 && anonKey.length > 0;

/** Carga el cliente solo cuando este entorno ya tiene proyecto. */
export function loadSupabase() {
  if (!supabaseConfigured) {
    return Promise.resolve(null);
  }

  return import("@supabase/supabase-js").then(({ createClient }) =>
    createClient(url, anonKey),
  );
}
