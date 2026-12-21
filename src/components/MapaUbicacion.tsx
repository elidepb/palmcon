import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef } from "react";
import { t } from "../i18n";
import type { Parada } from "../lib/paradas";
import { ESTILO } from "./CircuitoMapa";

type Props = {
  lat: number | undefined;
  lon: number | undefined;
  /** Punto del arboreto: el mapa abre aquí mientras la parada no tenga posición. */
  centro: { lat: number; lon: number };
  /** Las demás paradas, como puntos de referencia. */
  otras: Parada[];
  onCambio: (lat: number, lon: number) => void;
  deshabilitado?: boolean;
};

/** [lon, lat] solo si ambas existen y están en rango: MapLibre lanza un error con una latitud imposible. */
function posicion(lat: number | undefined, lon: number | undefined): [number, number] | undefined {
  if (lat === undefined || lon === undefined || !(Math.abs(lat) <= 90) || !(Math.abs(lon) <= 180)) return undefined;
  return [lon, lat];
}

/**
 * Mapa para registrar o corregir la posición de una palmera (RF-15): se toca el mapa o se
 * arrastra el pin. Coordenadas con 7 decimales (≈1 cm).
 */
export default function MapaUbicacion({ lat, lon, centro, otras, onCambio, deshabilitado = false }: Props) {
  const contenedor = useRef<HTMLDivElement>(null);
  const mapa = useRef<maplibregl.Map | null>(null);
  const pin = useRef<maplibregl.Marker | null>(null);
  const aviso = useRef(onCambio);
  aviso.current = onCambio;
  const bloqueado = useRef(deshabilitado);
  bloqueado.current = deshabilitado;

  useEffect(() => {
    if (!contenedor.current) return;
    const inicio: [number, number] = posicion(lat, lon) ?? [centro.lon, centro.lat];
    const instancia = new maplibregl.Map({
      container: contenedor.current,
      style: ESTILO,
      center: inicio,
      zoom: 17.3,
      maxZoom: 19.5,
      attributionControl: false,
    });
    instancia.addControl(new maplibregl.AttributionControl({ compact: true }), "top-left");
    instancia.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-left");
    mapa.current = instancia;

    for (const otra of otras) {
      if (otra.lat === undefined || otra.lon === undefined) continue;
      const punto = document.createElement("span");
      punto.className = "pin-referencia";
      punto.title = `${otra.orden}. ${otra.nombreComun}`;
      new maplibregl.Marker({ element: punto, anchor: "center" }).setLngLat([otra.lon, otra.lat]).addTo(instancia);
    }

    const el = document.createElement("div");
    el.className = "pin-edicion";
    el.setAttribute("role", "img");
    el.setAttribute("aria-label", t.admin.edit.pinLabel);
    const marcador = new maplibregl.Marker({ element: el, anchor: "bottom", draggable: true }).setLngLat(inicio).addTo(instancia);
    marcador.on("dragend", () => {
      if (bloqueado.current) return;
      const punto = marcador.getLngLat();
      aviso.current(Number(punto.lat.toFixed(7)), Number(punto.lng.toFixed(7)));
    });
    pin.current = marcador;

    instancia.on("click", (evento) => {
      if (bloqueado.current) return;
      marcador.setLngLat(evento.lngLat);
      aviso.current(Number(evento.lngLat.lat.toFixed(7)), Number(evento.lngLat.lng.toFixed(7)));
    });

    return () => {
      instancia.remove();
      mapa.current = null;
      pin.current = null;
    };
    // El mapa se crea una vez; la posición se sigue en el efecto de abajo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otras]);

  // Si la posición cambia desde los campos de texto o el GPS, el pin la sigue.
  useEffect(() => {
    const destino = posicion(lat, lon);
    if (!destino || !pin.current || !mapa.current) return;
    pin.current.setLngLat(destino);
    mapa.current.easeTo({ center: destino, duration: 300 });
  }, [lat, lon]);

  return <div ref={contenedor} className="mapa-edicion" aria-label={t.admin.edit.mapLabel} />;
}
