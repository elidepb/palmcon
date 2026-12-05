import { encolar } from "./cola";
import { sesionAnonima } from "./sesion";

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
 * nombre ni teléfono. 
 */
export function registrarEscaneo(codigo: string | undefined) {
  if (!codigo || repetido(`escaneo:${codigo}`)) return;
  encolar("eventos_uso", {
    tipo: "escaneo",
    codigo,
    sesion_anonima: sesionAnonima(),
    ocurrido_en: new Date().toISOString(),
  });
}

export function registrarVistaDeMapa() {
  if (repetido("vista_de_mapa")) return;
  encolar("eventos_uso", {
    tipo: "vista_de_mapa",
    sesion_anonima: sesionAnonima(),
    ocurrido_en: new Date().toISOString(),
  });
}
