export type UsoFicha = {
  categoria: string;
  descripcion: string;
  parte: string;
  fuente: string;
};

export type FotoFicha = {
  src: string;
  srcPequena: string;
  alt: string;
  autor: string;
  licencia: string;
};

export type ContenidoFicha = {
  autoridad: string;
  familia: string;
  resumen: string;
  paises: string[];
  distribucionFuente?: string;
  morfologia?: string;
  habitat?: string;
  usos: UsoFicha[];
  conservacion?: string;
  cultivo?: string;
  curiosidades?: string;
  foto?: FotoFicha;
};

export type Parada = {
  /** Identificador del individuo en la base. No existe en el borrador local. */
  individuoId?: string;
  orden: number;
  codigo: string;
  nombreComun: string;
  otrosNombres: string[];
  nombreCientifico: string;
  indicacion: string;
  /** Posición del individuo. Falta si el equipo todavía no la registró. */
  lat?: number;
  lon?: number;
  /** Precisión del GPS en metros. Vacía si no se midió. */
  precisionM?: number;
  /** Coordenada de desarrollo: no es la posición real de la planta. */
  coordenadaPlaceholder?: boolean;
  ficha?: ContenidoFicha;
};

/** Con precisión peor que esto (o sin medir) la tarjeta muestra la indicación escrita. */
export const PRECISION_MAXIMA_M = 15;

export function tienePosicion(parada: Parada): parada is Parada & { lat: number; lon: number } {
  return Number.isFinite(parada.lat) && Number.isFinite(parada.lon);
}

export function necesitaIndicacion(parada: Parada) {
  return (
    parada.coordenadaPlaceholder === true ||
    parada.precisionM === undefined ||
    parada.precisionM > PRECISION_MAXIMA_M
  );
}

/** Distancia en metros entre dos puntos (fórmula de Haversine). */
export function distanciaM(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLon = (b.lon - a.lon) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371008.8 * Math.asin(Math.sqrt(h));
}

export type Especie = {
  codigo: string;
  nombreComun: string;
  nombreCientifico: string;
  orden: number;
  fotoPequena?: string;
};

export function normalizar(texto: string) {
  return texto.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("es");
}

function numeroCodigo(codigo: string) {
  const numero = Number(codigo.replace(/^PC-/i, ""));
  return Number.isFinite(numero) ? numero : Number.MAX_SAFE_INTEGER;
}

function tokenCoincide(token: string, consulta: string) {
  if (token === consulta) return true;
  if (!token.startsWith(consulta)) return false;
  const siguiente = token[consulta.length];
  return siguiente === undefined || siguiente === " ";
}

export function paradaCoincide(parada: Parada, consulta: string) {
  const buscada = normalizar(consulta.trim());
  if (!buscada) return true;
  const tokens = [parada.nombreComun, ...parada.otrosNombres, parada.nombreCientifico, parada.codigo];
  return tokens.some((token) => tokenCoincide(normalizar(token), buscada));
}

/** Una fila por especie. Si hay varios individuos, queda el de código menor. */
export function especiesDe(paradas: Parada[], consulta: string): Especie[] {
  const grupos = new Map<string, Parada[]>();
  for (const parada of paradas) {
    const grupo = grupos.get(parada.nombreCientifico) ?? [];
    grupo.push(parada);
    grupos.set(parada.nombreCientifico, grupo);
  }

  const especies: Especie[] = [];
  for (const grupo of grupos.values()) {
    if (!grupo.some((parada) => paradaCoincide(parada, consulta))) continue;
    const elegida = [...grupo].sort(
      (a, b) => numeroCodigo(a.codigo) - numeroCodigo(b.codigo) || a.orden - b.orden,
    )[0];
    especies.push({
      codigo: elegida.codigo,
      nombreComun: elegida.nombreComun,
      nombreCientifico: elegida.nombreCientifico,
      orden: Math.min(...grupo.map((parada) => parada.orden)),
      fotoPequena: elegida.ficha?.foto?.srcPequena,
    });
  }

  return especies.sort((a, b) => a.orden - b.orden);
}

export function siguienteParada(paradas: Parada[], codigo: string): Parada | "fin" | null {
  const ordenadas = [...paradas].sort((a, b) => a.orden - b.orden);
  const indice = ordenadas.findIndex((parada) => parada.codigo === codigo);
  if (indice < 0) return null;
  if (indice === ordenadas.length - 1) return "fin";
  return ordenadas[indice + 1];
}
