import { tienePosicion, type Parada } from "./paradas";

/** Recinto local en metros. El origen es el centro del claro. */

export const MITAD_RECINTO = 20;
export const ALTURA_CAMARA = 1.65;
export const VELOCIDAD_CAMINAR = 4.2;
const M_POR_GRADO_LAT = 110_574;
const MARGEN_PARADA = 3.4;
const SENDERO_X = 3.15;

export type ModoCamara = "orbita" | "caminar";

export type MovimientoTactil = {
  adelante: boolean;
  atras: boolean;
  izquierda: boolean;
  derecha: boolean;
};

export const MOVIMIENTO_QUIETO: MovimientoTactil = {
  adelante: false,
  atras: false,
  izquierda: false,
  derecha: false,
};

export type PuntoPlano = { x: number; z: number };

export type ParadaEnPlano = {
  parada: Parada;
  x: number;
  z: number;
  vista: boolean;
};

export function limitarAlRecinto(x: number, z: number, margen = 1.2) {
  const tope = MITAD_RECINTO - margen;
  return {
    x: Math.min(tope, Math.max(-tope, x)),
    z: Math.min(tope, Math.max(-tope, z)),
  };
}

function metrosPorGradoLon(lat: number) {
  return 111_320 * Math.cos((lat * Math.PI) / 180);
}

/** Huecos a los lados del sendero, en el orden del circuito, cuando no hay lat/lon. */
export function posicionesEnSendero(cantidad: number, margen = MARGEN_PARADA): PuntoPlano[] {
  if (cantidad <= 0) return [];
  const z0 = -(MITAD_RECINTO - margen);
  const z1 = MITAD_RECINTO - margen;
  return Array.from({ length: cantidad }, (_, indice) => {
    const t = cantidad === 1 ? 0.5 : indice / (cantidad - 1);
    return {
      x: indice % 2 === 0 ? -SENDERO_X : SENDERO_X,
      z: z0 + t * (z1 - z0),
    };
  });
}

/**
 * lat/lon respecto al centro del conjunto, escalado para caber en el recinto.
 * Sin posición: un hueco del sendero según `orden`.
 */
export function posicionesEnPlano(paradas: Parada[], margen = MARGEN_PARADA): Map<string, PuntoPlano> {
  const resultado = new Map<string, PuntoPlano>();
  const conGps = paradas.filter(tienePosicion);

  if (conGps.length > 0) {
    const centroLat = conGps.reduce((suma, parada) => suma + parada.lat, 0) / conGps.length;
    const centroLon = conGps.reduce((suma, parada) => suma + parada.lon, 0) / conGps.length;
    const mLon = metrosPorGradoLon(centroLat);
    const locales = conGps.map((parada) => ({
      codigo: parada.codigo,
      este: (parada.lon - centroLon) * mLon,
      norte: (parada.lat - centroLat) * M_POR_GRADO_LAT,
    }));
    const maxAbs = Math.max(
      margen,
      ...locales.flatMap((punto) => [Math.abs(punto.este), Math.abs(punto.norte)]),
    );
    const escala = (MITAD_RECINTO - margen) / maxAbs;
    for (const punto of locales) {
      resultado.set(punto.codigo, limitarAlRecinto(punto.este * escala, -punto.norte * escala, margen));
    }
  }

  const sinGps = paradas.filter((parada) => !resultado.has(parada.codigo)).sort((a, b) => a.orden - b.orden);
  const huecos = posicionesEnSendero(sinGps.length, margen);
  sinGps.forEach((parada, indice) => {
    resultado.set(parada.codigo, huecos[indice]);
  });

  return resultado;
}

export function paradasEnPlano(paradas: Parada[], vistas: string[]): ParadaEnPlano[] {
  const puntos = posicionesEnPlano(paradas);
  const vistasSet = new Set(vistas);
  return [...paradas]
    .sort((a, b) => a.orden - b.orden)
    .map((parada) => {
      const punto = puntos.get(parada.codigo) ?? { x: 0, z: 0 };
      return {
        parada,
        x: punto.x,
        z: punto.z,
        vista: vistasSet.has(parada.codigo),
      };
    });
}

export function hayWebGL() {
  try {
    const lienzo = document.createElement("canvas");
    return Boolean(lienzo.getContext("webgl2") || lienzo.getContext("webgl"));
  } catch {
    return false;
  }
}
