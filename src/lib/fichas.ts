import { necesitaIndicacion, tienePosicion, type FotoFicha, type IndividuoFicha, type Parada, type UsoFicha } from "./paradas";
import { enviarJson, jsonEquipo, pedirEquipo, ErrorDeApi } from "./equipo";

export type EstadoFicha = "borrador" | "revision" | "publicada";

/** Lo que el servidor devuelve para el equipo: la parada más su estado en el flujo. */
export type ParadaAdmin = Parada & { estado: EstadoFicha; editadaPor?: string | null; editadaEn?: string };

export const ESTADOS: EstadoFicha[] = ["borrador", "revision", "publicada"];

export async function listarParadasAdmin() {
  const datos = await jsonEquipo<{ paradas: ParadaAdmin[] }>("/admin/paradas");
  return datos.paradas;
}

export const crearParada = (cuerpo: unknown) => enviarJson<ParadaAdmin>("/admin/paradas", "POST", cuerpo);
export const guardarParada = (codigo: string, cuerpo: unknown) => enviarJson<ParadaAdmin>(`/admin/paradas/${codigo}`, "PUT", cuerpo);
export const cambiarEstado = (codigo: string, estado: EstadoFicha) =>
  enviarJson<ParadaAdmin>(`/admin/paradas/${codigo}/estado`, "POST", { estado });
export const moverParada = (codigo: string, direccion: -1 | 1) =>
  enviarJson<{ orden: string[] }>(`/admin/paradas/${codigo}/mover`, "POST", { direccion });
export const borrarParada = (codigo: string) => enviarJson<{ ok: true }>(`/admin/paradas/${codigo}`, "DELETE");

/** Qué le falta a una parada para mostrarse al público. Solo mira datos que ya existen. */
export type Revision = { foto: boolean; ficha: boolean; posicion: boolean; indicacion: boolean; lista: boolean };

export function revisar(parada: Parada): Revision {
  const ficha = parada.ficha;
  const foto = Boolean(ficha?.foto);
  const completa = Boolean(ficha && ficha.resumen.trim() && ficha.usos.length > 0 && ficha.paises.length > 0);
  const posicion = tienePosicion(parada) && !necesitaIndicacion(parada);
  const indicacion = parada.indicacion.trim() !== "" && !/pendiente/i.test(parada.indicacion);
  return { foto, ficha: completa, posicion, indicacion, lista: foto && completa && (posicion || indicacion) };
}

/* ---------- Formulario de edición ---------- */

export type FormularioUso = { categoria: string; descripcion: string; parte: string; fuente: string };

export type Formulario = {
  nombreComun: string;
  otrosNombres: string;
  nombreCientifico: string;
  autoridad: string;
  familia: string;
  resumen: string;
  morfologia: string;
  habitat: string;
  conservacion: string;
  cultivo: string;
  curiosidades: string;
  paises: string;
  distribucionFuente: string;
  usos: FormularioUso[];
  foto: FotoFicha | null;
  indicacion: string;
  lat: string;
  lon: string;
  precisionM: string;
  referencia: boolean;
  ejemplo: boolean;
  alturaM: string;
  estadoEjemplar: string;
  fechaRegistro: string;
  observaciones: string;
  identificadoPor: string;
  fechaIdentificacion: string;
  fuenteTaxonomica: string;
  verificada: boolean;
  verificadoPor: string;
};

export const CATEGORIAS_DE_USO = ["alimentario", "tradicional", "construccion", "medicinal", "ornamental", "industrial"] as const;

const hoy = () => new Date().toISOString().slice(0, 10);

export function formularioVacio(): Formulario {
  return {
    nombreComun: "",
    otrosNombres: "",
    nombreCientifico: "",
    autoridad: "",
    familia: "Arecaceae",
    resumen: "",
    morfologia: "",
    habitat: "",
    conservacion: "",
    cultivo: "",
    curiosidades: "",
    paises: "",
    distribucionFuente: "",
    usos: [],
    foto: null,
    indicacion: "",
    lat: "",
    lon: "",
    precisionM: "",
    referencia: false,
    ejemplo: false,
    alturaM: "",
    estadoEjemplar: "",
    fechaRegistro: hoy(),
    observaciones: "",
    identificadoPor: "",
    fechaIdentificacion: "",
    fuenteTaxonomica: "",
    verificada: false,
    verificadoPor: "",
  };
}

export function aFormulario(parada: Parada): Formulario {
  const ficha = parada.ficha;
  const individuo: IndividuoFicha = parada.individuo ?? {};
  return {
    nombreComun: parada.nombreComun,
    otrosNombres: parada.otrosNombres.join(", "),
    nombreCientifico: parada.nombreCientifico,
    autoridad: ficha?.autoridad ?? "",
    familia: ficha?.familia ?? "",
    resumen: ficha?.resumen ?? "",
    morfologia: ficha?.morfologia ?? "",
    habitat: ficha?.habitat ?? "",
    conservacion: ficha?.conservacion ?? "",
    cultivo: ficha?.cultivo ?? "",
    curiosidades: ficha?.curiosidades ?? "",
    paises: (ficha?.paises ?? []).join(", "),
    distribucionFuente: ficha?.distribucionFuente ?? "",
    usos: (ficha?.usos ?? []).map((uso: UsoFicha) => ({ ...uso })),
    foto: ficha?.foto ?? null,
    indicacion: parada.indicacion,
    lat: parada.lat === undefined ? "" : String(parada.lat),
    lon: parada.lon === undefined ? "" : String(parada.lon),
    precisionM: parada.precisionM === undefined ? "" : String(parada.precisionM),
    referencia: parada.coordenadaPlaceholder === true,
    ejemplo: parada.ejemplo === true,
    alturaM: individuo.alturaM === undefined ? "" : String(individuo.alturaM),
    estadoEjemplar: individuo.estado ?? "",
    fechaRegistro: individuo.fechaRegistro ?? "",
    observaciones: individuo.observaciones ?? "",
    identificadoPor: individuo.identificadoPor ?? "",
    fechaIdentificacion: individuo.fechaIdentificacion ?? "",
    fuenteTaxonomica: individuo.fuenteTaxonomica ?? "",
    verificada: individuo.verificada === true,
    verificadoPor: individuo.verificadoPor ?? "",
  };
}

const lista = (texto: string) => [...new Set(texto.split(/[,\n;]/).map((parte) => parte.trim()).filter(Boolean))];

/** Acepta coma o punto decimal. Vacío = sin dato. */
export function leerNumero(texto: string): number | undefined {
  const limpio = texto.trim().replace(",", ".");
  if (!limpio) return undefined;
  const valor = Number(limpio);
  return Number.isFinite(valor) ? valor : Number.NaN;
}

/** Cuerpo que se envía al servidor. Los campos vacíos se dejan fuera. */
export function aCuerpo(f: Formulario) {
  const lat = leerNumero(f.lat);
  const lon = leerNumero(f.lon);
  const precision = leerNumero(f.precisionM);
  const altura = leerNumero(f.alturaM);
  return {
    nombreComun: f.nombreComun,
    otrosNombres: lista(f.otrosNombres),
    nombreCientifico: f.nombreCientifico,
    indicacion: f.indicacion,
    ...(lat !== undefined && lon !== undefined ? { lat, lon, precisionM: precision, coordenadaPlaceholder: f.referencia } : {}),
    ficha: {
      autoridad: f.autoridad,
      familia: f.familia,
      resumen: f.resumen,
      morfologia: f.morfologia,
      habitat: f.habitat,
      conservacion: f.conservacion,
      cultivo: f.cultivo,
      curiosidades: f.curiosidades,
      paises: lista(f.paises),
      distribucionFuente: f.distribucionFuente,
      usos: f.usos.filter((uso) => uso.categoria && uso.descripcion.trim()),
      foto: f.foto ?? undefined,
    },
    individuo: {
      alturaM: altura,
      estado: f.estadoEjemplar,
      fechaRegistro: f.fechaRegistro,
      observaciones: f.observaciones,
      identificadoPor: f.identificadoPor,
      fechaIdentificacion: f.fechaIdentificacion,
      fuenteTaxonomica: f.fuenteTaxonomica,
      verificada: f.verificada,
      verificadoPor: f.verificadoPor,
    },
    ejemplo: f.ejemplo,
  };
}

/** Vista previa en la pantalla de edición: la parada tal como la vería el público. */
export function aParadaPublica(f: Formulario, codigo: string, orden: number): Parada {
  return { ...aCuerpo(f), codigo, orden } as unknown as Parada;
}

/* ---------- Foto propia ---------- */

function aJpeg(imagen: ImageBitmap, ladoMayor: number, calidad: number): Promise<Blob> {
  const escala = Math.min(1, ladoMayor / Math.max(imagen.width, imagen.height));
  const lienzo = document.createElement("canvas");
  lienzo.width = Math.max(1, Math.round(imagen.width * escala));
  lienzo.height = Math.max(1, Math.round(imagen.height * escala));
  const contexto = lienzo.getContext("2d");
  if (!contexto) return Promise.reject(new Error("canvas"));
  contexto.fillStyle = "#fff";
  contexto.fillRect(0, 0, lienzo.width, lienzo.height);
  contexto.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
  return new Promise((resolver, rechazar) =>
    lienzo.toBlob((blob) => (blob ? resolver(blob) : rechazar(new Error("jpeg"))), "image/jpeg", calidad),
  );
}

function identificadorAleatorio() {
  const bytes = new Uint8Array(5);
  crypto.getRandomValues(bytes);
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Reduce la foto en el navegador (1280 px y una versión chica de 400 px, JPEG) y la sube.
 * Así una foto de 8 MB del celular pesa menos de 400 KB y no gasta datos en el vivero.
 */
export async function subirFoto(codigo: string, archivo: File): Promise<{ src: string; srcPequena: string }> {
  if (!archivo.type.startsWith("image/")) throw new ErrorDeApi("El archivo no es una imagen.", 422);
  let imagen: ImageBitmap;
  try {
    imagen = await createImageBitmap(archivo, { imageOrientation: "from-image" });
  } catch {
    throw new ErrorDeApi("No se pudo leer la imagen. Prueba con una foto JPG o PNG.", 422);
  }
  const id = identificadorAleatorio();
  const [grande, pequena] = await Promise.all([aJpeg(imagen, 1280, 0.82), aJpeg(imagen, 400, 0.8)]);
  imagen.close();
  let resultado = { src: "", srcPequena: "" };
  for (const [variante, blob] of [
    ["grande", grande],
    ["pequena", pequena],
  ] as const) {
    const respuesta = await pedirEquipo(
      `/admin/fotos?codigo=${codigo}&id=${id}&variante=${variante}`,
      { method: "POST", headers: { "Content-Type": "image/jpeg" }, body: blob },
      60000,
    );
    if (!respuesta.ok) {
      const mensaje = ((await respuesta.json().catch(() => ({}))) as { error?: string }).error;
      throw new ErrorDeApi(mensaje ?? "No se pudo subir la foto.", respuesta.status);
    }
    if (variante === "grande") resultado = (await respuesta.json()) as typeof resultado;
  }
  return resultado;
}
