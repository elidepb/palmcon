import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import type { Ubicacion } from "../components/CircuitoMapa";
import { t } from "../i18n";
import { registrarVistaDeMapa } from "../lib/eventos";
import { distanciaM, necesitaIndicacion, tienePosicion, type Parada } from "../lib/paradas";
import { useCircuito } from "../lib/useCircuito";
import { usePageTitle } from "../lib/usePageTitle";
import { leerVistas, visitasDelCircuito } from "../lib/visitas";

const CircuitoMapa = lazy(() => import("../components/CircuitoMapa"));

type EstadoUbicacion = "inactiva" | "buscando" | "activa" | "negada" | "error";

function formatoDistancia(metros: number) {
  if (metros < 1000) return `${Math.max(1, Math.round(metros))} m`;
  return `${(metros / 1000).toFixed(1).replace(".", ",")} km`;
}

function codigoDelHash() {
  try {
    return decodeURIComponent(window.location.hash.slice(1));
  } catch {
    return "";
  }
}

function useEnLinea() {
  const [enLinea, setEnLinea] = useState(() => navigator.onLine);
  useEffect(() => {
    const alCambiar = () => setEnLinea(navigator.onLine);
    window.addEventListener("online", alCambiar);
    window.addEventListener("offline", alCambiar);
    return () => {
      window.removeEventListener("online", alCambiar);
      window.removeEventListener("offline", alCambiar);
    };
  }, []);
  return enLinea;
}

function useUbicacion() {
  const [estado, setEstado] = useState<EstadoUbicacion>("inactiva");
  const [ubicacion, setUbicacion] = useState<Ubicacion | null>(null);
  const [vigilancia, setVigilancia] = useState<number | null>(null);

  useEffect(
    () => () => {
      if (vigilancia !== null) navigator.geolocation.clearWatch(vigilancia);
    },
    [vigilancia],
  );

  function pedir() {
    if (!("geolocation" in navigator)) {
      setEstado("error");
      return;
    }
    if (vigilancia !== null) navigator.geolocation.clearWatch(vigilancia);
    setEstado("buscando");
    const id = navigator.geolocation.watchPosition(
      (posicion) => {
        // Las coordenadas se quedan en el estado de esta pantalla: no se envían ni se guardan.
        setUbicacion({ lat: posicion.coords.latitude, lon: posicion.coords.longitude });
        setEstado("activa");
      },
      (falla) => setEstado(falla.code === falla.PERMISSION_DENIED ? "negada" : "error"),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 },
    );
    setVigilancia(id);
  }

  return { estado, ubicacion, pedir };
}

function TarjetaParada({ parada, ubicacion }: { parada: Parada; ubicacion: Ubicacion | null }) {
  const distancia =
    ubicacion && tienePosicion(parada) && !parada.coordenadaPlaceholder
      ? distanciaM(ubicacion, parada)
      : null;
  const mostrarIndicacion = necesitaIndicacion(parada) && parada.indicacion;

  return (
    <section className="stop-card" aria-live="polite" aria-label={t.map.cardLabel}>
      <p className="stop-card-head">
        <span className="num">{parada.orden}</span>
        <span>
          <strong>{parada.nombreComun}</strong>
          <span className="latin">{parada.nombreCientifico}</span>
          <span className="stop-code">{parada.codigo}</span>
        </span>
      </p>
      {distancia !== null ? (
        <p className="stop-distance">
          {t.map.distance} {formatoDistancia(distancia)}
        </p>
      ) : null}
      {mostrarIndicacion ? (
        <p className="hint">
          <strong>{t.map.howToArrive}</strong> {parada.indicacion}
        </p>
      ) : null}
      {parada.coordenadaPlaceholder ? <p className="hint">{t.map.referencePosition}</p> : null}
      <Link className="button" to={`/i/${encodeURIComponent(parada.codigo)}`}>
        {t.map.openCard}
      </Link>
    </section>
  );
}

export function MapPage() {
  const circuito = useCircuito();
  const { estado: estadoUbicacion, ubicacion, pedir } = useUbicacion();
  const enLinea = useEnLinea();
  const [seleccionada, setSeleccionada] = useState<string | null>(codigoDelHash);
  usePageTitle(t.map.title);

  const paradas = circuito.estado === "listo" ? circuito.paradas : null;
  const vistas = useMemo(
    () => (paradas ? visitasDelCircuito(paradas, leerVistas()) : []),
    [paradas],
  );
  const actual = paradas?.find((parada) => parada.codigo === seleccionada) ?? null;
  const hayPosiciones = paradas?.some(tienePosicion) ?? false;

  useEffect(() => {
    if (hayPosiciones) registrarVistaDeMapa();
  }, [hayPosiciones]);

  useEffect(() => {
    const alCambiar = () => setSeleccionada(codigoDelHash() || null);
    window.addEventListener("hashchange", alCambiar);
    return () => window.removeEventListener("hashchange", alCambiar);
  }, []);

  return (
    <article className="sheet map-page">
      <h1>{t.map.title}</h1>
      {circuito.estado === "cargando" ? <p>{t.map.loading}</p> : null}
      {circuito.estado === "error" ? <p>{t.map.error}</p> : null}
      {circuito.estado === "vacio" ? <p>{t.map.empty}</p> : null}
      {circuito.estado === "listo" ? (
        <>
          <p className="progress">
            {vistas.length} {t.map.of} {circuito.paradas.length}
          </p>

          {circuito.desdeCopia ? <p className="notice">{t.map.cachedNote}</p> : null}
          {hayPosiciones ? (
            <>
              {!enLinea ? <p className="notice">{t.map.offlineMap}</p> : null}
              <div className="map-wrap">
                <Suspense fallback={<p className="map-loading">{t.map.mapLoading}</p>}>
                  <CircuitoMapa
                    paradas={circuito.paradas}
                    vistas={vistas}
                    seleccionada={seleccionada}
                    ubicacion={ubicacion}
                    onSeleccionar={setSeleccionada}
                  />
                </Suspense>
              </div>
              <div className="map-tools">
                <button type="button" className="button secondary" onClick={pedir}>
                  {t.map.whereAmI}
                </button>
                {estadoUbicacion === "buscando" ? <p role="status">{t.map.locating}</p> : null}
                {estadoUbicacion === "negada" ? <p role="status">{t.map.locationDenied}</p> : null}
                {estadoUbicacion === "error" ? <p role="status">{t.map.locationError}</p> : null}
              </div>
              {actual ? (
                <TarjetaParada parada={actual} ubicacion={ubicacion} />
              ) : (
                <p className="map-hint">{t.map.pickAStop}</p>
              )}
            </>
          ) : (
            <p>{t.map.noPositions}</p>
          )}

          {circuito.origen === "local" ? <p>{t.map.localNote}</p> : null}
          <h2>{t.map.stopsTitle}</h2>
          <p className="lead">{t.map.lead}</p>
          <ol className="stops">
            {circuito.paradas.map((parada) => {
              const vista = vistas.includes(parada.codigo);
              return (
                <li key={parada.codigo} id={parada.codigo}>
                  <Link to={`/i/${encodeURIComponent(parada.codigo)}`}>
                    <span className="num">{parada.orden}</span>
                    <span>
                      <strong>{parada.nombreComun}</strong>
                      <span className="latin">{parada.nombreCientifico}</span>
                      <span className="stop-code">{parada.codigo}</span>
                      {vista ? <span className="seen">{t.map.seen}</span> : null}
                      {parada.indicacion ? <span className="hint">{parada.indicacion}</span> : null}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
          <div className="actions">
            <Link className="button secondary" to="/fin">
              {t.map.finish}
            </Link>
          </div>
        </>
      ) : null}
    </article>
  );
}
