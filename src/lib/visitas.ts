import type { Parada } from "./paradas";

const CLAVE = "palmcon.paradasVistas";

export function leerVistas() {
  try {
    const guardado = localStorage.getItem(CLAVE);
    if (!guardado) return [];
    const valor = JSON.parse(guardado) as unknown;
    if (!Array.isArray(valor)) return [];
    return valor.filter((item): item is string => typeof item === "string");
  } catch {
    return [];
  }
}

export function marcarVista(codigo: string) {
  const limpio = codigo.trim();
  if (!limpio) return;
  const actuales = leerVistas();
  if (actuales.includes(limpio)) return;
  try {
    localStorage.setItem(CLAVE, JSON.stringify([...actuales, limpio]));
  } catch {
    // El progreso es local. Si el navegador bloquea el almacenamiento, el recorrido sigue.
  }
}

export function visitasDelCircuito(paradas: Parada[], vistas: string[]) {
  const codigos = new Set(paradas.map((parada) => parada.codigo));
  return vistas.filter((codigo) => codigos.has(codigo));
}
