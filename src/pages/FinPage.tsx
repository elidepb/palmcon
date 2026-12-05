import { Link } from "react-router-dom";
import { t } from "../i18n";
import { useCircuito } from "../lib/useCircuito";
import { leerVistas, visitasDelCircuito } from "../lib/visitas";
import { usePageTitle } from "../lib/usePageTitle";

export function FinPage() {
  const circuito = useCircuito();
  usePageTitle(t.finish.title);
  const paradas = circuito.estado === "listo" ? circuito.paradas : [];
  const vistas = visitasDelCircuito(paradas, leerVistas());
  const vistasEnOrden = paradas.filter((parada) => vistas.includes(parada.codigo));

  return (
    <article className="sheet">
      <h1>{t.finish.title}</h1>
      {circuito.estado === "listo" && vistasEnOrden.length > 0 ? (
        <>
          <p className="progress">
            {t.finish.lead} {vistasEnOrden.length} {t.finish.of} {paradas.length} {t.finish.tail}
          </p>
          <ul className="seen-list">
            {vistasEnOrden.map((parada) => (
              <li key={parada.codigo}>
                {parada.nombreComun}
                <span className="latin">{parada.nombreCientifico}</span>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {circuito.estado === "listo" && vistasEnOrden.length === 0 ? <p>{t.finish.none}</p> : null}
      {circuito.estado === "cargando" ? <p>{t.map.loading}</p> : null}
      {circuito.estado === "error" ? <p>{t.map.error}</p> : null}
      {circuito.estado === "vacio" ? <p>{t.map.empty}</p> : null}
      <div className="actions">
        <Link className="button" to="/encuesta">
          {t.finish.survey}
        </Link>
        <Link className="button secondary" to="/mapa">
          {t.finish.back}
        </Link>
      </div>
    </article>
  );
}
