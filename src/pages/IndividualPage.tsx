import { useParams } from "react-router-dom";
import { t } from "../i18n";
import { individualPublicUrl } from "../lib/publicUrl";
import { usePageTitle } from "../lib/usePageTitle";

export function IndividualPage() {
  const { codigo = "" } = useParams();
  const code = decodeURIComponent(codigo);
  usePageTitle(code || t.individual.preparing);

  return (
    <article className="sheet">
      <p className="eyebrow">{t.individual.preparing}</p>
      <h1 className="code">{code}</h1>
      <p>{t.individual.body}</p>
      <p className="url-label">{t.individual.urlLabel}</p>
      <p className="url">{individualPublicUrl(code)}</p>
    </article>
  );
}
