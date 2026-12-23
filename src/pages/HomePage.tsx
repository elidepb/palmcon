import { Link } from "react-router-dom";
import { EstadoRed } from "../components/EstadoRed";
import {
  IcoChevron,
  IcoGlobo,
  IcoHoja,
  IcoMapa,
  IcoPin,
  IcoPlay,
} from "../components/Iconos";
import { Mark } from "../components/Mark";
import { t } from "../i18n";
import { especiesDe } from "../lib/paradas";
import { useCircuito } from "../lib/useCircuito";
import { usePageTitle } from "../lib/usePageTitle";

export function HomePage() {
  usePageTitle(t.appName);
  const circuito = useCircuito();
  const total =
    circuito.estado === "listo" ? especiesDe(circuito.paradas, "").length : 0;

  return (
    <div className="home">
      <section className="home-hero">
        <img
          className="home-media"
          src="/img/inicio.jpg"
          width={1672}
          height={941}
          alt=""
          fetchPriority="high"
          decoding="async"
        />
        <p className="home-brand">
          <Mark />
          <span>{t.appName}</span>
        </p>
        <EstadoRed className="home-estado" />

        <div className="home-copy">
          <h1>
            {t.home.title} <span className="acento">{t.home.titleAccent}</span>
          </h1>
          <p className="lead">{t.home.lead}</p>
          <Link className="button pill" to="/mapa">
            <IcoPlay />
            {t.home.start}
          </Link>
          {total > 0 ? (
            <ul className="home-stats">
              <li>
                <IcoHoja />
                <span>
                  <strong>{total}</strong> {t.home.stats}
                </span>
              </li>
              <li>
                <IcoPin />
                <span>{t.home.place}</span>
              </li>
            </ul>
          ) : null}
        </div>
      </section>

      <div className="home-wrap">
        <section className="home-cards" aria-label={t.nav.primary}>
          <Link className="tile" to="/mapa">
            <span className="tile-ico">
              <IcoMapa />
            </span>
            <span>{t.home.mapCard}</span>
            <IcoChevron className="tile-go" />
          </Link>
          <Link className="tile" to="/especies">
            <span className="tile-ico">
              <IcoHoja />
            </span>
            <span>{t.home.speciesCard}</span>
            <IcoChevron className="tile-go" />
          </Link>
          <Link className="tile tile-ancho" to="/recorrido-3d">
            <span className="tile-ico">
              <IcoGlobo />
            </span>
            <span>{t.home.sceneCard}</span>
            <IcoChevron className="tile-go" />
          </Link>
        </section>

        <section className="home-how">
          <h2>{t.home.howTitle}</h2>
          <ol className="steps">
            {t.home.steps.map((step, index) => (
              <li key={step.title}>
                <span className="num">{index + 1}</span>
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="home-team">
            <Link to="/admin">{t.home.team}</Link>
          </p>
        </section>
      </div>
    </div>
  );
}
