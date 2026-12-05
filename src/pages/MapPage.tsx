import { useEffect } from "react";
import { Link } from "react-router-dom";
import { t } from "../i18n";
import { useCircuito } from "../lib/useCircuito";
import { leerVistas, visitasDelCircuito } from "../lib/visitas";
import { usePageTitle } from "../lib/usePageTitle";

export function MapPage() {
  const circuito = useCircuito();
  usePageTitle(t.map.title);

  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id) return;
    document.getElementById(id)?.scrollIntoView();
  }, [circuito]);
  const vistas = circuito.estado === "listo" ? visitasDelCircuito(circuito.paradas, leerVistas()) : [];

  return (
    <article className="sheet">
      <h1>{t.map.title}</h1>
      {circuito.estado === "cargando" ? <p>{t.map.loading}</p> : null}
      {circuito.estado === "error" ? <p>{t.map.error}</p> : null}
      {circuito.estado === "vacio" ? <p>{t.map.empty}</p> : null}
      {circuito.estado === "listo" ? (
        <>
          <p className="progress">
            {vistas.length} {t.map.of} {circuito.paradas.length}
          </p>
          <p className="lead">{t.map.lead}</p>
          <p>{t.map.mapLater}</p>
          {circuito.origen === "local" ? <p>{t.map.localNote}</p> : null}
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
