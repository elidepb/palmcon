import { t } from "../i18n";

/** Lo que se ve si una pantalla falla: un mensaje en español y cómo seguir, nunca la traza técnica. */
export function PaginaDeError() {
  return (
    <article className="sheet" role="alert">
      <h1>{t.crash.title}</h1>
      <p>{t.crash.body}</p>
      <div className="actions">
        <button type="button" className="button pill" onClick={() => window.location.reload()}>
          {t.crash.reload}
        </button>
        <a className="button pill secondary" href="/">
          {t.individual.home}
        </a>
      </div>
    </article>
  );
}
