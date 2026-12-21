import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { IcoAtras, IcoChevron, IcoEncuesta, IcoGlobo, IcoHoja, IcoPin } from "../components/Iconos";
import { t } from "../i18n";
import { listarParadasAdmin, type ParadaAdmin } from "../lib/fichas";
import { useSesion } from "../lib/equipo";
import { usePageTitle } from "../lib/usePageTitle";

type Herramienta = { clave: keyof typeof t.admin.tools; icono: ReactNode; to: string };

export function AdminPage() {
  const sesion = useSesion();
  const [paradas, setParadas] = useState<ParadaAdmin[] | null>(null);
  const [fallo, setFallo] = useState(false);
  usePageTitle(t.admin.title);

  useEffect(() => {
    let activa = true;
    listarParadasAdmin()
      .then((lista) => {
        if (activa) setParadas(lista);
      })
      .catch(() => {
        if (activa) setFallo(true);
      });
    return () => {
      activa = false;
    };
  }, []);

  const publicadas = paradas?.filter((p) => p.estado === "publicada").length ?? 0;

  const herramientas: Herramienta[] = [
    { clave: "sheets", icono: <IcoHoja />, to: "/admin/fichas" },
    { clave: "qr", icono: <IcoEncuesta />, to: "/admin/qr" },
    { clave: "results", icono: <IcoPin />, to: "/admin/resultados" },
  ];
  if (sesion?.rol === "administrador") herramientas.push({ clave: "users", icono: <IcoGlobo />, to: "/admin/usuarios" });

  return (
    <div className="page admin">
      <Link className="admin-salir" to="/">
        <IcoAtras />
        {t.admin.backToSite}
      </Link>
      <header className="admin-head">
        <h1>{t.admin.title}</h1>
        <p className={fallo ? "estado-red sin-linea" : "estado-red en-linea"}>
          <span className="punto" aria-hidden="true" />
          {fallo ? t.admin.dataPending : t.admin.dataReady}
        </p>
      </header>
      <p className="page-lead">{t.admin.lead}</p>
      {fallo ? <p className="notice">{t.admin.dataPendingNote}</p> : null}

      {paradas ? (
        <ul className="admin-stats">
          <li>
            <strong>{paradas.length}</strong>
            <span>{t.admin.stats.stops}</span>
          </li>
          <li>
            <strong>{publicadas}</strong>
            <span>{t.admin.stats.published}</span>
          </li>
          <li>
            <strong>{paradas.length - publicadas}</strong>
            <span>{t.admin.stats.pending}</span>
          </li>
        </ul>
      ) : null}

      <h2 className="section-title">{t.admin.toolsTitle}</h2>
      <ul className="admin-tools">
        {herramientas.map((herramienta) => {
          const texto = t.admin.tools[herramienta.clave];
          return (
            <li key={herramienta.clave}>
              <Link className="admin-tool" to={herramienta.to}>
                <span className="tile-ico">{herramienta.icono}</span>
                <span className="admin-tool-text">
                  <strong>{texto.title}</strong>
                  <span>{texto.body}</span>
                </span>
                <IcoChevron className="row-go" />
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
