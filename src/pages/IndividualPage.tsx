import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { FichaPublica } from "../components/FichaPublica";
import { t } from "../i18n";
import { siguienteParada } from "../lib/paradas";
import { useCircuito } from "../lib/useCircuito";
import { registrarEscaneo } from "../lib/eventos";
import { marcarVista } from "../lib/visitas";
import { usePageTitle } from "../lib/usePageTitle";

export function IndividualPage() {
  const { codigo = "" } = useParams();
  const code = decodeURIComponent(codigo);
  const circuito = useCircuito();
  const paradas = circuito.estado === "listo" ? circuito.paradas : [];
  const parada = paradas.find((item) => item.codigo === code);
  const siguiente = circuito.estado === "listo" ? siguienteParada(paradas, code) : null;
  usePageTitle(parada?.nombreComun || code || t.individual.unavailableTitle);

  useEffect(() => {
    if (!parada) return;
    marcarVista(parada.codigo);
    registrarEscaneo(parada.individuoId);
  }, [parada]);

  if (!parada) {
    return (
      <article className="sheet">
        <h1>{circuito.estado === "cargando" ? code : t.individual.unavailableTitle}</h1>
        <p>{circuito.estado === "cargando" ? t.map.loading : t.individual.unavailableBody}</p>
        {circuito.estado !== "cargando" ? (
          <div className="actions">
            <Link className="button" to="/">
              {t.individual.home}
            </Link>
            <Link className="button secondary" to="/especies">
              {t.individual.species}
            </Link>
          </div>
        ) : null}
      </article>
    );
  }

  return (
    <article className="sheet">
      <FichaPublica parada={parada} />
      <div className="actions">
        <Link className="button secondary" to={`/mapa#${encodeURIComponent(parada.codigo)}`}>
          {t.ficha.map}
        </Link>
        {siguiente && siguiente !== "fin" ? (
          <Link className="button" to={`/i/${encodeURIComponent(siguiente.codigo)}`}>
            {t.individual.next}
          </Link>
        ) : null}
        {siguiente === "fin" ? (
          <Link className="button" to="/fin">
            {t.individual.end}
          </Link>
        ) : null}
        <Link className="button secondary" to="/encuesta">
          {t.survey.rate}
        </Link>
      </div>
    </article>
  );
}
