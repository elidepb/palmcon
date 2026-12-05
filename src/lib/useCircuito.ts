import { useEffect, useState } from "react";
import { circuitoPiloto } from "../data/circuitoPiloto";
import type { Parada } from "./paradas";
import { loadSupabase, supabaseConfigured } from "./supabase";

export type Circuito =
  | { estado: "cargando" }
  | { estado: "error" }
  | { estado: "vacio" }
  | { estado: "listo"; paradas: Parada[]; origen: "local" | "publicado" };

type Fila = {
  orden: number;
  indicacion: string | null;
  individuos: {
    codigo: string;
    fichas: {
      estado: string;
      taxones: { nombre_aceptado: string } | { nombre_aceptado: string }[];
      nombres_comunes: { nombre: string }[] | null;
    } | {
      estado: string;
      taxones: { nombre_aceptado: string } | { nombre_aceptado: string }[];
      nombres_comunes: { nombre: string }[] | null;
    }[];
  } | {
    codigo: string;
    fichas: {
      estado: string;
      taxones: { nombre_aceptado: string } | { nombre_aceptado: string }[];
      nombres_comunes: { nombre: string }[] | null;
    } | {
      estado: string;
      taxones: { nombre_aceptado: string } | { nombre_aceptado: string }[];
      nombres_comunes: { nombre: string }[] | null;
    }[];
  }[];
};

function uno<T>(valor: T | T[] | null | undefined) {
  if (Array.isArray(valor)) return valor[0];
  return valor ?? undefined;
}

function aParada(fila: Fila): Parada | null {
  const individuo = uno(fila.individuos);
  const ficha = uno(individuo?.fichas);
  const taxon = uno(ficha?.taxones);
  if (!individuo || !ficha || !taxon || ficha.estado !== "publicada") return null;
  const nombres = (ficha.nombres_comunes ?? []).map((item) => item.nombre).filter(Boolean);
  return {
    orden: fila.orden,
    codigo: individuo.codigo,
    nombreComun: nombres[0] || taxon.nombre_aceptado,
    otrosNombres: nombres.slice(1),
    nombreCientifico: taxon.nombre_aceptado,
    indicacion: fila.indicacion?.trim() ?? "",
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
           estado,
           taxones!inner ( nombre_aceptado ),
           nombres_comunes ( nombre )
         )
       )`,
    )
    .eq("individuos.fichas.estado", "publicada")
    .order("orden", { ascending: true });
  if (error) throw error;
  return ((data ?? []) as Fila[])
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
