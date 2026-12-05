import { FormEvent, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { t } from "../i18n";
import { especiesDe } from "../lib/paradas";
import { useCircuito } from "../lib/useCircuito";
import { usePageTitle } from "../lib/usePageTitle";

export function SpeciesPage() {
  const circuito = useCircuito();
  const navigate = useNavigate();
  const [consulta, setConsulta] = useState("");
  usePageTitle(t.species.title);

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
    <article className="sheet">
      <h1>{t.species.title}</h1>
      <p className="lead">{t.species.body}</p>
      {circuito.estado === "cargando" ? <p>{t.species.loading}</p> : null}
      {circuito.estado === "error" ? <p>{t.species.error}</p> : null}
      {circuito.estado === "vacio" ? <p>{t.species.empty}</p> : null}
      {circuito.estado === "listo" ? (
        <>
          <form className="search" onSubmit={ir}>
            <label htmlFor="buscar-especie">{t.species.label}</label>
            <input
              id="buscar-especie"
              type="search"
              value={consulta}
              placeholder={t.species.placeholder}
              autoComplete="off"
              onChange={(event) => setConsulta(event.target.value)}
            />
          </form>
          {especies.length === 0 ? <p>{t.species.emptyQuery}</p> : null}
          <ul className="stops">
            {especies.map((especie) => (
              <li key={especie.nombreCientifico}>
                <Link
                  className={especie.fotoPequena ? "with-thumb" : undefined}
                  to={`/i/${encodeURIComponent(especie.codigo)}`}
                >
                  <span className="num">{especie.orden}</span>
                  {especie.fotoPequena ? (
                    <img className="thumb" src={especie.fotoPequena} alt="" width={48} height={48} />
                  ) : null}
                  <span>
                    <strong>{especie.nombreComun}</strong>
                    <span className="latin">{especie.nombreCientifico}</span>
                    <span className="stop-code">{especie.codigo}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </article>
  );
}
