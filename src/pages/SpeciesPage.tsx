import { t } from "../i18n";
import { StatusPage } from "./StatusPage";

export function SpeciesPage() {
  return <StatusPage title={t.species.title} body={t.species.body} />;
}
