import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { t } from "../i18n";
import { enviarEncuesta, LIMITE_COMENTARIO, yaRespondio, type Perfil } from "../lib/encuesta";
import { useCircuito } from "../lib/useCircuito";
import { usePageTitle } from "../lib/usePageTitle";

const PUNTAJES = [1, 2, 3, 4, 5] as const;

export function SurveyPage() {
  const circuito = useCircuito();
  const [puntaje, setPuntaje] = useState(0);
  const [perfil, setPerfil] = useState<Perfil | "">("");
  const [claro, setClaro] = useState("");
  const [mejorar, setMejorar] = useState("");
  const [falta, setFalta] = useState(false);
  const [enviada, setEnviada] = useState(false);
  usePageTitle(t.survey.title);

  const circuitoId = circuito.estado === "listo" ? circuito.circuitoId : undefined;
  const sinBase = circuito.estado === "listo" && circuito.origen === "local";

  function alEnviar(evento: FormEvent) {
    evento.preventDefault();
    if (puntaje < 1) {
      setFalta(true);
      return;
    }
    enviarEncuesta({ puntaje, perfil, claro, mejorar }, circuitoId);
    setEnviada(true);
  }

  if (enviada || yaRespondio()) {
    return (
      <article className="sheet">
        <h1>{t.survey.thanksTitle}</h1>
        <p>{!enviada ? t.survey.alreadyAnswered : sinBase ? t.survey.notSaved : t.survey.thanks}</p>
        <div className="actions">
          <Link className="button" to="/">
            {t.individual.home}
          </Link>
          <Link className="button secondary" to="/mapa">
            {t.finish.back}
          </Link>
        </div>
      </article>
    );
  }

  return (
    <article className="sheet">
      <h1>{t.survey.title}</h1>
      <p>{t.survey.body}</p>
      <form className="survey" onSubmit={alEnviar} noValidate>
        <fieldset aria-describedby={falta ? "puntaje-falta" : undefined}>
          <legend>{t.survey.q1}</legend>
          <div className="scores">
            {PUNTAJES.map((valor) => (
              <label key={valor} className={puntaje === valor ? "score on" : "score"}>
                <input
                  type="radio"
                  name="puntaje"
                  value={valor}
                  checked={puntaje === valor}
                  onChange={() => {
                    setPuntaje(valor);
                    setFalta(false);
                  }}
                />
                <span>{valor}</span>
              </label>
            ))}
          </div>
          <p className="scale">
            <span>{t.survey.low}</span>
            <span>{t.survey.high}</span>
          </p>
          {falta ? (
            <p id="puntaje-falta" className="error" role="alert">
              {t.survey.missing}
            </p>
          ) : null}
        </fieldset>

        <fieldset>
          <legend>{t.survey.q2}</legend>
          <div className="choices">
            {(["estudiante", "visitante"] as const).map((valor) => (
              <label key={valor} className={perfil === valor ? "choice on" : "choice"}>
                <input
                  type="radio"
                  name="perfil"
                  value={valor}
                  checked={perfil === valor}
                  onChange={() => setPerfil(valor)}
                />
                <span>{valor === "estudiante" ? t.survey.student : t.survey.visitor}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <label className="field">
          <span>{t.survey.q3}</span>
          <textarea
            rows={3}
            maxLength={LIMITE_COMENTARIO}
            value={claro}
            onChange={(e) => setClaro(e.target.value)}
          />
        </label>

        <label className="field">
          <span>{t.survey.q4}</span>
          <textarea
            rows={3}
            maxLength={LIMITE_COMENTARIO}
            value={mejorar}
            onChange={(e) => setMejorar(e.target.value)}
          />
        </label>

        <p className="privacy">{t.survey.privacy}</p>
        <div className="actions">
          <button type="submit" className="button">
            {t.survey.send}
          </button>
        </div>
      </form>
    </article>
  );
}
