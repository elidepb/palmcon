// Cuentas del equipo (RF-10): usuarios con rol editor o administrador y sesiones con vencimiento.
// Las claves se guardan con scrypt y sal propia; de la sesión solo se guarda el hash del token.
import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

export const ROLES = ["editor", "administrador"];
export const HORAS_DE_SESION = 12;
const USUARIO = /^[a-z0-9._-]{3,40}$/;

export class ErrorDeCuenta extends Error {
  constructor(mensaje, estado = 422) {
    super(mensaje);
    this.estado = estado;
  }
}

function hashearClave(clave) {
  const sal = randomBytes(16);
  return `${sal.toString("hex")}:${scryptSync(clave, sal, 32).toString("hex")}`;
}

function claveCorrecta(clave, guardada) {
  const [sal, hash] = String(guardada).split(":");
  if (!sal || !hash) return false;
  const calculado = scryptSync(clave, Buffer.from(sal, "hex"), 32);
  const esperado = Buffer.from(hash, "hex");
  return calculado.length === esperado.length && timingSafeEqual(calculado, esperado);
}

const huella = (token) => createHash("sha256").update(token).digest("hex");

function validarClaveNueva(clave) {
  if (typeof clave !== "string" || clave.length < 8 || clave.length > 200) {
    throw new ErrorDeCuenta("La clave debe tener entre 8 y 200 caracteres.");
  }
}

const publico = (fila) => ({
  usuario: fila.usuario,
  nombre: fila.nombre,
  rol: fila.rol,
  activo: fila.activo === 1,
  creado_en: fila.creado_en,
});

export function crearUsuario(db, { usuario, nombre, clave, rol }) {
  const alias = String(usuario ?? "").trim().toLowerCase();
  if (!USUARIO.test(alias)) {
    throw new ErrorDeCuenta("El usuario lleva de 3 a 40 letras minúsculas, números, punto, guion o guion bajo.");
  }
  const nombreCompleto = String(nombre ?? "").trim();
  if (!nombreCompleto || nombreCompleto.length > 80) throw new ErrorDeCuenta("Escribe el nombre de la persona.");
  if (!ROLES.includes(rol)) throw new ErrorDeCuenta("El rol no es válido.");
  validarClaveNueva(clave);
  try {
    db.prepare("INSERT INTO usuarios (usuario, nombre, rol, clave) VALUES (?, ?, ?, ?)").run(
      alias,
      nombreCompleto,
      rol,
      hashearClave(clave),
    );
  } catch (error) {
    if (String(error?.message).includes("UNIQUE")) throw new ErrorDeCuenta("Ese usuario ya existe.", 409);
    throw error;
  }
  return publico(db.prepare("SELECT * FROM usuarios WHERE usuario = ?").get(alias));
}

export function listarUsuarios(db) {
  return db.prepare("SELECT * FROM usuarios ORDER BY id").all().map(publico);
}

/** Cambia clave, rol, nombre o si la cuenta está activa. Siempre debe quedar un administrador activo. */
export function actualizarUsuario(db, alias, cambios) {
  const actual = db.prepare("SELECT * FROM usuarios WHERE usuario = ?").get(alias);
  if (!actual) throw new ErrorDeCuenta("No existe ese usuario.", 404);
  const rol = cambios.rol ?? actual.rol;
  const activo = cambios.activo === undefined ? actual.activo === 1 : cambios.activo === true;
  if (!ROLES.includes(rol)) throw new ErrorDeCuenta("El rol no es válido.");
  const nombre = cambios.nombre === undefined ? actual.nombre : String(cambios.nombre).trim();
  if (!nombre || nombre.length > 80) throw new ErrorDeCuenta("Escribe el nombre de la persona.");

  const eraAdministrador = actual.rol === "administrador" && actual.activo === 1;
  const seguira = rol === "administrador" && activo;
  if (eraAdministrador && !seguira) {
    const { total } = db
      .prepare("SELECT COUNT(*) AS total FROM usuarios WHERE rol = 'administrador' AND activo = 1 AND usuario <> ?")
      .get(alias);
    if (total === 0) throw new ErrorDeCuenta("Tiene que quedar al menos un administrador activo.", 409);
  }

  let clave = actual.clave;
  if (cambios.clave !== undefined) {
    validarClaveNueva(cambios.clave);
    clave = hashearClave(cambios.clave);
  }
  db.prepare("UPDATE usuarios SET nombre = ?, rol = ?, activo = ?, clave = ? WHERE usuario = ?").run(
    nombre,
    rol,
    activo ? 1 : 0,
    clave,
    alias,
  );
  // Si cambió la clave, el rol o se desactivó, las sesiones abiertas dejan de valer.
  if (cambios.clave !== undefined || !activo || rol !== actual.rol) {
    db.prepare("DELETE FROM sesiones WHERE usuario_id = ?").run(actual.id);
  }
  return publico(db.prepare("SELECT * FROM usuarios WHERE usuario = ?").get(alias));
}

/** Con la base sin usuarios se crea "admin" con la clave maestra del servidor (ADMIN_TOKEN). */
export function asegurarAdministradorInicial(db, clave) {
  if (!clave || clave.length < 8) return false;
  const { total } = db.prepare("SELECT COUNT(*) AS total FROM usuarios").get();
  if (total > 0) return false;
  crearUsuario(db, { usuario: "admin", nombre: "Administración", clave, rol: "administrador" });
  return true;
}

export function iniciarSesion(db, usuario, clave) {
  const alias = String(usuario ?? "").trim().toLowerCase();
  const fila = db.prepare("SELECT * FROM usuarios WHERE usuario = ?").get(alias);
  // Se calcula el hash aunque el usuario no exista, para que el tiempo no delate cuáles existen.
  const correcta = claveCorrecta(String(clave ?? ""), fila?.clave ?? "00:00");
  if (!fila || fila.activo !== 1 || !correcta) return null;

  const ahora = new Date();
  db.prepare("DELETE FROM sesiones WHERE expira_en < ?").run(ahora.toISOString());
  const token = randomBytes(32).toString("hex");
  const expira = new Date(ahora.getTime() + HORAS_DE_SESION * 3_600_000);
  db.prepare("INSERT INTO sesiones (token, usuario_id, expira_en) VALUES (?, ?, ?)").run(
    huella(token),
    fila.id,
    expira.toISOString(),
  );
  return { token, expira_en: expira.toISOString(), usuario: fila.usuario, nombre: fila.nombre, rol: fila.rol };
}

export function usuarioDeToken(db, token) {
  if (!token) return null;
  const fila = db
    .prepare(
      `SELECT u.usuario, u.nombre, u.rol FROM sesiones s JOIN usuarios u ON u.id = s.usuario_id
       WHERE s.token = ? AND s.expira_en > ? AND u.activo = 1`,
    )
    .get(huella(token), new Date().toISOString());
  return fila ? { usuario: fila.usuario, nombre: fila.nombre, rol: fila.rol } : null;
}

export function cerrarSesion(db, token) {
  if (token) db.prepare("DELETE FROM sesiones WHERE token = ?").run(huella(token));
}
