import { useEffect, useState } from "react";
import { circuitoPiloto } from "../data/circuitoPiloto";
import type { ContenidoFicha, Parada, UsoFicha } from "./paradas";
import { loadSupabase, supabaseConfigured } from "./supabase";

export type Circuito =
  | { estado: "cargando" }
  | { estado: "error" }
  | { estado: "vacio" }
  | {
      estado: "listo";
      paradas: Parada[];
      origen: "local" | "publicado";
      circuitoId?: string;
      /** El servidor no respondió: se muestra la última copia guardada en este teléfono. */
      desdeCopia?: boolean;
    };

type Copia = { paradas: Parada[]; circuitoId?: string };

const CLAVE_COPIA = "palmcon.circuito.v1";
const ESPERA_MAXIMA_MS = 2500;

/** La copia local es lo que permite abrir el circuito y las fichas sin señal en el vivero. */
function guardarCopia(copia: Copia | null) {
  try {
    if (copia) localStorage.setItem(CLAVE_COPIA, JSON.stringify(copia));
    else localStorage.removeItem(CLAVE_COPIA);
  } catch {
    // Sin almacenamiento no hay copia; la app sigue funcionando con red.
  }
}

function leerCopia(): Copia | null {
  try {
    const guardado = localStorage.getItem(CLAVE_COPIA);
    if (!guardado) return null;
    const valor = JSON.parse(guardado) as Copia;
    if (!Array.isArray(valor.paradas) || valor.paradas.length === 0) return null;
    return valor;
  } catch {
    return null;
  }
}

function registro(valor: unknown): Record<string, unknown> | undefined {
  if (Array.isArray(valor)) return registro(valor[0]);
  if (valor && typeof valor === "object") return valor as Record<string, unknown>;
  return undefined;
}

function lista(valor: unknown) {
  if (!valor) return [];
  const items = Array.isArray(valor) ? valor : [valor];
  return items.filter((item): item is Record<string, unknown> => !!item && typeof item === "object");
}

function texto(valor: unknown) {
  if (typeof valor === "string") return valor.trim();
  if (typeof valor === "number") return String(valor);
  return "";
}

function numero(valor: unknown) {
  if (valor === null || valor === undefined || valor === "") return undefined;
  const n = Number(valor);
  return Number.isFinite(n) ? n : undefined;
}

function aParada(fila: Record<string, unknown>): Parada | null {
  const individuo = registro(fila.individuos);
  const ficha = registro(individuo?.fichas);
  const taxon = registro(ficha?.taxones);
  if (!individuo || !ficha || !taxon || texto(ficha.estado) !== "publicada") return null;

  const nombres = lista(ficha.nombres_comunes)
    .map((item) => texto(item.nombre))
    .filter(Boolean);
  const usos: UsoFicha[] = lista(ficha.usos).flatMap((item) => {
    const descripcion = texto(item.descripcion);
    const categoria = texto(item.categoria);
    if (!descripcion || !categoria) return [];
    return [{ categoria, descripcion, parte: texto(item.parte_planta), fuente: texto(item.fuente) }];
  });
  const distribuciones = lista(ficha.distribuciones);
  const paises = [...new Set(distribuciones.map((item) => texto(item.pais)).filter(Boolean))];
  const nombre = nombres[0] || texto(taxon.nombre_aceptado);
  const contenido: ContenidoFicha = {
    autoridad: texto(taxon.autoridad),
    familia: texto(taxon.familia),
    resumen: texto(ficha.resumen),
    paises,
    usos,
  };
  const morfologia = texto(ficha.morfologia);
  const habitat = texto(ficha.habitat);
  const cultivo = texto(ficha.propagacion);
  const curiosidades = texto(ficha.curiosidades);
  const conservacion = texto(ficha.conservacion_categoria);
  if (morfologia) contenido.morfologia = morfologia;
  if (habitat) contenido.habitat = habitat;
  if (cultivo) contenido.cultivo = cultivo;
  if (curiosidades) contenido.curiosidades = curiosidades;
  if (conservacion) {
    const detalle = [conservacion, texto(ficha.conservacion_fuente), texto(ficha.conservacion_anio)].filter(Boolean);
    contenido.conservacion = detalle.join(". ");
  }
  const fuenteDist = texto(distribuciones[0]?.fuente);
  const fecha = texto(distribuciones[0]?.consultado_en);
  if (fuenteDist) contenido.distribucionFuente = fecha ? `${fuenteDist}, consulta del ${fecha}.` : fuenteDist;

  const foto = lista(ficha.fotos)[0];
  const url = texto(foto?.url);
  if (foto && url) {
    const presentacion = foto.solo_presentacion === true;
    contenido.foto = {
      src: url,
      srcPequena: url,
      alt: presentacion
        ? `Marca de presentación de ${nombre}. No es una foto de la planta.`
        : `Foto de ${nombre}.`,
      autor: texto(foto.autor),
      licencia: texto(foto.licencia),
    };
  }

  return {
    orden: Number(fila.orden),
    individuoId: texto(individuo.id) || undefined,
    codigo: texto(individuo.codigo),
    nombreComun: nombre,
    otrosNombres: nombres.slice(1),
    nombreCientifico: texto(taxon.nombre_aceptado),
    indicacion: texto(fila.indicacion),
    lat: numero(individuo.lat),
    lon: numero(individuo.lon),
    precisionM: numero(individuo.precision_m),
    coordenadaPlaceholder: individuo.coordenada_placeholder === true,
    ficha: contenido,
  };
}

async function paradasPublicadas() {
  const supabase = await loadSupabase();
  if (!supabase) return { paradas: [] as Parada[], circuitoId: undefined as string | undefined };
  const { data, error } = await supabase
    .from("paradas")
    .select(
      `circuito_id, orden, indicacion,
       individuos!inner (
         id, codigo, lat, lon, precision_m, coordenada_placeholder,
         fichas!inner (
           estado, resumen, morfologia, habitat, propagacion, curiosidades,
           conservacion_categoria, conservacion_fuente, conservacion_anio,
           taxones!inner ( nombre_aceptado, autoridad, familia ),
           nombres_comunes ( nombre ),
           usos ( categoria, descripcion, parte_planta, fuente ),
           distribuciones ( pais, fuente, consultado_en ),
           fotos ( url, autor, licencia, solo_presentacion )
         )
       )`,
    )
    .eq("individuos.fichas.estado", "publicada")
    .order("orden", { ascending: true });
  if (error) throw error;
  const filas = (data ?? []) as Record<string, unknown>[];
  const paradas = filas
    .map(aParada)
    .filter((parada): parada is Parada => parada !== null)
    .sort((a, b) => a.orden - b.orden);
  return { paradas, circuitoId: texto(filas[0]?.circuito_id) || undefined };
}

export function useCircuito(): Circuito {
  const [circuito, setCircuito] = useState<Circuito>(
    supabaseConfigured
      ? { estado: "cargando" }
      : { estado: "listo", paradas: circuitoPiloto, origen: "local" },
  );

  useEffect(() => {
    if (!supabaseConfigured) return;
    let activo = true;

    const usarCopia = () => {
      const copia = leerCopia();
      if (!activo || !copia) return false;
      setCircuito((actual) =>
        actual.estado === "listo" && !actual.desdeCopia
          ? actual
          : {
              estado: "listo",
              paradas: copia.paradas,
              origen: "publicado",
              circuitoId: copia.circuitoId,
              desdeCopia: true,
            },
      );
      return true;
    };

    // Sin red no se espera al servidor. Con red lenta, tras unos segundos se muestra la
    // copia guardada y, si el servidor responde después, se reemplaza por lo publicado.
    const espera = navigator.onLine === false ? 0 : ESPERA_MAXIMA_MS;
    const temporizador = window.setTimeout(usarCopia, espera);

    paradasPublicadas()
      .then(({ paradas, circuitoId }) => {
        if (!activo) return;
        guardarCopia(paradas.length > 0 ? { paradas, circuitoId } : null);
        setCircuito(
          paradas.length === 0
            ? { estado: "vacio" }
            : { estado: "listo", paradas, origen: "publicado", circuitoId },
        );
      })
      .catch(() => {
        if (activo && !usarCopia()) setCircuito({ estado: "error" });
      })
      .finally(() => window.clearTimeout(temporizador));

    return () => {
      activo = false;
      window.clearTimeout(temporizador);
    };
  }, []);

  return circuito;
}
