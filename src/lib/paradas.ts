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
  /** Página de donde viene la foto, para citarla. */
  origen?: string;
};

/** Cada foto local tiene una versión chica, con el mismo nombre y "-p" antes de la extensión. */
export function urlPequena(url: string) {
  return url.startsWith("/fotos/") ? url.replace(/\.jpg$/, "-p.jpg") : url;
}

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

/** Lo que se sabe de esa palmera en ese lugar, aparte de lo que se sabe de su especie. */
export type IndividuoFicha = {
  alturaM?: number;
  /** Etapa y estado visible: "Adulto con frutos", "Juvenil"… */
  estado?: string;
  /** Fecha ISO (AAAA-MM-DD) en que el equipo registró el ejemplar. */
  fechaRegistro?: string;
  observaciones?: string;
  identificadoPor?: string;
  /** Fecha ISO en que se identificó la especie y fuente taxonómica consultada (RF-13). */
  fechaIdentificacion?: string;
  fuenteTaxonomica?: string;
  verificada?: boolean;
  verificadoPor?: string;
};

export type Parada = {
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
  individuo?: IndividuoFicha;
  /** Texto y datos de demostración: todavía no los validó el equipo botánico. */
  ejemplo?: boolean;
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
  /** La parada que representa a la especie, con su ficha y su foto. */
  parada: Parada;
};

export function normalizar(texto: string) {
  return texto.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("es");
}

function numeroCodigo(codigo: string) {
  const numero = Number(codigo.replace(/^PC-/i, ""));
  return Number.isFinite(numero) ? numero : Number.MAX_SAFE_INTEGER;
}

function tokenCoincide(token: string, consulta: string, prefijo: boolean) {
  if (token === consulta) return true;
  if (!token.startsWith(consulta)) return false;
  if (prefijo) return true;
  const siguiente = token[consulta.length];
  return siguiente === undefined || siguiente === " ";
}

/**
 * Con `prefijo` falso solo cuenta el nombre completo o su primera(s) palabra(s): "aguaje" no trae
 * "aguajillo". Con `prefijo` verdadero basta el comienzo: "agua" trae las dos.
 */
export function paradaCoincide(parada: Parada, consulta: string, prefijo = false) {
  const buscada = normalizar(consulta.trim());
  if (!buscada) return true;
  const tokens = [parada.nombreComun, ...parada.otrosNombres, parada.nombreCientifico, parada.codigo];
  return tokens.some((token) => tokenCoincide(normalizar(token), buscada, prefijo));
}

/** Una fila por especie. Si hay varios individuos, queda el de código menor. */
export function especiesDe(paradas: Parada[], consulta: string): Especie[] {
  const grupos = new Map<string, Parada[]>();
  for (const parada of paradas) {
    const grupo = grupos.get(parada.nombreCientifico) ?? [];
    grupo.push(parada);
    grupos.set(parada.nombreCientifico, grupo);
  }

  const buscar = (prefijo: boolean) => {
    const encontradas: Especie[] = [];
    for (const grupo of grupos.values()) {
      if (!grupo.some((parada) => paradaCoincide(parada, consulta, prefijo))) continue;
      encontradas.push(resumir(grupo));
    }
    return encontradas;
  };

  // Primero el nombre exacto; si no hay, lo que empieza igual (mientras la persona escribe).
  const exactas = buscar(false);
  const especies = exactas.length > 0 ? exactas : buscar(true);
  return especies.sort((a, b) => a.orden - b.orden);
}

function resumir(grupo: Parada[]): Especie {
  const elegida = [...grupo].sort(
    (a, b) => numeroCodigo(a.codigo) - numeroCodigo(b.codigo) || a.orden - b.orden,
  )[0];
  return {
    codigo: elegida.codigo,
    nombreComun: elegida.nombreComun,
    nombreCientifico: elegida.nombreCientifico,
    orden: Math.min(...grupo.map((parada) => parada.orden)),
    parada: elegida,
  };
}

export function siguienteParada(paradas: Parada[], codigo: string): Parada | "fin" | null {
  const ordenadas = [...paradas].sort((a, b) => a.orden - b.orden);
  const indice = ordenadas.findIndex((parada) => parada.codigo === codigo);
  if (indice < 0) return null;
  if (indice === ordenadas.length - 1) return "fin";
  return ordenadas[indice + 1];
}
