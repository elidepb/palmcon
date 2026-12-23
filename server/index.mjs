// Servidor de PALMCON: sirve la web compilada (dist/) y la API del piloto. Sin dependencias:
// solo Node 22.13 o superior (usa node:sqlite). Se pone detrás de Caddy o Nginx para el HTTPS.
import { createHash, timingSafeEqual } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import {
  actualizarUsuario,
  asegurarAdministradorInicial,
  cerrarSesion,
  crearUsuario,
  iniciarSesion,
  listarUsuarios,
  usuarioDeToken,
} from "./cuentas.mjs";
import { abrirBase, circuitoPublicado, exportar, guardarEncuesta, guardarEvento, resumen } from "./db.mjs";
import {
  borrarParada,
  cambiarEstado,
  crearParada,
  ErrorDeFicha,
  guardarParada,
  leerParada,
  listarParadas,
  moverParada,
  validarParada,
} from "./fichas.mjs";

const AQUI = fileURLToPath(new URL(".", import.meta.url));

const TIPOS = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".glb": "model/gltf-binary",
  ".gltf": "model/gltf+json",
};
const COMPRIMIBLES = new Set([".html", ".js", ".css", ".json", ".webmanifest", ".svg", ".txt"]);
const SIN_CACHE = new Set(["/index.html", "/sw.js", "/registerSW.js", "/manifest.webmanifest"]);

const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://tile.openstreetmap.org https://*.tile.openstreetmap.org",
  "connect-src 'self' https://tile.openstreetmap.org https://*.tile.openstreetmap.org",
  "font-src 'self' data:",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const MAX_CUERPO = 8 * 1024;
// Las fichas completas del equipo son más largas que una encuesta.
const MAX_CUERPO_ADMIN = 60 * 1024;
const MAX_FOTO = 3 * 1024 * 1024;
// Un grupo escolar comparte la misma IP del wifi, por eso el tope es alto.
const LIMITE_POR_MINUTO = 600;
const LIMITE_ENTRADAS_POR_MINUTO = 12;
const CODIGO = /^PC-\d{3,4}$/;
const ARCHIVO_SUBIDO = /^pc-\d{3,4}-[a-f0-9]{10}(-p)?\.jpg$/;

function cabeceras(extra = {}) {
  return {
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Frame-Options": "DENY",
    "Permissions-Policy": "geolocation=(self), camera=(), microphone=()",
    "Content-Security-Policy": CSP,
    ...extra,
  };
}

function responderJson(res, estado, cuerpo, extra = {}) {
  const datos = JSON.stringify(cuerpo);
  res.writeHead(estado, cabeceras({ "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extra }));
  res.end(datos);
}

function leerBinario(req, limite) {
  return new Promise((resolver, rechazar) => {
    const partes = [];
    let tamano = 0;
    req.on("data", (parte) => {
      tamano += parte.length;
      if (tamano > limite) {
        rechazar(Object.assign(new Error("Cuerpo demasiado grande"), { estado: 413 }));
        req.destroy();
        return;
      }
      partes.push(parte);
    });
    req.on("end", () => resolver(Buffer.concat(partes)));
    req.on("error", rechazar);
  });
}

async function leerCuerpo(req, limite = MAX_CUERPO) {
  const binario = await leerBinario(req, limite);
  try {
    return JSON.parse(binario.toString("utf8"));
  } catch {
    throw Object.assign(new Error("JSON inválido"), { estado: 400 });
  }
}

const esTexto = (valor, maximo) => typeof valor === "string" && valor.trim().length > 0 && valor.length <= maximo;

function validarEvento(cuerpo, codigos) {
  if (!cuerpo || typeof cuerpo !== "object") return null;
  const { tipo, sesion_anonima } = cuerpo;
  if (tipo !== "escaneo" && tipo !== "vista_de_mapa") return null;
  if (!esTexto(sesion_anonima, 100)) return null;
  let codigo = null;
  if (tipo === "escaneo") {
    if (typeof cuerpo.codigo !== "string" || !CODIGO.test(cuerpo.codigo) || !codigos.has(cuerpo.codigo)) return null;
    codigo = cuerpo.codigo;
  }
  // La hora la manda el teléfono (puede haber estado sin señal); si es absurda se usa la del servidor.
  const enviada = Date.parse(cuerpo.ocurrido_en);
  const ahora = Date.now();
  const valida = Number.isFinite(enviada) && enviada <= ahora + 5 * 60_000 && enviada >= ahora - 30 * 86_400_000;
  return { tipo, codigo, sesion_anonima, ocurrido_en: new Date(valida ? enviada : ahora).toISOString() };
}

function validarEncuesta(cuerpo) {
  if (!cuerpo || typeof cuerpo !== "object") return null;
  const { puntaje, perfil, aprendizaje, comentario, sesion_anonima } = cuerpo;
  if (!Number.isInteger(puntaje) || puntaje < 1 || puntaje > 5) return null;
  if (aprendizaje !== null && aprendizaje !== undefined && !["mucho", "algo", "nada"].includes(aprendizaje)) return null;
  if (perfil !== null && perfil !== undefined && perfil !== "estudiante" && perfil !== "visitante") return null;
  if (comentario !== null && comentario !== undefined && (typeof comentario !== "string" || comentario.length > 1100)) return null;
  if (!esTexto(sesion_anonima, 100)) return null;
  return {
    puntaje,
    perfil: perfil ?? null,
    aprendizaje: aprendizaje ?? null,
    comentario: typeof comentario === "string" && comentario.trim() ? comentario.trim() : null,
    sesion_anonima,
  };
}

/**
 * CSV para Excel en español: separado por punto y coma, con BOM para las tildes y con los títulos
 * aunque no haya filas. Un texto que empiece como fórmula se guarda como texto (los comentarios son públicos).
 */
function aCsv({ columnas, filas }) {
  const celda = (valor) => {
    let texto = String(valor ?? "");
    if (typeof valor === "string" && /^[=+\-@\t\r]/.test(texto)) texto = `'${texto}`;
    return `"${texto.replaceAll('"', '""')}"`;
  };
  const lineas = [columnas.map(celda).join(";"), ...filas.map((fila) => columnas.map((c) => celda(fila[c])).join(";"))];
  return "\uFEFF" + lineas.join("\r\n");
}

function mismoToken(recibido, esperado) {
  const a = createHash("sha256").update(recibido).digest();
  const b = createHash("sha256").update(esperado).digest();
  return timingSafeEqual(a, b);
}

const esperaFalsa = (ms) => new Promise((listo) => setTimeout(listo, ms));

export function crearServidor({ db, dist, adminToken = "", confiarProxy = false, fotosDir = "" }) {
  const raiz = resolve(dist);
  const comprimidos = new Map();
  const visitas = new Map();

  function demasiadas(req, grupo = "", limite = LIMITE_POR_MINUTO) {
    const reenviada = confiarProxy ? String(req.headers["x-forwarded-for"] ?? "").split(",")[0].trim() : "";
    const ip = `${grupo}${reenviada || req.socket.remoteAddress || "?"}`;
    const minuto = Math.floor(Date.now() / 60_000);
    const actual = visitas.get(ip);
    if (!actual || actual.minuto !== minuto) {
      visitas.set(ip, { minuto, total: 1 });
      if (visitas.size > 5000) visitas.clear();
      return false;
    }
    actual.total += 1;
    return actual.total > limite;
  }

  const tokenDe = (req) => String(req.headers.authorization ?? "").replace(/^Bearer\s+/i, "");

  /** Sesión del equipo, o null. La clave maestra del servidor (ADMIN_TOKEN) cuenta como administrador. */
  function autenticar(req) {
    const recibido = tokenDe(req);
    if (!recibido) return null;
    if (adminToken && mismoToken(recibido, adminToken)) {
      return { usuario: "admin", nombre: "Administración", rol: "administrador" };
    }
    return usuarioDeToken(db, recibido);
  }

  function enviarFotoSubida(req, res, nombre) {
    const archivo = join(fotosDir, nombre);
    if (!ARCHIVO_SUBIDO.test(nombre) || !existsSync(archivo)) {
      return responderJson(res, 404, { error: "No existe" });
    }
    const cuerpo = readFileSync(archivo);
    res.writeHead(
      200,
      cabeceras({ "Content-Type": "image/jpeg", "Content-Length": cuerpo.length, "Cache-Control": "public, max-age=31536000, immutable" }),
    );
    res.end(req.method === "HEAD" ? undefined : cuerpo);
  }

  async function subirFoto(req, res) {
    const consulta = new URL(req.url ?? "", "http://local").searchParams;
    const codigo = consulta.get("codigo") ?? "";
    const id = consulta.get("id") ?? "";
    const variante = consulta.get("variante");
    if (!CODIGO.test(codigo) || !leerParada(db, codigo)) return responderJson(res, 404, { error: "No existe esa parada" });
    if (!/^[a-f0-9]{10}$/.test(id) || (variante !== "grande" && variante !== "pequena")) {
      return responderJson(res, 422, { error: "Datos de la foto no válidos" });
    }
    const cuerpo = await leerBinario(req, MAX_FOTO);
    // Solo JPEG (el navegador la reduce y la vuelve a codificar antes de subirla).
    if (cuerpo.length < 1024 || cuerpo[0] !== 0xff || cuerpo[1] !== 0xd8 || cuerpo[2] !== 0xff) {
      return responderJson(res, 422, { error: "La foto debe ser un JPEG" });
    }
    mkdirSync(fotosDir, { recursive: true });
    const base = `${codigo.toLowerCase()}-${id}`;
    writeFileSync(join(fotosDir, `${base}${variante === "pequena" ? "-p" : ""}.jpg`), cuerpo);
    return responderJson(res, 201, { src: `/subidas/${base}.jpg`, srcPequena: `/subidas/${base}-p.jpg` });
  }

  /** La verificación botánica la fija un administrador: el editor conserva lo que ya había, ni la pone ni la quita. */
  function conservarVerificacion(datos, previo = {}) {
    const individuo = { ...(datos.individuo ?? {}) };
    delete individuo.verificada;
    delete individuo.verificadoPor;
    if (previo.verificada) individuo.verificada = true;
    if (previo.verificadoPor) individuo.verificadoPor = previo.verificadoPor;
    if (Object.keys(individuo).length > 0) datos.individuo = individuo;
    else delete datos.individuo;
  }

  async function admin(req, res, ruta, sesion) {
    const administrador = sesion.rol === "administrador";
    const soloAdministrador = () => {
      if (!administrador) throw new ErrorDeFicha("Esta acción es solo para administradores.", 403);
    };
    const consulta = new URL(req.url ?? "", "http://local").searchParams;

    if (req.method === "GET" && ruta === "/api/admin/resumen") return responderJson(res, 200, resumen(db));

    if (req.method === "GET" && ruta === "/api/admin/exportar") {
      soloAdministrador();
      const datos = exportar(db, consulta.get("tabla") ?? "");
      if (!datos) return responderJson(res, 400, { error: "Tabla no válida" });
      if (consulta.get("formato") === "csv") {
        res.writeHead(200, cabeceras({ "Content-Type": "text/csv; charset=utf-8", "Cache-Control": "no-store" }));
        return res.end(aCsv(datos));
      }
      return responderJson(res, 200, datos.filas);
    }

    if (ruta === "/api/admin/paradas") {
      if (req.method === "GET") return responderJson(res, 200, { paradas: listarParadas(db) });
      if (req.method === "POST") {
        const datos = validarParada(await leerCuerpo(req, MAX_CUERPO_ADMIN));
        if (!administrador) conservarVerificacion(datos);
        return responderJson(res, 201, crearParada(db, datos, sesion.usuario));
      }
    }

    const parada = /^\/api\/admin\/paradas\/(PC-\d{3,4})(?:\/(estado|mover))?$/.exec(ruta);
    if (parada) {
      const [, codigo, accion] = parada;
      const actual = leerParada(db, codigo);
      if (!actual) return responderJson(res, 404, { error: "No existe esa parada" });

      if (!accion && req.method === "PUT") {
        // Una ficha publicada la toca solo un administrador; el editor trabaja sobre borradores.
        if (actual.estado === "publicada") soloAdministrador();
        const datos = validarParada(await leerCuerpo(req, MAX_CUERPO_ADMIN));
        if (!administrador) conservarVerificacion(datos, actual.individuo);
        return responderJson(res, 200, guardarParada(db, codigo, datos, sesion.usuario));
      }
      if (!accion && req.method === "DELETE") {
        soloAdministrador();
        borrarParada(db, codigo);
        return responderJson(res, 200, { ok: true });
      }
      if (accion === "estado" && req.method === "POST") {
        const { estado } = await leerCuerpo(req);
        return responderJson(res, 200, cambiarEstado(db, codigo, estado, sesion.rol, sesion.usuario));
      }
      if (accion === "mover" && req.method === "POST") {
        const { direccion } = await leerCuerpo(req);
        if (direccion !== -1 && direccion !== 1) return responderJson(res, 422, { error: "Dirección no válida" });
        return responderJson(res, 200, { orden: moverParada(db, codigo, direccion) });
      }
    }

    if (req.method === "POST" && ruta === "/api/admin/fotos") return await subirFoto(req, res);

    if (ruta === "/api/admin/usuarios") {
      soloAdministrador();
      if (req.method === "GET") return responderJson(res, 200, { usuarios: listarUsuarios(db) });
      if (req.method === "POST") return responderJson(res, 201, crearUsuario(db, await leerCuerpo(req)));
    }
    const usuario = /^\/api\/admin\/usuarios\/([a-z0-9._-]{3,40})$/.exec(ruta);
    if (usuario && req.method === "PUT") {
      soloAdministrador();
      const { clave, rol, activo, nombre } = await leerCuerpo(req);
      return responderJson(res, 200, actualizarUsuario(db, usuario[1], { clave, rol, activo, nombre }));
    }

    return responderJson(res, 404, { error: "No existe" });
  }

  async function api(req, res, ruta) {
    if (req.method === "GET" && ruta === "/api/salud") {
      db.prepare("SELECT 1").get();
      return responderJson(res, 200, { ok: true });
    }

    if (req.method === "GET" && ruta === "/api/circuito") {
      const paradas = circuitoPublicado(db);
      const cuerpo = JSON.stringify({ circuitoId: "piloto", paradas });
      const etag = `"${createHash("sha1").update(cuerpo).digest("hex").slice(0, 16)}"`;
      const base = cabeceras({ ETag: etag, "Cache-Control": "no-cache" });
      if (req.headers["if-none-match"] === etag) {
        res.writeHead(304, base);
        return res.end();
      }
      res.writeHead(200, { ...base, "Content-Type": "application/json; charset=utf-8" });
      return res.end(cuerpo);
    }

    // Inicio y cierre de sesión del equipo.
    if (ruta === "/api/sesion") {
      if (req.method === "POST") {
        if (demasiadas(req, "entrada:", LIMITE_ENTRADAS_POR_MINUTO)) {
          return responderJson(res, 429, { error: "Demasiados intentos. Espera un minuto." }, { "Retry-After": "60" });
        }
        const { usuario, clave } = await leerCuerpo(req);
        const sesion = iniciarSesion(db, usuario, clave);
        if (!sesion) {
          await esperaFalsa(400);
          return responderJson(res, 401, { error: "Usuario o clave incorrectos." });
        }
        return responderJson(res, 200, sesion);
      }
      const actual = autenticar(req);
      if (!actual) return responderJson(res, 401, { error: "No autorizado" });
      if (req.method === "GET") return responderJson(res, 200, actual);
      if (req.method === "DELETE") {
        cerrarSesion(db, tokenDe(req));
        return responderJson(res, 200, { ok: true });
      }
    }

    if (ruta.startsWith("/api/admin/")) {
      const sesion = autenticar(req);
      if (!sesion) return responderJson(res, 401, { error: "No autorizado" });
      return await admin(req, res, ruta, sesion);
    }

    if (req.method === "POST" && (ruta === "/api/encuestas" || ruta === "/api/eventos")) {
      if (demasiadas(req)) return responderJson(res, 429, { error: "Demasiadas solicitudes" }, { "Retry-After": "60" });
      const cuerpo = await leerCuerpo(req);
      if (ruta === "/api/eventos") {
        const codigos = new Set(circuitoPublicado(db).map((parada) => parada.codigo));
        const evento = validarEvento(cuerpo, codigos);
        if (!evento) return responderJson(res, 422, { error: "Evento no válido" });
        guardarEvento(db, evento);
        return responderJson(res, 201, { ok: true });
      }
      const encuesta = validarEncuesta(cuerpo);
      if (!encuesta) return responderJson(res, 422, { error: "Encuesta no válida" });
      const resultado = guardarEncuesta(db, encuesta);
      return responderJson(res, resultado === "creada" ? 201 : 200, { ok: true, repetida: resultado === "repetida" });
    }

    return responderJson(res, ruta.startsWith("/api/") ? 404 : 405, { error: "No existe" });
  }

  function estatico(req, res, ruta) {
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405, cabeceras({ Allow: "GET, HEAD" }));
      return res.end();
    }
    let relativa;
    try {
      relativa = normalize(decodeURIComponent(ruta));
    } catch {
      res.writeHead(400, cabeceras());
      return res.end();
    }
    let archivo = join(raiz, relativa);
    let servida = ruta;
    const dentro = archivo === raiz || archivo.startsWith(raiz + sep);
    let existe = dentro && existsSync(archivo) && statSync(archivo).isFile();
    if (!existe) {
      if (extname(ruta) !== "") {
        res.writeHead(404, cabeceras({ "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" }));
        return res.end("No existe");
      }
      // Ruta de la app (/mapa, /i/PC-001...): la resuelve React en el navegador.
      archivo = join(raiz, "index.html");
      servida = "/index.html";
      existe = existsSync(archivo);
    }
    if (!existe) {
      res.writeHead(503, cabeceras({ "Content-Type": "text/plain; charset=utf-8" }));
      return res.end("Falta compilar la web (npm run build).");
    }

    const extension = extname(archivo).toLowerCase();
    const info = statSync(archivo);
    let cache = "public, max-age=86400";
    if (servida.startsWith("/assets/")) cache = "public, max-age=31536000, immutable";
    else if (SIN_CACHE.has(servida) || extension === ".html") cache = "no-cache";
    const base = {
      "Content-Type": TIPOS[extension] ?? "application/octet-stream",
      "Cache-Control": cache,
      "Last-Modified": info.mtime.toUTCString(),
    };

    const aceptaGzip = /\bgzip\b/.test(String(req.headers["accept-encoding"] ?? ""));
    let cuerpo;
    if (aceptaGzip && COMPRIMIBLES.has(extension) && info.size > 1024) {
      const clave = `${archivo}:${info.mtimeMs}`;
      if (!comprimidos.has(clave)) comprimidos.set(clave, gzipSync(readFileSync(archivo)));
      cuerpo = comprimidos.get(clave);
      base["Content-Encoding"] = "gzip";
      base.Vary = "Accept-Encoding";
    } else {
      cuerpo = readFileSync(archivo);
    }
    res.writeHead(200, cabeceras({ ...base, "Content-Length": cuerpo.length }));
    res.end(req.method === "HEAD" ? undefined : cuerpo);
  }

  return createServer(async (req, res) => {
    try {
      const ruta = new URL(req.url ?? "/", "http://local").pathname;
      if (ruta.startsWith("/api/")) return await api(req, res, ruta);
      if (ruta.startsWith("/subidas/") && (req.method === "GET" || req.method === "HEAD")) {
        return enviarFotoSubida(req, res, ruta.slice("/subidas/".length));
      }
      return estatico(req, res, ruta);
    } catch (error) {
      const estado = error?.estado ?? 500;
      if (estado === 500 && error?.code === "ERR_SQLITE_ERROR") console.error("SQLite:", error.message);
      if (estado === 500) console.error(error);
      if (!res.headersSent) responderJson(res, estado, { error: estado === 500 ? "Error del servidor" : error.message });
      else res.end();
    }
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const puerto = Number(process.env.PORT ?? 8787);
  const host = process.env.HOST ?? "127.0.0.1";
  const ruta = process.env.DB_PATH ?? join(AQUI, "datos", "palmcon.sqlite");
  const db = abrirBase(ruta);
  // Con la base sin usuarios, "admin" entra con la clave maestra del servidor (ADMIN_TOKEN).
  if (asegurarAdministradorInicial(db, process.env.ADMIN_TOKEN ?? "")) console.log('Usuario "admin" creado con la clave del servidor.');
  const servidor = crearServidor({
    db,
    dist: process.env.DIST ?? join(AQUI, "..", "dist"),
    adminToken: process.env.ADMIN_TOKEN ?? "",
    confiarProxy: process.env.TRUST_PROXY === "1",
    // Las fotos que sube el equipo viven junto a la base: sobreviven a cada despliegue.
    fotosDir: process.env.FOTOS_DIR ?? join(dirname(ruta), "fotos"),
  });
  servidor.listen(puerto, host, () => console.log(`PALMCON en http://${host}:${puerto} (base: ${ruta})`));
  const cerrar = () => servidor.close(() => (db.close(), process.exit(0)));
  process.on("SIGTERM", cerrar);
  process.on("SIGINT", cerrar);
}
