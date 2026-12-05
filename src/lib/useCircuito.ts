import { useEffect, useState } from "react";
import { circuitoPiloto } from "../data/circuitoPiloto";
import type { ContenidoFicha, Parada, UsoFicha } from "./paradas";
import { loadSupabase, supabaseConfigured } from "./supabase";

export type Circuito =
  | { estado: "cargando" }
  | { estado: "error" }
  | { estado: "vacio" }
  | { estado: "listo"; paradas: Parada[]; origen: "local" | "publicado" };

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
    codigo: texto(individuo.codigo),
    nombreComun: nombre,
    otrosNombres: nombres.slice(1),
    nombreCientifico: texto(taxon.nombre_aceptado),
    indicacion: texto(fila.indicacion),
    ficha: contenido,
  };
}

async function paradasPublicadas() {
  const supabase = await loadSupabase();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("paradas")
    .select(
      `orden, indicacion,
       individuos!inner (
         codigo,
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
  return ((data ?? []) as Record<string, unknown>[])
    .map(aParada)
    .filter((parada): parada is Parada => parada !== null)
    .sort((a, b) => a.orden - b.orden);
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
    paradasPublicadas()
      .then((paradas) => {
        if (!activo) return;
        setCircuito(
          paradas.length === 0
            ? { estado: "vacio" }
            : { estado: "listo", paradas, origen: "publicado" },
        );
      })
      .catch(() => {
        if (activo) setCircuito({ estado: "error" });
      });
    return () => {
      activo = false;
    };
  }, []);

  return circuito;
}
