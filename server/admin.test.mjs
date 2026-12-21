// Prueba del acceso del equipo y la edición de fichas. Uso: npm test
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { asegurarAdministradorInicial } from "./cuentas.mjs";
import { abrirBase } from "./db.mjs";
import { borrarParada, cambiarEstado, crearParada, guardarParada, leerParada, listarParadas, moverParada } from "./fichas.mjs";
import { crearServidor } from "./index.mjs";

const CLAVE_MAESTRA = "clave-maestra-de-prueba";
let carpeta;
let servidor;
let baseDeDatos;
let base;

before(async () => {
  carpeta = mkdtempSync(join(tmpdir(), "palmcon-"));
  const db = abrirBase(join(carpeta, "p.sqlite"));
  baseDeDatos = db;
  asegurarAdministradorInicial(db, CLAVE_MAESTRA);
  servidor = crearServidor({ db, dist: carpeta, adminToken: CLAVE_MAESTRA, fotosDir: join(carpeta, "fotos") });
  await new Promise((listo) => servidor.listen(0, "127.0.0.1", listo));
  base = `http://127.0.0.1:${servidor.address().port}`;
});

after(() => {
  servidor.close();
  baseDeDatos.close();
  rmSync(carpeta, { recursive: true, force: true });
});

async function api(ruta, { metodo = "GET", token, cuerpo, tipo } = {}) {
  const respuesta = await fetch(`${base}${ruta}`, {
    method: metodo,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(cuerpo !== undefined ? { "Content-Type": tipo ?? "application/json" } : {}),
    },
    body: cuerpo === undefined ? undefined : Buffer.isBuffer(cuerpo) ? cuerpo : JSON.stringify(cuerpo),
  });
  const texto = await respuesta.text();
  let datos = null;
  try {
    datos = JSON.parse(texto);
  } catch {
    // Respuesta que no es JSON (foto, por ejemplo).
  }
  return { estado: respuesta.status, datos };
}

const ficha = (extra = {}) => ({
  nombreComun: "Pona de prueba",
  nombreCientifico: "Iriartea deltoidea",
  indicacion: "Junto a la entrada",
  ficha: { familia: "Arecaceae", resumen: "Palmera de zancos.", paises: ["Perú"], usos: [{ categoria: "construccion", descripcion: "Pisos y paredes" }] },
  ...extra,
});

test("sin sesión no se entra a administración", async () => {
  assert.equal((await api("/api/admin/paradas")).estado, 401);
  assert.equal((await api("/api/admin/paradas", { token: "cualquiera" })).estado, 401);
});

test("la clave del servidor entra como usuario admin y las malas claves no", async () => {
  const mala = await api("/api/sesion", { metodo: "POST", cuerpo: { usuario: "admin", clave: "otra-clave-larga" } });
  assert.equal(mala.estado, 401);
  const buena = await api("/api/sesion", { metodo: "POST", cuerpo: { usuario: "admin", clave: CLAVE_MAESTRA } });
  assert.equal(buena.estado, 200);
  assert.equal(buena.datos.rol, "administrador");
  const yo = await api("/api/sesion", { token: buena.datos.token });
  assert.equal(yo.datos.usuario, "admin");
  assert.equal((await api("/api/sesion", { metodo: "DELETE", token: buena.datos.token })).estado, 200);
  assert.equal((await api("/api/sesion", { token: buena.datos.token })).estado, 401);
});

test("flujo de una ficha: borrador, revisión, publicación y roles", async () => {
  const admin = (await api("/api/sesion", { metodo: "POST", cuerpo: { usuario: "admin", clave: CLAVE_MAESTRA } })).datos.token;

  const nuevo = await api("/api/admin/usuarios", {
    metodo: "POST",
    token: admin,
    cuerpo: { usuario: "Editora", nombre: "Ana Editora", clave: "clave-de-ana-1", rol: "editor" },
  });
  assert.equal(nuevo.estado, 201);
  assert.equal(nuevo.datos.usuario, "editora");
  const editor = (await api("/api/sesion", { metodo: "POST", cuerpo: { usuario: "editora", clave: "clave-de-ana-1" } })).datos.token;

  // El editor no administra usuarios ni exporta.
  assert.equal((await api("/api/admin/usuarios", { token: editor })).estado, 403);
  assert.equal((await api("/api/admin/exportar?tabla=encuestas", { token: editor })).estado, 403);

  // Crea un borrador: no se ve en el circuito público.
  const publicasAntes = (await api("/api/circuito")).datos.paradas.length;
  const creada = await api("/api/admin/paradas", { metodo: "POST", token: editor, cuerpo: ficha() });
  assert.equal(creada.estado, 201);
  assert.equal(creada.datos.estado, "borrador");
  assert.equal(creada.datos.editadaPor, "editora");
  const codigo = creada.datos.codigo;
  assert.equal((await api("/api/circuito")).datos.paradas.length, publicasAntes);

  // Tampoco al crear puede un editor dar por verificada la identificación.
  const verificadaAlCrear = await api("/api/admin/paradas", {
    metodo: "POST",
    token: editor,
    cuerpo: ficha({ individuo: { estado: "Adulta", verificada: true, verificadoPor: "Ana" } }),
  });
  assert.equal(verificadaAlCrear.datos.individuo.estado, "Adulta");
  assert.equal(verificadaAlCrear.datos.individuo.verificada, undefined);
  assert.equal(verificadaAlCrear.datos.individuo.verificadoPor, undefined);
  await api(`/api/admin/paradas/${verificadaAlCrear.datos.codigo}`, { metodo: "DELETE", token: admin });

  // Datos inválidos se rechazan; los vacíos se omiten.
  assert.equal((await api("/api/admin/paradas", { metodo: "POST", token: editor, cuerpo: ficha({ lat: 200, lon: 0 }) })).estado, 422);
  assert.equal((await api("/api/admin/paradas", { metodo: "POST", token: editor, cuerpo: ficha({ nombreComun: " " }) })).estado, 422);

  // Edición con posición, ejemplar y verificación: el editor no puede verificar.
  const editada = await api(`/api/admin/paradas/${codigo}`, {
    metodo: "PUT",
    token: editor,
    cuerpo: ficha({
      lat: -3.8334,
      lon: -73.3743,
      precisionM: 6,
      individuo: { alturaM: 9.5, estado: "Adulta", fechaRegistro: "2026-12-05", identificadoPor: "Ana", fuenteTaxonomica: "POWO", verificada: true, verificadoPor: "Ana" },
    }),
  });
  assert.equal(editada.estado, 200);
  assert.equal(editada.datos.lat, -3.8334);
  assert.equal(editada.datos.individuo.verificada, undefined);
  assert.equal(editada.datos.individuo.fuenteTaxonomica, "POWO");

  // El editor manda a revisión pero no publica.
  assert.equal((await api(`/api/admin/paradas/${codigo}/estado`, { metodo: "POST", token: editor, cuerpo: { estado: "revision" } })).datos.estado, "revision");
  assert.equal((await api(`/api/admin/paradas/${codigo}/estado`, { metodo: "POST", token: editor, cuerpo: { estado: "publicada" } })).estado, 403);

  // El administrador publica y la ficha aparece en el circuito público.
  const publicada = await api(`/api/admin/paradas/${codigo}/estado`, { metodo: "POST", token: admin, cuerpo: { estado: "publicada" } });
  assert.equal(publicada.datos.estado, "publicada");
  const publico = (await api("/api/circuito")).datos.paradas;
  assert.equal(publico.length, publicasAntes + 1);
  assert.equal(publico.at(-1).codigo, codigo);

  // Publicada: el editor ya no la toca, el administrador sí; y no se borra sin despublicar.
  assert.equal((await api(`/api/admin/paradas/${codigo}`, { metodo: "PUT", token: editor, cuerpo: ficha() })).estado, 403);
  assert.equal((await api(`/api/admin/paradas/${codigo}`, { metodo: "PUT", token: admin, cuerpo: ficha({ nombreComun: "Pona corregida" }) })).estado, 200);
  assert.equal((await api(`/api/admin/paradas/${codigo}`, { metodo: "DELETE", token: admin })).estado, 409);

  // Reordenar: sube una posición y el circuito público lo refleja.
  const antes = (await api("/api/circuito")).datos.paradas.map((p) => p.codigo);
  await api(`/api/admin/paradas/${codigo}/mover`, { metodo: "POST", token: admin, cuerpo: { direccion: -1 } });
  const despues = (await api("/api/circuito")).datos.paradas.map((p) => p.codigo);
  assert.equal(despues.indexOf(codigo), antes.indexOf(codigo) - 1);

  // Despublicar y borrar.
  await api(`/api/admin/paradas/${codigo}/estado`, { metodo: "POST", token: admin, cuerpo: { estado: "borrador" } });
  assert.equal((await api(`/api/admin/paradas/${codigo}`, { metodo: "DELETE", token: admin })).estado, 200);
  assert.equal((await api("/api/circuito")).datos.paradas.length, publicasAntes);
});

test("no se publica una ficha incompleta", async () => {
  const admin = (await api("/api/sesion", { metodo: "POST", cuerpo: { usuario: "admin", clave: CLAVE_MAESTRA } })).datos.token;
  const creada = await api("/api/admin/paradas", { metodo: "POST", token: admin, cuerpo: { nombreComun: "Vacía", nombreCientifico: "Nada nada" } });
  const intento = await api(`/api/admin/paradas/${creada.datos.codigo}/estado`, { metodo: "POST", token: admin, cuerpo: { estado: "publicada" } });
  assert.equal(intento.estado, 422);
  assert.match(intento.datos.error, /descripción/);
});

test("fotos: solo JPEG, se sirven con su dirección", async () => {
  const admin = (await api("/api/sesion", { metodo: "POST", cuerpo: { usuario: "admin", clave: CLAVE_MAESTRA } })).datos.token;
  const codigo = (await api("/api/admin/paradas", { metodo: "POST", token: admin, cuerpo: ficha() })).datos.codigo;
  const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(2000, 7)]);
  const subida = await api(`/api/admin/fotos?codigo=${codigo}&id=abcdef0123&variante=grande`, { metodo: "POST", token: admin, cuerpo: jpeg, tipo: "image/jpeg" });
  assert.equal(subida.estado, 201);
  assert.match(subida.datos.src, /^\/subidas\/pc-\d{3}-abcdef0123\.jpg$/);
  const falsa = await api(`/api/admin/fotos?codigo=${codigo}&id=abcdef0123&variante=pequena`, { metodo: "POST", token: admin, cuerpo: Buffer.alloc(2000, 1), tipo: "image/jpeg" });
  assert.equal(falsa.estado, 422);
  const bajada = await fetch(`${base}${subida.datos.src}`);
  assert.equal(bajada.status, 200);
  assert.equal(bajada.headers.get("content-type"), "image/jpeg");
  assert.equal((await bajada.arrayBuffer()).byteLength, jpeg.length);
  assert.equal((await fetch(`${base}/subidas/../server/db.mjs`)).status, 404);
});

test("no se puede quitar al último administrador", async () => {
  const admin = (await api("/api/sesion", { metodo: "POST", cuerpo: { usuario: "admin", clave: CLAVE_MAESTRA } })).datos.token;
  const quitar = await api("/api/admin/usuarios/admin", { metodo: "PUT", token: admin, cuerpo: { activo: false } });
  assert.equal(quitar.estado, 409);
});

test("reponer la semilla respeta el orden y lo editado desde la web", () => {
  const ruta = join(carpeta, "reponer.sqlite");
  const reponer = () =>
    execFileSync(process.execPath, ["--no-warnings", fileURLToPath(new URL("./reponer.mjs", import.meta.url))], {
      env: { ...process.env, DB_PATH: ruta },
      stdio: "pipe",
    });
  reponer();
  const db = abrirBase(ruta);
  moverParada(db, "PC-002", -1);
  const { codigo, orden, estado, editadaPor, editadaEn, ...datos } = leerParada(db, "PC-002");
  guardarParada(db, "PC-002", { ...datos, nombreComun: "Editada en la web" }, "admin");
  const ordenWeb = listarParadas(db).map((p) => p.codigo);
  db.close();

  reponer();
  const despues = abrirBase(ruta);
  assert.deepEqual(listarParadas(despues).map((p) => p.codigo), ordenWeb);
  assert.equal(leerParada(despues, "PC-002").nombreComun, "Editada en la web");
  despues.close();
});

test("un código borrado no se reutiliza ni lo revive la semilla", () => {
  const ruta = join(carpeta, "borrados.sqlite");
  const reponer = () =>
    execFileSync(process.execPath, ["--no-warnings", fileURLToPath(new URL("./reponer.mjs", import.meta.url))], {
      env: { ...process.env, DB_PATH: ruta },
      stdio: "pipe",
    });
  reponer();
  const db = abrirBase(ruta);
  const datos = { nombreComun: "Nueva", nombreCientifico: "Nueva especie", ficha: {} };
  const primera = crearParada(db, datos, "admin").codigo;
  borrarParada(db, primera);
  assert.notEqual(crearParada(db, datos, "admin").codigo, primera);

  // Una parada de la semilla retirada y borrada tampoco vuelve con el siguiente despliegue.
  cambiarEstado(db, "PC-003", "borrador", "administrador", "admin");
  borrarParada(db, "PC-003");
  db.close();
  reponer();
  const despues = abrirBase(ruta);
  assert.equal(leerParada(despues, "PC-003"), null);
  despues.close();
});

test("el CSV de encuestas trae títulos aunque no haya respuestas y se abre bien en Excel", async () => {
  const admin = (await api("/api/sesion", { metodo: "POST", cuerpo: { usuario: "admin", clave: CLAVE_MAESTRA } })).datos.token;
  const bajar = async () => {
    const respuesta = await fetch(`${base}/api/admin/exportar?tabla=encuestas&formato=csv`, { headers: { Authorization: `Bearer ${admin}` } });
    assert.equal(respuesta.status, 200);
    return Buffer.from(await respuesta.arrayBuffer()).toString("utf8");
  };
  const titulos = '\uFEFF"id";"creada_en";"puntaje";"perfil";"aprendizaje";"comentario";"sesion_anonima"';
  assert.equal(await bajar(), titulos);

  await api("/api/encuestas", {
    metodo: "POST",
    cuerpo: { puntaje: 5, perfil: "visitante", aprendizaje: "mucho", comentario: '=1+1; con "comillas"', sesion_anonima: "s-csv" },
  });
  const lineas = (await bajar()).split(String.fromCharCode(13, 10));
  assert.equal(lineas.length, 2);
  assert.equal(lineas[0], titulos);
  // El punto y coma queda dentro de la celda y un comentario público no se ejecuta como fórmula.
  assert.ok(lineas[1].includes(`;"5";"visitante";"mucho";"'=1+1; con ""comillas""";"s-csv"`), lineas[1]);
});
