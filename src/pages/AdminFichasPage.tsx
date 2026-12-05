import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FotoParada } from "../components/FotoParada";
import { IcoAtras, IcoCheck } from "../components/Iconos";
import { t } from "../i18n";
import { listarParadasAdmin, moverParada, revisar, type ParadaAdmin } from "../lib/fichas";
import { usePageTitle } from "../lib/usePageTitle";

export function AdminFichasPage() {
  const s = t.admin.sheets;
  const [paradas, setParadas] = useState<ParadaAdmin[] | null>(null);
  const [error, setError] = useState("");
  const [moviendo, setMoviendo] = useState(false);
  usePageTitle(s.title);

  const cargar = useCallback(async () => {
    try {
      setParadas(await listarParadasAdmin());
      setError("");
    } catch (fallo) {
      setError(fallo instanceof Error ? fallo.message : s.error);
    }
  }, [s.error]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  async function mover(codigo: string, direccion: -1 | 1) {
    setMoviendo(true);
    try {
      await moverParada(codigo, direccion);
      await cargar();
    } catch (fallo) {
      setError(fallo instanceof Error ? fallo.message : s.error);
    } finally {
      setMoviendo(false);
    }
  }

  return (
    <div className="page admin">
      <Link className="admin-salir" to="/admin">
        <IcoAtras />
        {s.back}
      </Link>
      <header className="admin-head">
        <h1>{s.title}</h1>
      </header>
      <p className="page-lead">{s.lead}</p>
      <div className="actions">
        <Link className="button pill" to="/admin/fichas/nueva">
          {s.add}
        </Link>
      </div>

      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}
      {!paradas && !error ? <p className="page-msg">{s.loading}</p> : null}

      {paradas ? (
        <ul className="admin-status">
          {paradas.map((parada, indice) => {
            const revision = revisar(parada);
            return (
              <li key={parada.codigo}>
                <div className="admin-status-head">
                  <FotoParada parada={parada} tamano="pequena" className="thumb" />
                  <p>
                    <strong className="nombre">{parada.nombreComun}</strong>
                    <span className="stop-code">
                      {parada.orden} · {parada.codigo}
                    </span>
                  </p>
                  <span className={`estado-ficha ${parada.estado}`}>{s.status[parada.estado]}</span>
                </div>
                <ul className="admin-checks">
                  {(["foto", "ficha", "posicion", "indicacion"] as const).map((clave) => {
                    const mapa = { foto: "photo", ficha: "sheet", posicion: "position", indicacion: "hint" } as const;
                    const texto = t.admin.checks[mapa[clave]];
                    const bien = revision[clave];
                    return (
                      <li key={clave} className={bien ? "chip ok" : "chip falta"}>
                        {bien ? <IcoCheck /> : <span className="chip-punto" aria-hidden="true" />}
                        {bien ? texto.ok : texto.no}
                      </li>
                    );
                  })}
                </ul>
                <div className="fila-acciones">
                  <Link className="button pill secondary peque" to={`/admin/fichas/${parada.codigo}`}>
                    {s.edit}
                  </Link>
                  {parada.estado === "publicada" ? (
                    <Link className="chip enlace" to={`/admin/qr#${parada.codigo}`}>
                      {t.admin.results.qrLink}
                    </Link>
                  ) : null}
                  <span className="mover">
                    <button
                      type="button"
                      className="icono-boton"
                      aria-label={`${s.up}: ${parada.nombreComun}`}
                      disabled={moviendo || indice === 0}
                      onClick={() => void mover(parada.codigo, -1)}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="icono-boton"
                      aria-label={`${s.down}: ${parada.nombreComun}`}
                      disabled={moviendo || indice === paradas.length - 1}
                      onClick={() => void mover(parada.codigo, 1)}
                    >
                      ↓
                    </button>
                  </span>
                </div>
                {parada.editadaPor ? (
                  <p className="hint">
                    {s.editedBy} {parada.editadaPor}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
