import { type CSSProperties, FormEvent, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FotoParada } from "../components/FotoParada";
import { IcoBuscar, IcoCheck, IcoSiguiente } from "../components/Iconos";
import { t } from "../i18n";
import { especiesDe } from "../lib/paradas";
import { useCircuito } from "../lib/useCircuito";
import { usePageTitle } from "../lib/usePageTitle";
import { useVistas } from "../lib/visitas";

export function SpeciesPage() {
  const circuito = useCircuito();
  const navigate = useNavigate();
  const [consulta, setConsulta] = useState("");
  usePageTitle(t.species.title);

  const vistas = useVistas();
  const especies = useMemo(
    () => (circuito.estado === "listo" ? especiesDe(circuito.paradas, consulta) : []),
    [circuito, consulta],
  );

  function ir(event: FormEvent) {
    event.preventDefault();
    if (especies.length === 1) {
      navigate(`/i/${encodeURIComponent(especies[0].codigo)}`);
    }
  }

  return (
    <div className="page">
      <header className="page-head">
        <h1>{t.species.heading}</h1>
      </header>
      <p className="page-lead">{t.species.body}</p>
      {circuito.estado === "cargando" ? <p className="page-msg">{t.species.loading}</p> : null}
      {circuito.estado === "error" ? <p className="page-msg">{t.species.error}</p> : null}
      {circuito.estado === "vacio" ? <p className="page-msg">{t.species.empty}</p> : null}
      {circuito.estado === "listo" ? (
        <>
          <form className="search-pill" onSubmit={ir} role="search">
            <label htmlFor="buscar-especie" className="sr-only">
              {t.species.label}
            </label>
            <IcoBuscar />
            <input
              id="buscar-especie"
              type="search"
              value={consulta}
              placeholder={t.species.placeholder}
              autoComplete="off"
              onChange={(event) => setConsulta(event.target.value)}
            />
          </form>
          <p className="count" role="status">
            {especies.length} {especies.length === 1 ? t.species.countOne : t.species.count}
          </p>
          {especies.length === 0 ? <p className="page-msg">{t.species.emptyQuery}</p> : null}
          <ul className="species-grid">
            {especies.map((especie, indice) => {
              const vista = vistas.includes(especie.codigo);
              return (
                <li key={especie.parada.nombreCientifico} style={{ "--i": Math.min(indice, 11) } as CSSProperties}>
                  <Link className="species-card" to={`/i/${encodeURIComponent(especie.codigo)}`}>
                    <FotoParada parada={especie.parada} tamano="pequena" />
                    {vista ? (
                      <span className="badge-seen">
                        <IcoCheck />
                        {t.map.seen}
                      </span>
                    ) : null}
                    <span className="species-text">
                      <strong className="nombre">{especie.nombreComun}</strong>
                      <span className="latin">{especie.nombreCientifico}</span>
                      <span className="stop-code">{especie.codigo}</span>
                    </span>
                    <span className="species-go" aria-hidden="true">
                      <IcoSiguiente />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      ) : null}
    </div>
  );
}
