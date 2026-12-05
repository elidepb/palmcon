import { Link } from "react-router-dom";
import { t } from "../i18n";
import { usePageTitle } from "../lib/usePageTitle";

export function HomePage() {
  usePageTitle(t.appName);

  return (
    <article className="sheet">
      <p className="eyebrow">{t.home.eyebrow}</p>
      <h1>{t.appName}</h1>
      <p className="lead">{t.home.lead}</p>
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
      <div className="actions">
        <Link className="button" to="/mapa">
          {t.home.start}
        </Link>
        <Link className="button secondary" to="/especies">
          {t.home.species}
        </Link>
      </div>
    </article>
  );
}
