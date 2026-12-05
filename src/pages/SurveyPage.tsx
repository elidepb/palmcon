import { t } from "../i18n";
import { StatusPage } from "./StatusPage";

export function SurveyPage() {
  return <StatusPage title={t.survey.title} body={t.survey.body} />;
}
