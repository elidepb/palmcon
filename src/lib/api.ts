/** Dirección de la API del piloto. Por defecto es el mismo servidor que entrega la web. */
export const API = (import.meta.env.VITE_API_URL?.trim() || "/api").replace(/\/$/, "");

/** Espera máxima a la API: en el vivero la señal es mala y no debe trabar la pantalla. */
export async function pedir(ruta: string, init: RequestInit = {}, esperaMs = 8000) {
  const control = new AbortController();
  const temporizador = window.setTimeout(() => control.abort(), esperaMs);
  try {
    return await fetch(`${API}${ruta}`, { ...init, signal: control.signal });
  } finally {
    window.clearTimeout(temporizador);
  }
}
