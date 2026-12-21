import { useState, type FormEvent } from "react";
import { Link, Outlet } from "react-router-dom";
import { t } from "../i18n";
import { entrar, salir, useSesion } from "../lib/equipo";
import { usePageTitle } from "../lib/usePageTitle";
import { IcoAtras } from "./Iconos";

/** Todo lo que cuelga de /admin pide usuario y clave (RF-10). */
export function AccesoEquipo() {
  const sesion = useSesion();
  if (!sesion) return <Ingreso />;
  const a = t.admin.access;
  return (
    <>
      <div className="sesion-barra">
        <span>
          {sesion.nombre} · <strong>{sesion.rol === "administrador" ? a.roleAdmin : a.roleEditor}</strong>
        </span>
        <button type="button" className="enlace-boton" onClick={() => void salir()}>
          {a.exit}
        </button>
      </div>
      <Outlet />
    </>
  );
}

function Ingreso() {
  const a = t.admin.access;
  const [usuario, setUsuario] = useState("");
  const [clave, setClave] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  usePageTitle(a.title);

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    if (!usuario.trim() || !clave) return;
    setEnviando(true);
    setError("");
    try {
      await entrar(usuario.trim(), clave);
    } catch (fallo) {
      setError(fallo instanceof Error ? fallo.message : a.failed);
      setEnviando(false);
    }
  }

  return (
    <div className="page admin">
      <Link className="admin-salir" to="/">
        <IcoAtras />
        {t.admin.backToSite}
      </Link>
      <header className="admin-head">
        <h1>{a.title}</h1>
      </header>
      <p className="page-lead">{a.lead}</p>
      <form className="clave" onSubmit={(e) => void enviar(e)}>
        <label className="field">
          <span>{a.user}</span>
          <input
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={usuario}
            onChange={(e) => setUsuario(e.target.value)}
          />
        </label>
        <label className="field">
          <span>{a.password}</span>
          <input type="password" autoComplete="current-password" value={clave} onChange={(e) => setClave(e.target.value)} />
        </label>
        {error ? (
          <p className="error" role="alert">
            {error}
          </p>
        ) : null}
        <button type="submit" className="button pill" disabled={enviando}>
          {enviando ? a.entering : a.enter}
        </button>
        <p className="hint">{a.help}</p>
      </form>
    </div>
  );
}
