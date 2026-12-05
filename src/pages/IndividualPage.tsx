import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { FichaPublica } from "../components/FichaPublica";
import { IcoMarcador, IcoPin, IcoSiguiente } from "../components/Iconos";
import { t } from "../i18n";
import { siguienteParada } from "../lib/paradas";
import { useCircuito } from "../lib/useCircuito";
import { registrarEscaneo } from "../lib/eventos";
import { marcarVista, quitarVista, useVistas } from "../lib/visitas";
import { usePageTitle } from "../lib/usePageTitle";

export function IndividualPage() {
  const { codigo = "" } = useParams();
  let code = codigo;
  try {
    code = decodeURIComponent(codigo);
  } catch {
    // Un enlace mal copiado no debe romper la pantalla: se muestra "no encontrada".
  }
  code = code.trim().toUpperCase();
  const circuito = useCircuito();
  const paradas = circuito.estado === "listo" ? circuito.paradas : [];
  const parada = paradas.find((item) => item.codigo === code);
  const siguiente = circuito.estado === "listo" ? siguienteParada(paradas, code) : null;
  const nombre = parada?.nombreComun ?? "";
  usePageTitle(nombre ? nombre.charAt(0).toUpperCase() + nombre.slice(1) : code || t.individual.unavailableTitle);

  const vistas = useVistas();
  const vista = parada ? vistas.includes(parada.codigo) : false;

  useEffect(() => {
    if (!parada) return;
    marcarVista(parada.codigo);
    registrarEscaneo(parada.codigo);
  }, [parada]);

  if (!parada) {
    return (
      <div className="page narrow">
        <header className="page-head">
          <h1>{circuito.estado === "cargando" ? code : t.individual.unavailableTitle}</h1>
        </header>
        <p className="page-msg">{circuito.estado === "cargando" ? t.map.loading : t.individual.unavailableBody}</p>
        {circuito.estado !== "cargando" ? (
          <div className="actions">
            <Link className="button pill" to="/">
              {t.individual.home}
            </Link>
            <Link className="button pill secondary" to="/especies">
              {t.individual.species}
            </Link>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <FichaPublica
      parada={parada}
      otros={paradas.filter((item) => item.nombreCientifico === parada.nombreCientifico && item.codigo !== parada.codigo)}
      accion={
        <button
          type="button"
          className={vista ? "round-btn ficha-guardar activo" : "round-btn ficha-guardar"}
          aria-pressed={vista}
          aria-label={vista ? t.progress.unmark : t.progress.mark}
          title={vista ? t.progress.unmark : t.progress.mark}
          onClick={() => (vista ? quitarVista(parada.codigo) : marcarVista(parada.codigo))}
        >
          <IcoMarcador llena={vista} />
        </button>
      }
    >
      <div className="actions ficha-acciones">
        {siguiente && siguiente !== "fin" ? (
          <Link className="button pill" to={`/i/${encodeURIComponent(siguiente.codigo)}`}>
            {t.individual.next}
            <IcoSiguiente />
          </Link>
        ) : null}
        {siguiente === "fin" ? (
          <Link className="button pill" to="/fin">
            {t.individual.end}
            <IcoSiguiente />
          </Link>
        ) : null}
        <Link className="button pill secondary" to={`/mapa#${encodeURIComponent(parada.codigo)}`}>
          <IcoPin />
          {t.ficha.map}
        </Link>
        <Link className="text-link" to="/encuesta">
          {t.survey.rate}
        </Link>
      </div>
    </FichaPublica>
  );
}
