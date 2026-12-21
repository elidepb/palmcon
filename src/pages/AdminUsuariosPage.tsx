import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { IcoAtras } from "../components/Iconos";
import { t } from "../i18n";
import { enviarJson, jsonEquipo, useSesion, type Rol } from "../lib/equipo";
import { usePageTitle } from "../lib/usePageTitle";

type Usuario = { usuario: string; nombre: string; rol: Rol; activo: boolean; creado_en: string };

export function AdminUsuariosPage() {
  const u = t.admin.users;
  const sesion = useSesion();
  const [usuarios, setUsuarios] = useState<Usuario[] | null>(null);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [nuevo, setNuevo] = useState({ usuario: "", nombre: "", clave: "", rol: "editor" as Rol });
  const [claveDe, setClaveDe] = useState<{ usuario: string; clave: string } | null>(null);
  usePageTitle(u.title);

  const cargar = useCallback(async () => {
    try {
      setUsuarios((await jsonEquipo<{ usuarios: Usuario[] }>("/admin/usuarios")).usuarios);
    } catch (fallo) {
      setError(fallo instanceof Error ? fallo.message : u.error);
    }
  }, [u.error]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  async function ejecutar(accion: () => Promise<unknown>, exito: string) {
    setError("");
    setAviso("");
    try {
      await accion();
      setAviso(exito);
      await cargar();
    } catch (fallo) {
      setError(fallo instanceof Error ? fallo.message : u.error);
    }
  }

  function crear(evento: FormEvent) {
    evento.preventDefault();
    void ejecutar(async () => {
      await enviarJson("/admin/usuarios", "POST", nuevo);
      setNuevo({ usuario: "", nombre: "", clave: "", rol: "editor" });
    }, u.created);
  }

  return (
    <div className="page admin">
      <Link className="admin-salir" to="/admin">
        <IcoAtras />
        {u.back}
      </Link>
      <header className="admin-head">
        <h1>{u.title}</h1>
      </header>
      <p className="page-lead">{u.lead}</p>

      {sesion?.rol !== "administrador" ? <p className="error">{u.adminOnly}</p> : null}
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}
      {aviso ? (
        <p className="aviso-ok" role="status">
          {aviso}
        </p>
      ) : null}

      <ul className="usuarios">
        {(usuarios ?? []).map((usuario) => (
          <li key={usuario.usuario} className={usuario.activo ? "" : "inactivo"}>
            <p>
              <strong>{usuario.nombre}</strong>
              <span className="stop-code">
                {usuario.usuario} · {usuario.rol === "administrador" ? t.admin.access.roleAdmin : t.admin.access.roleEditor}
                {usuario.activo ? "" : ` · ${u.inactive}`}
              </span>
            </p>
            <div className="fila-acciones">
              <button
                type="button"
                className="button pill secondary peque"
                onClick={() =>
                  void ejecutar(
                    () => enviarJson(`/admin/usuarios/${usuario.usuario}`, "PUT", { rol: usuario.rol === "editor" ? "administrador" : "editor" }),
                    u.updated,
                  )
                }
              >
                {usuario.rol === "editor" ? u.makeAdmin : u.makeEditor}
              </button>
              <button
                type="button"
                className="button pill secondary peque"
                onClick={() => void ejecutar(() => enviarJson(`/admin/usuarios/${usuario.usuario}`, "PUT", { activo: !usuario.activo }), u.updated)}
              >
                {usuario.activo ? u.deactivate : u.activate}
              </button>
              <button type="button" className="enlace-boton" onClick={() => setClaveDe({ usuario: usuario.usuario, clave: "" })}>
                {u.newPassword}
              </button>
            </div>
            {claveDe?.usuario === usuario.usuario ? (
              <form
                className="fila-acciones"
                onSubmit={(evento) => {
                  evento.preventDefault();
                  void ejecutar(async () => {
                    await enviarJson(`/admin/usuarios/${usuario.usuario}`, "PUT", { clave: claveDe.clave });
                    setClaveDe(null);
                  }, u.passwordChanged);
                }}
              >
                <label className="field">
                  <span>{u.passwordLabel}</span>
                  <input
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    value={claveDe.clave}
                    onChange={(e) => setClaveDe({ usuario: usuario.usuario, clave: e.target.value })}
                  />
                </label>
                <button type="submit" className="button pill peque">
                  {u.save}
                </button>
              </form>
            ) : null}
          </li>
        ))}
      </ul>

      <h2 className="section-title">{u.addTitle}</h2>
      <form className="clave" onSubmit={crear}>
        <label className="field">
          <span>{u.name}</span>
          <input type="text" value={nuevo.nombre} maxLength={80} onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })} />
        </label>
        <label className="field">
          <span>{u.user}</span>
          <input
            type="text"
            autoCapitalize="none"
            autoComplete="off"
            spellCheck={false}
            value={nuevo.usuario}
            onChange={(e) => setNuevo({ ...nuevo, usuario: e.target.value })}
          />
          <small className="hint">{u.userHelp}</small>
        </label>
        <label className="field">
          <span>{u.passwordLabel}</span>
          <input type="password" autoComplete="new-password" minLength={8} value={nuevo.clave} onChange={(e) => setNuevo({ ...nuevo, clave: e.target.value })} />
        </label>
        <label className="field">
          <span>{u.role}</span>
          <select value={nuevo.rol} onChange={(e) => setNuevo({ ...nuevo, rol: e.target.value as Rol })}>
            <option value="editor">{t.admin.access.roleEditor}</option>
            <option value="administrador">{t.admin.access.roleAdmin}</option>
          </select>
          <small className="hint">{u.roleHelp}</small>
        </label>
        <button type="submit" className="button pill">
          {u.add}
        </button>
      </form>
    </div>
  );
}
