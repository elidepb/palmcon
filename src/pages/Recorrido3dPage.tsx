import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { IcoAtras, IcoCheck, IcoChevron, IcoComprimir, IcoExpandir } from "../components/Iconos";
import modelos from "../data/modelos.json" with { type: "json" };
import { t } from "../i18n";
import { MOVIMIENTO_QUIETO, hayWebGL, paradasEnPlano, type ModoCamara, type MovimientoTactil } from "../lib/escena3d";
import { useCircuito } from "../lib/useCircuito";
import { usePageTitle } from "../lib/usePageTitle";
import { useVistas, visitasDelCircuito } from "../lib/visitas";

const Escena = lazy(() => import("../components/escena3d/Escena"));

export default function Recorrido3dPage() {
  usePageTitle(t.recorrido3d.title);
  const circuito = useCircuito();
  const vistas = useVistas();
  const marcoRef = useRef<HTMLDivElement>(null);
  const { escritorio, menosMovimiento } = usePreferenciasEscena();
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [primerFrame, setPrimerFrame] = useState(false);
  const [ampliada, setAmpliada] = useState(false);
  const [modo, setModo] = useState<ModoCamara>("orbita");
  const [movimiento, setMovimiento] = useState<MovimientoTactil>(MOVIMIENTO_QUIETO);
  const colocadas = useMemo(
    () => (circuito.estado === "listo" ? paradasEnPlano(circuito.paradas, vistas) : []),
    [circuito, vistas],
  );
  const vistasCircuito = circuito.estado === "listo" ? visitasDelCircuito(circuito.paradas, vistas) : [];
  const escenaLista = circuito.estado === "listo" && webgl === true;

  useEffect(() => {
    setWebgl(hayWebGL());
  }, []);

  useEffect(() => {
    if (!ampliada) return;
    let cancelado = false;
    const marco = marcoRef.current;
    const html = document.documentElement;
    html.classList.add("recorrido3d-ampliado");
    void pedirPantallaCompleta(marco).then(() => {
      if (cancelado && elementoPantallaCompleta() === marco) void document.exitFullscreen?.();
    });
    function alCambiarPantalla() {
      if (!elementoPantallaCompleta()) setAmpliada(false);
    }
    function alTecla(evento: KeyboardEvent) {
      if (evento.key === "Escape") setAmpliada(false);
    }
    document.addEventListener("fullscreenchange", alCambiarPantalla);
    window.addEventListener("keydown", alTecla);
    return () => {
      cancelado = true;
      html.classList.remove("recorrido3d-ampliado");
      document.removeEventListener("fullscreenchange", alCambiarPantalla);
      window.removeEventListener("keydown", alTecla);
      if (elementoPantallaCompleta()) void document.exitFullscreen?.();
    };
  }, [ampliada]);

  function pulsar(campo: keyof MovimientoTactil, valor: boolean) {
    setMovimiento((actual) => ({ ...actual, [campo]: valor }));
  }

  function salirAmpliada() {
    setAmpliada(false);
    setMovimiento(MOVIMIENTO_QUIETO);
  }

  const padEnCuadro = modo === "caminar";
  const padEnAmpliada = modo === "caminar" && !escritorio;

  return (
    <div className={ampliada ? "recorrido3d es-ampliada" : "recorrido3d"}>
      <header className="recorrido3d-hud">
        <Link className="round-btn" to="/mapa" aria-label={t.recorrido3d.backToMap}>
          <IcoAtras />
        </Link>
        <div className="recorrido3d-titular">
          <h1>{t.recorrido3d.title}</h1>
          <p className="recorrido3d-lead">{t.recorrido3d.lead}</p>
        </div>
        {circuito.estado === "listo" ? (
          <p className="chip-progress" role="status">
            {vistasCircuito.length} {t.map.of} {circuito.paradas.length} {t.map.seenCount}
          </p>
        ) : null}
      </header>

      {circuito.estado === "cargando" ? <p className="page-msg">{t.map.loading}</p> : null}
      {circuito.estado === "error" ? <p className="page-msg">{t.map.error}</p> : null}
      {circuito.estado === "vacio" ? (
        <p className="page-msg">
          {t.map.empty}{" "}
          <Link to="/">{t.individual.home}</Link>
        </p>
      ) : null}
      {circuito.estado === "listo" && webgl === null ? <p className="page-msg">{t.recorrido3d.loading}</p> : null}
      {circuito.estado === "listo" && webgl === false ? (
        <p className="page-msg">
          {t.recorrido3d.noWebgl}{" "}
          <Link to="/mapa">{t.recorrido3d.backToMap}</Link>
        </p>
      ) : null}

      {escenaLista ? (
        <>
          {circuito.desdeCopia ? <p className="notice">{t.map.cachedNote}</p> : null}
          {circuito.origen === "local" ? <p className="page-msg">{t.map.localNote}</p> : null}
          <div className={ampliada ? "recorrido3d-marco es-ampliada" : "recorrido3d-marco"} ref={marcoRef}>
            <div className="recorrido3d-canvas">
              {primerFrame ? null : <p className="recorrido3d-carga">{t.recorrido3d.loading}</p>}
              <Suspense fallback={<p className="recorrido3d-carga">{t.recorrido3d.loading}</p>}>
                <Escena
                  modo={modo}
                  movimiento={movimiento}
                  paradas={colocadas}
                  sombras={escritorio}
                  menosMovimiento={menosMovimiento}
                  alPrimerFrame={() => setPrimerFrame(true)}
                />
              </Suspense>
            </div>
            {ampliada ? (
              <>
                <button
                  type="button"
                  className="round-btn recorrido3d-salir"
                  aria-label={t.recorrido3d.collapse}
                  onClick={salirAmpliada}
                >
                  <IcoComprimir />
                </button>
                <ControlesCamara modo={modo} setModo={setModo} pulsar={pulsar} mostrarPad={padEnAmpliada} />
              </>
            ) : (
              <button
                type="button"
                className="round-btn recorrido3d-expandir"
                aria-label={t.recorrido3d.expand}
                aria-pressed={false}
                onClick={() => setAmpliada(true)}
              >
                <IcoExpandir />
              </button>
            )}
          </div>
          <p className="recorrido3d-creditos">
            <span className="recorrido3d-creditos-autores">{pieCreditos(modelos)}. </span>
            {t.recorrido3d.credits}
          </p>
          {ampliada ? null : (
            <div className="recorrido3d-controles">
              <ControlesCamara modo={modo} setModo={setModo} pulsar={pulsar} mostrarPad={padEnCuadro} />
            </div>
          )}
          <p className="recorrido3d-ayuda">
            {modo === "orbita" ? t.recorrido3d.hintOrbit : escritorio ? t.recorrido3d.hintWalk : t.recorrido3d.hintWalkTouch}
          </p>

          <div className="recorrido3d-bar">
            <h2 className="section-title">{t.recorrido3d.list}</h2>
            <ol className="recorrido3d-lista">
              {colocadas.map(({ parada, vista }) => (
                <li key={parada.codigo}>
                  <Link className="recorrido3d-fila" to={`/i/${encodeURIComponent(parada.codigo)}`}>
                    <span className="recorrido3d-orden">{parada.orden}</span>
                    <span className="recorrido3d-fila-textos">
                      <strong className="nombre">{parada.nombreComun}</strong>
                      <span className="stop-code">{parada.codigo}</span>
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
              ))}
            </ol>
          </div>
        </>
      ) : null}
    </div>
  );
}

function ControlesCamara({
  modo,
  setModo,
  pulsar,
  mostrarPad,
}: {
  modo: ModoCamara;
  setModo: (siguiente: ModoCamara) => void;
  pulsar: (campo: keyof MovimientoTactil, valor: boolean) => void;
  mostrarPad: boolean;
}) {
  return (
    <>
      <div className="recorrido3d-modos" role="group" aria-label={t.recorrido3d.camera}>
        <button
          type="button"
          className={modo === "orbita" ? "button pill" : "button pill secondary"}
          onClick={() => setModo("orbita")}
          aria-pressed={modo === "orbita"}
        >
          {t.recorrido3d.orbit}
        </button>
        <button
          type="button"
          className={modo === "caminar" ? "button pill" : "button pill secondary"}
          onClick={() => setModo("caminar")}
          aria-pressed={modo === "caminar"}
        >
          {t.recorrido3d.walk}
        </button>
      </div>
      {mostrarPad ? <PadDireccion pulsar={pulsar} /> : null}
    </>
  );
}

function PadDireccion({ pulsar }: { pulsar: (campo: keyof MovimientoTactil, valor: boolean) => void }) {
  return (
    <div className="recorrido3d-pad" aria-label={t.recorrido3d.pad}>
      <BotonDireccion campo="adelante" etiqueta={t.recorrido3d.forward} flecha="↑" pulsar={pulsar} />
      <div className="recorrido3d-pad-fila">
        <BotonDireccion campo="izquierda" etiqueta={t.recorrido3d.left} flecha="←" pulsar={pulsar} />
        <BotonDireccion campo="atras" etiqueta={t.recorrido3d.back} flecha="↓" pulsar={pulsar} />
        <BotonDireccion campo="derecha" etiqueta={t.recorrido3d.right} flecha="→" pulsar={pulsar} />
      </div>
    </div>
  );
}

function BotonDireccion({
  campo,
  etiqueta,
  flecha,
  pulsar,
}: {
  campo: keyof MovimientoTactil;
  etiqueta: string;
  flecha: string;
  pulsar: (campo: keyof MovimientoTactil, valor: boolean) => void;
}) {
  return (
    <button
      type="button"
      className="recorrido3d-dir"
      aria-label={etiqueta}
      onPointerDown={() => pulsar(campo, true)}
      onPointerUp={() => pulsar(campo, false)}
      onPointerLeave={() => pulsar(campo, false)}
      onPointerCancel={() => pulsar(campo, false)}
    >
      <span className="recorrido3d-dir-txt">{etiqueta}</span>
      <span className="recorrido3d-dir-flecha" aria-hidden>
        {flecha}
      </span>
    </button>
  );
}

function pieCreditos(fichas: Record<string, { autor: string; licencia: string }>) {
  const lista = Object.values(fichas);
  const autores = [...new Set(lista.map((ficha) => ficha.autor))];
  const licencia = lista[0]?.licencia ?? "CC0 1.0";
  return `${autores.join(", ")} · ${licencia}`;
}

function pedirPantallaCompleta(nodo: HTMLElement | null) {
  if (!nodo?.requestFullscreen) return Promise.resolve();
  return nodo.requestFullscreen().catch(() => {
    /* El recuadro fijo cubre el viewport si el navegador no entra en pantalla nativa. */
  });
}

function elementoPantallaCompleta() {
  return document.fullscreenElement;
}

function usePreferenciasEscena() {
  const [estado, setEstado] = useState({ escritorio: false, menosMovimiento: false });
  useEffect(() => {
    const ancho = window.matchMedia("(min-width: 40rem)");
    const movimiento = window.matchMedia("(prefers-reduced-motion: reduce)");
    function sync() {
      setEstado({ escritorio: ancho.matches, menosMovimiento: movimiento.matches });
    }
    sync();
    ancho.addEventListener("change", sync);
    movimiento.addEventListener("change", sync);
    return () => {
      ancho.removeEventListener("change", sync);
      movimiento.removeEventListener("change", sync);
    };
  }, []);
  return estado;
}
