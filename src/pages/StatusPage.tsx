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
    </article>
  );
}
