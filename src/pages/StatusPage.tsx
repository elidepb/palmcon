import { Link } from "react-router-dom";
import { t as texto } from "../i18n";
import { usePageTitle } from "../lib/usePageTitle";

type StatusPageProps = {
  title: string;
  body: string;
  extra?: string;
};

export function StatusPage({ title, body, extra }: StatusPageProps) {
  usePageTitle(title);

  return (
    <article className="sheet">
      <h1>{title}</h1>
      <p>{body}</p>
      {extra ? <p className="status">{extra}</p> : null}
      <div className="actions">
        <Link className="button pill" to="/">
          {texto.individual.home}
        </Link>
        <Link className="button pill secondary" to="/especies">
          {texto.individual.species}
        </Link>
      </div>
    </article>
  );
}
