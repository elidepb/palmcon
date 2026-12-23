import type { Parada } from "./paradas";
import { ESPECIE_GENERICA, ESPECIES_3D, type SpecEspecie3d } from "../data/especies3d";

export type { SpecEspecie3d };

/** Nombre científico a dos palabras, en minúsculas. */
export function claveEspecie(nombreCientifico?: string) {
  return (nombreCientifico ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .split(" ")
    .slice(0, 2)
    .join(" ");
}

export function specDeEspecie(nombreCientifico?: string): SpecEspecie3d {
  const clave = claveEspecie(nombreCientifico);
  return ESPECIES_3D[clave] ?? ESPECIE_GENERICA;
}

export function specDeParada(parada: Pick<Parada, "nombreCientifico">) {
  return specDeEspecie(parada.nombreCientifico);
}

/** Altura de la malla en el recinto. Conserva proporciones entre especies; no es la altura real. */
export function alturaVisualPalmera(alturaM?: number, spec?: SpecEspecie3d) {
  const real = alturaM !== undefined && Number.isFinite(alturaM) ? alturaM : (spec?.alturaRefM ?? 12);
  const piso = spec?.pisoVisual ?? 1.55;
  const techo = spec?.techoVisual ?? 7.6;
  return Math.min(techo, Math.max(piso, real * 0.36));
}

export function hashTexto(texto: string) {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i += 1) {
    h = Math.imul(h ^ texto.charCodeAt(i), 16777619);
  }
  return h >>> 0;
}

/** Generador determinista; el mismo id de parada da siempre el mismo boceto. */
export function rng(semilla: number) {
  let estado = (semilla % 2147483646) + 1;
  return () => {
    estado = (estado * 16807) % 2147483647;
    return (estado - 1) / 2147483646;
  };
}
