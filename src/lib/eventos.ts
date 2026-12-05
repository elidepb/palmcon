import { encolar } from "./cola";
import { sesionAnonima } from "./sesion";
import { supabaseConfigured } from "./supabase";

const recientes = new Map<string, number>();
const VENTANA_MS = 30_000;

function repetido(clave: string) {
  const ahora = Date.now();
  const antes = recientes.get(clave);
  if (antes !== undefined && ahora - antes < VENTANA_MS) return true;
  recientes.set(clave, ahora);
  return false;
}

/**
 * Eventos anónimos: solo el tipo, el individuo, la hora y la sesión. Nunca ubicación,
 * nombre ni teléfono. Sin base conectada no se registra nada.
 */
export function registrarEscaneo(individuoId: string | undefined) {
  if (!supabaseConfigured || !individuoId || repetido(`escaneo:${individuoId}`)) return;
  encolar("eventos_uso", {
    tipo: "escaneo",
    individuo_id: individuoId,
    sesion_anonima: sesionAnonima(),
    ocurrido_en: new Date().toISOString(),
  });
}

export function registrarVistaDeMapa() {
  if (!supabaseConfigured || repetido("vista_de_mapa")) return;
  encolar("eventos_uso", {
    tipo: "vista_de_mapa",
    sesion_anonima: sesionAnonima(),
    ocurrido_en: new Date().toISOString(),
  });
}
