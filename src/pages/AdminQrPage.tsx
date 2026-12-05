import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { t } from "../i18n";
import { descargarBlob, dibujarPlaca, placaComoPdf, placaComoPng, planillaComoPdf } from "../lib/placa";
import type { Parada } from "../lib/paradas";
import { individualPublicUrl, PUBLIC_BASE_URL } from "../lib/publicUrl";
import { useCircuito } from "../lib/useCircuito";
import { usePageTitle } from "../lib/usePageTitle";

type Trabajo = { clave: string; estado: "preparando" | "error" } | null;

function esDesarrollo(base: string) {
  return /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\]|[^/]*\.localhost)(:|\/|$)/i.test(base);
}

function Vista({ parada }: { parada: Parada }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    setSrc(dibujarPlaca(parada, individualPublicUrl(parada.codigo)).toDataURL("image/png"));
  }, [parada]);
  return src ? (
    <img
      className="plaque-preview"
      src={src}
      alt={`${t.admin.qr.previewAlt} ${parada.nombreComun}, ${parada.codigo}`}
      width={160}
    />
  ) : (
    <span className="plaque-preview" aria-hidden="true" />
  );
}

export function AdminQrPage() {
  const circuito = useCircuito();
  const [trabajo, setTrabajo] = useState<Trabajo>(null);
  usePageTitle(t.admin.qr.title);

  async function ejecutar(clave: string, tarea: () => Promise<void>) {
    setTrabajo({ clave, estado: "preparando" });
    try {
      await tarea();
      setTrabajo(null);
    } catch {
      setTrabajo({ clave, estado: "error" });
    }
  }

  const paradas = circuito.estado === "listo" ? circuito.paradas : [];

  return (
    <article className="sheet">
      <h1>{t.admin.qr.title}</h1>
      <p>{t.admin.qr.body}</p>
      <p className="url-label">{t.admin.qr.baseLabel}</p>
      <p className="url">{PUBLIC_BASE_URL}/i/PC-001</p>
      {esDesarrollo(PUBLIC_BASE_URL) ? <p className="warning">{t.admin.qr.devWarning}</p> : null}

      {circuito.estado === "cargando" ? <p>{t.admin.qr.loading}</p> : null}
      {circuito.estado === "error" ? <p>{t.map.error}</p> : null}
      {circuito.estado === "vacio" ? <p>{t.admin.qr.empty}</p> : null}

      {paradas.length > 0 ? (
        <>
          <div className="actions">
            <button
              type="button"
              className="button"
              disabled={trabajo?.estado === "preparando"}
              onClick={() =>
                ejecutar("planilla", async () =>
                  descargarBlob(await planillaComoPdf(paradas, individualPublicUrl), "palmcon-placas.pdf"),
                )
              }
            >
              {t.admin.qr.sheet}
            </button>
          </div>
          {trabajo?.clave === "planilla" ? <Estado trabajo={trabajo} /> : null}

          <ul className="plaques">
            {paradas.map((parada) => (
              <li key={parada.codigo} id={parada.codigo}>
                <Vista parada={parada} />
                <div>
                  <strong>{parada.nombreComun}</strong>
                  <span className="stop-code">{parada.codigo}</span>
                  <span className="plaque-actions">
                    <button
                      type="button"
                      className="button secondary"
                      disabled={trabajo?.estado === "preparando"}
                      onClick={() =>
                        ejecutar(`${parada.codigo}-pdf`, async () =>
                          descargarBlob(
                            await placaComoPdf(parada, individualPublicUrl(parada.codigo)),
                            `palmcon-${parada.codigo}.pdf`,
                          ),
                        )
                      }
                    >
                      {t.admin.qr.onePdf}
                    </button>
                    <button
                      type="button"
                      className="button secondary"
                      disabled={trabajo?.estado === "preparando"}
                      onClick={() =>
                        ejecutar(`${parada.codigo}-png`, async () =>
                          descargarBlob(
                            await placaComoPng(dibujarPlaca(parada, individualPublicUrl(parada.codigo))),
                            `palmcon-${parada.codigo}.png`,
                          ),
                        )
                      }
                    >
                      {t.admin.qr.onePng}
                    </button>
                  </span>
                  {trabajo?.clave.startsWith(`${parada.codigo}-`) ? <Estado trabajo={trabajo} /> : null}
                </div>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      <div className="actions">
        <Link className="button secondary" to="/admin">
          {t.admin.qr.back}
        </Link>
      </div>
    </article>
  );
}

function Estado({ trabajo }: { trabajo: NonNullable<Trabajo> }) {
  return (
    <p role="status">{trabajo.estado === "preparando" ? t.admin.qr.working : t.admin.qr.failed}</p>
  );
}
