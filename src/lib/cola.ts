import { loadSupabase, supabaseConfigured } from "./supabase";

/**
 * Cola local de encuestas y eventos. Todo se guarda primero en el teléfono y se envía
 * cuando hay base y señal, para que una caída de red en el vivero no pierda nada.
 */
export type Tabla = "encuestas" | "eventos_uso";
export type Pendiente = { id: string; tabla: Tabla; fila: Record<string, unknown> };

const CLAVE = "palmcon.cola";
const MAXIMO = 200;
let enviando = false;

export function leerCola(): Pendiente[] {
  try {
    const guardado = localStorage.getItem(CLAVE);
    if (!guardado) return [];
    const valor = JSON.parse(guardado) as unknown;
    if (!Array.isArray(valor)) return [];
    return valor.filter(
      (item): item is Pendiente =>
        !!item &&
        typeof item === "object" &&
        typeof (item as Pendiente).id === "string" &&
        ((item as Pendiente).tabla === "encuestas" || (item as Pendiente).tabla === "eventos_uso") &&
        typeof (item as Pendiente).fila === "object",
    );
  } catch {
    return [];
  }
}

function guardarCola(cola: Pendiente[]) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(cola));
  } catch {
    // Sin almacenamiento no hay cola: lo que no se envió ahora se pierde.
  }
}

export function encolar(tabla: Tabla, fila: Record<string, unknown>) {
  const cola = leerCola();
  cola.push({ id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`, tabla, fila });
  // Si por falta de señal se acumula demasiado, se descartan primero los eventos más viejos.
  while (cola.length > MAXIMO) {
    const indice = cola.findIndex((item) => item.tabla === "eventos_uso");
    cola.splice(indice >= 0 ? indice : 0, 1);
  }
  guardarCola(cola);
  void enviarCola();
}

/** Envía lo pendiente en orden. Se detiene en el primer fallo de red y reintenta después. */
export async function enviarCola() {
  if (!supabaseConfigured || enviando || typeof navigator === "undefined" || navigator.onLine === false) return;
  enviando = true;
  try {
    const supabase = await loadSupabase();
    if (!supabase) return;
    for (const item of leerCola()) {
      const { error } = await supabase.from(item.tabla).insert(item.fila);
      // 23505: ya estaba registrada (la misma sesión no se cuenta dos veces). Se da por enviada.
      if (error && error.code !== "23505") {
        const rechazada = /^(22|23|42)/.test(error.code ?? "") || error.code === "PGRST204";
        if (!rechazada) break; // red o servidor caído: se reintenta más tarde
      }
      guardarCola(leerCola().filter((otro) => otro.id !== item.id));
    }
  } catch {
    // Sin red: queda en la cola.
  } finally {
    enviando = false;
  }
}

export function iniciarCola() {
  void enviarCola();
  window.addEventListener("online", () => void enviarCola());
}
