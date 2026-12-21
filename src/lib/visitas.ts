import { useMemo, useSyncExternalStore } from "react";
import type { Parada } from "./paradas";

const CLAVE = "palmcon.paradasVistas";
const EVENTO = "palmcon:vistas";

function interpretar(crudo: string | null) {
  try {
    if (!crudo) return [];
    const valor = JSON.parse(crudo) as unknown;
    if (!Array.isArray(valor)) return [];
    return valor.filter((item): item is string => typeof item === "string");
  } catch {
    return [];
  }
}

function crudo() {
  try {
    return localStorage.getItem(CLAVE);
  } catch {
    return null;
  }
}

function guardar(codigos: string[]) {
  try {
    if (codigos.length === 0) localStorage.removeItem(CLAVE);
    else localStorage.setItem(CLAVE, JSON.stringify(codigos));
  } catch {
    // El progreso es local. Si el navegador bloquea el almacenamiento, el recorrido sigue.
  }
  window.dispatchEvent(new Event(EVENTO));
}

export function leerVistas() {
  return interpretar(crudo());
}

export function marcarVista(codigo: string) {
  const limpio = codigo.trim();
  if (!limpio) return;
  const actuales = leerVistas();
  if (actuales.includes(limpio)) return;
  guardar([...actuales, limpio]);
}

/** Deshace "vista" en una parada, por si se abrió sin querer. */
export function quitarVista(codigo: string) {
  const actuales = leerVistas();
  if (!actuales.includes(codigo)) return;
  guardar(actuales.filter((item) => item !== codigo));
}

/** Borra todo el progreso de este teléfono. */
export function reiniciarVistas() {
  guardar([]);
}

function suscribir(aviso: () => void) {
  window.addEventListener(EVENTO, aviso);
  window.addEventListener("storage", aviso);
  return () => {
    window.removeEventListener(EVENTO, aviso);
    window.removeEventListener("storage", aviso);
  };
}

/** Lista de paradas vistas; se actualiza sola cuando cambia en cualquier pantalla. */
export function useVistas() {
  const texto = useSyncExternalStore(suscribir, () => crudo() ?? "", () => "");
  return useMemo(() => interpretar(texto), [texto]);
}

export function visitasDelCircuito(paradas: Parada[], vistas: string[]) {
  const codigos = new Set(paradas.map((parada) => parada.codigo));
  return vistas.filter((codigo) => codigos.has(codigo));
}
