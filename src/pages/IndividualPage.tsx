import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { t } from "../i18n";
import { individualPublicUrl } from "../lib/publicUrl";
import { siguienteParada } from "../lib/paradas";
import { useCircuito } from "../lib/useCircuito";
import { marcarVista } from "../lib/visitas";
import { usePageTitle } from "../lib/usePageTitle";

export function IndividualPage() {
  const { codigo = "" } = useParams();
  const code = decodeURIComponent(codigo);
  const circuito = useCircuito();
  const paradas = circuito.estado === "listo" ? circuito.paradas : [];
  const parada = paradas.find((item) => item.codigo === code);
  const siguiente = circuito.estado === "listo" ? siguienteParada(paradas, code) : null;
  usePageTitle(parada?.nombreComun || code || t.individual.preparing);

  useEffect(() => {
    if (parada) marcarVista(parada.codigo);
  }, [parada]);

  return (
    <article className="sheet">
      {parada ? (
        <>
          {circuito.estado === "listo" && circuito.origen === "local" ? (
            <p className="eyebrow">{t.individual.preparing}</p>
          ) : null}
          <h1>{parada.nombreComun}</h1>
          <p className="latin">{parada.nombreCientifico}</p>
          <p className="code">{parada.codigo}</p>
          {circuito.estado === "listo" && circuito.origen === "local" ? <p>{t.individual.body}</p> : null}
        </>
      ) : (
        <>
          <p className="eyebrow">{t.individual.preparing}</p>
          <h1 className="code">{code}</h1>
          <p>{circuito.estado === "cargando" ? t.map.loading : t.individual.missing}</p>
        </>
      )}
      <div className="actions">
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
        {!parada && circuito.estado !== "cargando" ? (
          <>
            <Link className="button" to="/">
              {t.individual.home}
            </Link>
            <Link className="button secondary" to="/especies">
              {t.individual.species}
            </Link>
          </>
        ) : null}
      </div>
      <p className="url-label">{t.individual.urlLabel}</p>
      <p className="url">{individualPublicUrl(code)}</p>
    </article>
  );
}
