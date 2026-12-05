import { t } from "../i18n";
import { StatusPage } from "./StatusPage";

export function MapPage() {
  return <StatusPage title={t.map.title} body={t.map.body} />;
}
