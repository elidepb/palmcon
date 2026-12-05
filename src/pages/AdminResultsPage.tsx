import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { IcoAtras } from "../components/Iconos";
import { t } from "../i18n";
import { jsonEquipo, pedirEquipo } from "../lib/equipo";
import { descargarBlob } from "../lib/placa";
import { usePageTitle } from "../lib/usePageTitle";

type Resumen = {
  ejemplares: number;
  personas: number;
  recorridosCompletos: number;
  encuestas: { total: number; promedio: number | null };
  porPerfil: { perfil: string; total: number }[];
  porAprendizaje: { aprendizaje: string; total: number }[];
  comentarios: { creada_en: string; puntaje: number; comentario: string }[];
  escaneosPorParada: { codigo: string; escaneos: number; visitantes: number }[];
  vistasDeMapa: { total: number; visitantes: number };
};

export function AdminResultsPage() {
  const r = t.admin.results;
  const [estado, setEstado] = useState<"carga" | "listo" | "error">("carga");
  const [datos, setDatos] = useState<Resumen | null>(null);
  const [avisoDescarga, setAvisoDescarga] = useState("");
  usePageTitle(r.title);

  useEffect(() => {
    let activo = true;
    jsonEquipo<Resumen>("/admin/resumen")
      .then((resumen) => {
        if (!activo) return;
        setDatos(resumen);
        setEstado("listo");
      })
      .catch(() => {
        if (activo) setEstado("error");
      });
    return () => {
      activo = false;
    };
  }, []);

  async function descargar(tabla: "encuestas" | "eventos" | "paradas") {
    const formato = tabla === "paradas" ? "json" : "csv";
    setAvisoDescarga("");
    try {
      const respuesta = await pedirEquipo(`/admin/exportar?tabla=${tabla}&formato=${formato}`);
      if (!respuesta.ok) throw new Error(String(respuesta.status));
      descargarBlob(await respuesta.blob(), `palmcon-${tabla}.${formato}`);
    } catch {
      setAvisoDescarga(r.downloadError);
    }
  }

  return (
    <div className="page admin">
      <Link className="admin-salir" to="/admin">
        <IcoAtras />
        {r.back}
      </Link>
      <header className="admin-head">
        <h1>{r.title}</h1>
      </header>
      <p className="page-lead">{r.lead}</p>

      {estado === "carga" ? <p className="page-msg">{r.loading}</p> : null}
      {estado === "error" ? (
        <p className="page-msg" role="alert">
          {r.error}
        </p>
      ) : null}

      {estado === "listo" && datos ? (
        <>
          <ul className="admin-stats resultados">
            <Indicador valor={datos.ejemplares} etiqueta={r.indicators.specimens} />
            <Indicador valor={datos.personas} etiqueta={r.indicators.people} />
            <Indicador valor={datos.recorridosCompletos} etiqueta={r.indicators.complete} />
            <Indicador
              valor={datos.encuestas.promedio === null ? "—" : `${datos.encuestas.promedio} / 5`}
              etiqueta={r.indicators.score}
            />
            <Indicador valor={datos.encuestas.total} etiqueta={r.indicators.surveys} />
            <Indicador valor={datos.vistasDeMapa.total} etiqueta={r.indicators.mapViews} />
          </ul>

          <h2 className="section-title">{r.learningTitle}</h2>
          <Barras
            filas={datos.porAprendizaje.map((f) => ({
              etiqueta: r.learn[f.aprendizaje as keyof typeof r.learn] ?? f.aprendizaje,
              total: f.total,
            }))}
          />

          <h2 className="section-title">{r.profileTitle}</h2>
          <Barras
            filas={datos.porPerfil.map((f) => ({
              etiqueta: r.profile[f.perfil as keyof typeof r.profile] ?? f.perfil,
              total: f.total,
            }))}
          />

          <h2 className="section-title">{r.scansTitle}</h2>
          <Barras
            filas={datos.escaneosPorParada.map((f) => ({
              etiqueta: f.codigo,
              total: f.escaneos,
              nota: `${f.visitantes} ${f.visitantes === 1 ? r.visitor : r.visitors}`,
            }))}
          />

          <h2 className="section-title">{r.commentsTitle}</h2>
          {datos.comentarios.length === 0 ? <p className="page-msg">{r.noComments}</p> : null}
          <ul className="comentarios">
            {datos.comentarios.map((c) => (
              <li key={`${c.creada_en}-${c.comentario.slice(0, 8)}`}>
                <strong>{c.puntaje} / 5</strong>
                <span>{c.comentario}</span>
              </li>
            ))}
          </ul>

          <h2 className="section-title">{r.downloadTitle}</h2>
          <p className="page-lead">{r.downloadBody}</p>
          {datos.encuestas.total === 0 ? <p className="notice">{r.downloadNoSurveys}</p> : null}
          <div className="actions">
            {(["encuestas", "eventos", "paradas"] as const).map((tabla) => (
              <button key={tabla} type="button" className="button pill secondary" onClick={() => void descargar(tabla)}>
                {r.downloads[tabla]}
              </button>
            ))}
          </div>
          {avisoDescarga ? (
            <p className="error" role="alert">
              {avisoDescarga}
            </p>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

function Indicador({ valor, etiqueta }: { valor: string | number; etiqueta: string }) {
  return (
    <li>
      <strong>{valor}</strong>
      <span>{etiqueta}</span>
    </li>
  );
}

function Barras({ filas }: { filas: { etiqueta: string; total: number; nota?: string }[] }) {
  const maximo = Math.max(1, ...filas.map((f) => f.total));
  if (filas.length === 0) return <p className="page-msg">—</p>;
  return (
    <ul className="barras">
      {filas.map((fila) => (
        <li key={fila.etiqueta}>
          <span className="barras-etiqueta">{fila.etiqueta}</span>
          <span className="barras-pista" aria-hidden="true">
            <span style={{ width: `${(fila.total / maximo) * 100}%` }} />
          </span>
          <span className="barras-total">
            {fila.total}
            {fila.nota ? <small> · {fila.nota}</small> : null}
          </span>
        </li>
      ))}
    </ul>
  );
}

