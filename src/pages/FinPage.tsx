import { Link } from "react-router-dom";
import { t } from "../i18n";
import { useCircuito } from "../lib/useCircuito";
import { ReiniciarRecorrido } from "../components/ReiniciarRecorrido";
import { useVistas, visitasDelCircuito } from "../lib/visitas";
import { usePageTitle } from "../lib/usePageTitle";

export function FinPage() {
  const circuito = useCircuito();
  usePageTitle(t.finish.title);
  const paradas = circuito.estado === "listo" ? circuito.paradas : [];
  const vistas = visitasDelCircuito(paradas, useVistas());
  const vistasEnOrden = paradas.filter((parada) => vistas.includes(parada.codigo));

  const completo = paradas.length > 0 && vistasEnOrden.length === paradas.length;

  return (
    <div className="page narrow">
      <header className="page-head">
        <h1>{completo ? t.finish.doneTitle : t.finish.title}</h1>
      </header>
      {circuito.estado === "listo" && vistasEnOrden.length > 0 ? (
        <p className="page-lead">
          {completo
            ? `${t.finish.doneLead} ${paradas.length} ${t.finish.doneTail}`
            : `${t.finish.lead} ${vistasEnOrden.length} ${t.finish.of} ${paradas.length} ${t.finish.tail}`}
        </p>
      ) : null}
      {circuito.estado === "listo" && vistasEnOrden.length === 0 ? <p className="page-msg">{t.finish.none}</p> : null}
      {circuito.estado === "cargando" ? <p className="page-msg">{t.map.loading}</p> : null}
      {circuito.estado === "error" ? <p className="page-msg">{t.map.error}</p> : null}
      {circuito.estado === "vacio" ? <p className="page-msg">{t.map.empty}</p> : null}
      <div className="actions">
        <Link className="button pill" to="/encuesta">
          {t.finish.survey}
        </Link>
        <Link className="button pill secondary" to="/mapa">
          {t.finish.back}
        </Link>
      </div>
      {vistasEnOrden.length > 0 ? (
        <details className="ficha-bloque ficha-detalle">
          <summary>
            {t.finish.seenSummary} ({vistasEnOrden.length})
          </summary>
          <ul className="seen-list">
            {vistasEnOrden.map((parada) => (
              <li key={parada.codigo} className="nombre">
                {parada.nombreComun}
                <span className="latin">{parada.nombreCientifico}</span>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
      {vistasEnOrden.length > 0 ? (
        <div className="actions">
          <ReiniciarRecorrido />
        </div>
      ) : null}
    </div>
  );
}
