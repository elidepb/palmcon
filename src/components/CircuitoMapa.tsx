import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
// MapLibre busca su worker junto a su propio archivo, que en el build ya no existe.
// Con ?worker&url Vite empaqueta el worker y entrega su dirección.
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import { useEffect, useRef } from "react";
import { t } from "../i18n";
import { tienePosicion, type Parada } from "../lib/paradas";

export type Ubicacion = { lat: number; lon: number };

type Props = {
  paradas: Parada[];
  vistas: string[];
  seleccionada: string | null;
  ubicacion: Ubicacion | null;
  onSeleccionar: (codigo: string) => void;
};

maplibregl.setWorkerUrl(workerUrl);

const TESELAS = import.meta.env.VITE_MAP_TILES_URL?.trim() || "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

export const ESTILO: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    base: {
      type: "raster",
      tiles: [TESELAS],
      tileSize: 256,
      maxzoom: 19,
      attribution: "© Colaboradores de OpenStreetMap",
    },
  },
  layers: [{ id: "base", type: "raster", source: "base" }],
};

function crearPin(parada: Parada, alSeleccionar: (codigo: string) => void) {
  const boton = document.createElement("button");
  boton.type = "button";
  boton.className = "pin";
  boton.textContent = String(parada.orden);
  boton.dataset.codigo = parada.codigo;
  boton.addEventListener("click", (evento) => {
    evento.stopPropagation();
    alSeleccionar(parada.codigo);
  });
  return boton;
}

/** Mapa de MapLibre con un pin por parada. Se carga aparte para no pesar en el inicio. */
export default function CircuitoMapa({ paradas, vistas, seleccionada, ubicacion, onSeleccionar }: Props) {
  const contenedor = useRef<HTMLDivElement>(null);
  const mapa = useRef<maplibregl.Map | null>(null);
  const pines = useRef(new Map<string, { marker: maplibregl.Marker; el: HTMLButtonElement; parada: Parada }>());
  const yo = useRef<maplibregl.Marker | null>(null);
  const alSeleccionar = useRef(onSeleccionar);
  alSeleccionar.current = onSeleccionar;

  // Crea el mapa y los pines una sola vez por circuito.
  useEffect(() => {
    if (!contenedor.current) return;
    const conPosicion = paradas.filter(tienePosicion);
    const centro: [number, number] = conPosicion.length
      ? [conPosicion[0].lon, conPosicion[0].lat]
      : [-73.25, -3.75];
    const instancia = new maplibregl.Map({
      container: contenedor.current,
      style: ESTILO,
      center: centro,
      zoom: 17,
      maxZoom: 19,
      attributionControl: false,
      cooperativeGestures: false,
    });
    instancia.addControl(new maplibregl.AttributionControl({ compact: true }), "top-left");
    instancia.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-left");
    mapa.current = instancia;

    const creados = pines.current;
    for (const parada of conPosicion) {
      const el = crearPin(parada, (codigo) => alSeleccionar.current(codigo));
      const marker = new maplibregl.Marker({ element: el, anchor: "center" })
        .setLngLat([parada.lon, parada.lat])
        .addTo(instancia);
      creados.set(parada.codigo, { marker, el, parada });
    }

    if (conPosicion.length > 1) {
      const limites = new maplibregl.LngLatBounds();
      for (const parada of conPosicion) limites.extend([parada.lon, parada.lat]);
      instancia.fitBounds(limites, { padding: 56, maxZoom: 18.5, duration: 0 });
    }

    return () => {
      yo.current?.remove();
      yo.current = null;
      for (const { marker } of creados.values()) marker.remove();
      creados.clear();
      instancia.remove();
      mapa.current = null;
    };
  }, [paradas]);

  // Visitado, pendiente y seleccionado: además del color, el texto accesible lo dice.
  useEffect(() => {
    for (const { el, parada } of pines.current.values()) {
      const vista = vistas.includes(parada.codigo);
      const elegida = parada.codigo === seleccionada;
      el.classList.toggle("seen", vista);
      el.classList.toggle("selected", elegida);
      el.setAttribute("aria-pressed", String(elegida));
      el.setAttribute(
        "aria-label",
        `${t.map.stopLabel} ${parada.orden}: ${parada.nombreComun}, ${parada.codigo}. ${
          vista ? t.map.seen : t.map.pending
        }`,
      );
      el.style.zIndex = elegida ? "2" : "1";
    }
  }, [paradas, vistas, seleccionada]);

  // Al elegir una parada, el mapa la centra sin acercar de golpe.
  useEffect(() => {
    if (!seleccionada || !mapa.current) return;
    const pin = pines.current.get(seleccionada);
    if (!pin) return;
    mapa.current.easeTo({ center: pin.marker.getLngLat(), offset: [0, -90], duration: 400 });
  }, [seleccionada, paradas]);

  // Punto de quien recorre. Las coordenadas viven solo en este teléfono.
  useEffect(() => {
    if (!mapa.current) return;
    if (!ubicacion) {
      yo.current?.remove();
      yo.current = null;
      return;
    }
    if (!yo.current) {
      const el = document.createElement("div");
      el.className = "me";
      el.setAttribute("role", "img");
      el.setAttribute("aria-label", t.map.youAreHere);
      yo.current = new maplibregl.Marker({ element: el, anchor: "center" })
        .setLngLat([ubicacion.lon, ubicacion.lat])
        .addTo(mapa.current);
    } else {
      yo.current.setLngLat([ubicacion.lon, ubicacion.lat]);
    }
  }, [ubicacion, paradas]);

  return <div ref={contenedor} className="map-canvas" role="region" aria-label={t.map.mapLabel} />;
}
