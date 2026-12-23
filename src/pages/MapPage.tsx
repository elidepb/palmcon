import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import type { Ubicacion } from "../components/CircuitoMapa";
import { FotoParada } from "../components/FotoParada";
import { IcoCheck, IcoChevron, IcoSiguiente, IcoUbicacion } from "../components/Iconos";
import { t } from "../i18n";
import { registrarVistaDeMapa } from "../lib/eventos";
import { distanciaM, necesitaIndicacion, tienePosicion, type Parada } from "../lib/paradas";
import { useCircuito } from "../lib/useCircuito";
import { usePageTitle } from "../lib/usePageTitle";
import { ReiniciarRecorrido } from "../components/ReiniciarRecorrido";
import { useVistas, visitasDelCircuito } from "../lib/visitas";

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
      <div className="stop-card-head">
        <FotoParada parada={parada} tamano="pequena" className="thumb" />
        <p>
          <strong className="nombre">{parada.nombreComun}</strong>
          <span className="latin">{parada.nombreCientifico}</span>
          <span className="stop-code">
            {t.map.stopLabel} {parada.orden} · {parada.codigo}
          </span>
        </p>
      </div>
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
      <Link className="button pill" to={`/i/${encodeURIComponent(parada.codigo)}`}>
        {t.map.openCard}
        <IcoSiguiente />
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
  const guardadas = useVistas();
  const vistas = useMemo(
    () => (paradas ? visitasDelCircuito(paradas, guardadas) : []),
    [paradas, guardadas],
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
    <div className="page map-page">
      <header className="page-head">
        <h1>{t.map.title}</h1>
        {circuito.estado === "listo" ? (
          <p className="chip-progress" role="status">
            {vistas.length} {t.map.of} {circuito.paradas.length} {t.map.seenCount}
          </p>
        ) : null}
      </header>
      <p className="page-lead">
        <Link to="/recorrido-3d">{t.map.scene}</Link>
      </p>
      {circuito.estado === "cargando" ? <p className="page-msg">{t.map.loading}</p> : null}
      {circuito.estado === "error" ? <p className="page-msg">{t.map.error}</p> : null}
      {circuito.estado === "vacio" ? <p className="page-msg">{t.map.empty}</p> : null}
      {circuito.estado === "listo" ? (
        <>
          {circuito.desdeCopia ? <p className="notice">{t.map.cachedNote}</p> : null}
          <div className="map-layout">
          <div className="map-col">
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
                <button type="button" className="locate" onClick={pedir} aria-label={t.map.whereAmI}>
                  <IcoUbicacion />
                </button>
                <div className="map-float">
                  {actual ? (
                    <TarjetaParada parada={actual} ubicacion={ubicacion} />
                  ) : (
                    <p className="map-hint">{t.map.pickAStop}</p>
                  )}
                </div>
              </div>
              {estadoUbicacion === "buscando" ? <p role="status" className="page-msg">{t.map.locating}</p> : null}
              {estadoUbicacion === "negada" ? <p role="status" className="page-msg">{t.map.locationDenied}</p> : null}
              {estadoUbicacion === "error" ? <p role="status" className="page-msg">{t.map.locationError}</p> : null}
            </>
          ) : (
            <p className="page-msg">{t.map.noPositions}</p>
          )}

          </div>
          <div className="list-col">
          {circuito.origen === "local" ? <p className="page-msg">{t.map.localNote}</p> : null}
          <h2 className="section-title">{t.map.list}</h2>
          <ol className="stop-list">
            {circuito.paradas.map((parada) => {
              const vista = vistas.includes(parada.codigo);
              return (
                <li key={parada.codigo} id={parada.codigo}>
                  <Link to={`/i/${encodeURIComponent(parada.codigo)}`} className="stop-row">
                    <FotoParada parada={parada} tamano="pequena" className="thumb" />
                    <span className="stop-text">
                      <strong className="nombre">{parada.nombreComun}</strong>
                      <span className="latin">{parada.nombreCientifico}</span>
                      <span className="stop-code">
                        {t.map.stopLabel} {parada.orden} · {parada.codigo}
                      </span>
                      {parada.indicacion && !vista ? <span className="hint">{parada.indicacion}</span> : null}
                    </span>
                    {vista ? (
                      <span className="badge-seen inline">
                        <IcoCheck />
                        {t.map.seen}
                      </span>
                    ) : (
                      <IcoChevron className="row-go" />
                    )}
                  </Link>
                </li>
              );
            })}
          </ol>
          <div className="actions">
            <Link className="button pill secondary" to="/fin">
              {t.map.finish}
            </Link>
            {vistas.length > 0 ? <ReiniciarRecorrido /> : null}
          </div>
          </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
