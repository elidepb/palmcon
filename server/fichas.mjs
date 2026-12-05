// Edición de fichas y paradas desde la web (RF-11, RF-12, RF-13, RF-15).
// Todo lo que llega del navegador pasa por validarParada: solo se guardan los campos conocidos,
// con largo limitado y los vacíos se omiten (RF-03: lo que no tiene dato no se muestra).

export class ErrorDeFicha extends Error {
  constructor(mensaje, estado = 422) {
    super(mensaje);
    this.estado = estado;
  }
}

export const ESTADOS = ["borrador", "revision", "publicada"];
const FOTO_LOCAL = /^\/(fotos|subidas)\/[\w.-]{1,80}\.jpg$/;
const FECHA = /^\d{4}-\d{2}-\d{2}$/;

function texto(valor, maximo, campo, { obligatorio = false } = {}) {
  if (valor === undefined || valor === null) valor = "";
  if (typeof valor !== "string") throw new ErrorDeFicha(`${campo}: debe ser texto.`);
  const limpio = valor.trim();
  if (obligatorio && !limpio) throw new ErrorDeFicha(`${campo}: es obligatorio.`);
  if (limpio.length > maximo) throw new ErrorDeFicha(`${campo}: máximo ${maximo} caracteres.`);
  return limpio;
}

function lista(valor, maximoItems, maximoTexto, campo) {
  if (valor === undefined || valor === null) return [];
  if (!Array.isArray(valor) || valor.length > maximoItems) throw new ErrorDeFicha(`${campo}: lista no válida.`);
  const vistos = new Set();
  for (const item of valor) {
    const limpio = texto(item, maximoTexto, campo);
    if (limpio) vistos.add(limpio);
  }
  return [...vistos];
}

function numero(valor, minimo, maximo, campo) {
  if (valor === undefined || valor === null || valor === "") return undefined;
  if (typeof valor !== "number" || !Number.isFinite(valor) || valor < minimo || valor > maximo) {
    throw new ErrorDeFicha(`${campo}: número fuera de rango.`);
  }
  return valor;
}

function fecha(valor, campo) {
  const limpio = texto(valor, 10, campo);
  if (!limpio) return "";
  if (!FECHA.test(limpio) || Number.isNaN(Date.parse(`${limpio}T12:00:00Z`))) {
    throw new ErrorDeFicha(`${campo}: usa el formato AAAA-MM-DD.`);
  }
  return limpio;
}

function soloLleno(objeto) {
  return Object.fromEntries(Object.entries(objeto).filter(([, valor]) => valor !== "" && valor !== undefined));
}

function validarFoto(foto) {
  if (foto === undefined || foto === null) return undefined;
  if (typeof foto !== "object") throw new ErrorDeFicha("Foto: formato no válido.");
  const direccion = (valor, campo) => {
    const limpio = texto(valor, 300, campo, { obligatorio: true });
    if (!FOTO_LOCAL.test(limpio) && !/^https:\/\/[^\s]+$/.test(limpio)) throw new ErrorDeFicha(`${campo}: dirección no válida.`);
    return limpio;
  };
  const src = direccion(foto.src, "Foto");
  const origen = texto(foto.origen, 500, "Origen de la foto");
  if (origen && !/^https:\/\/[^\s]+$/.test(origen)) throw new ErrorDeFicha("Origen de la foto: debe ser un enlace https.");
  return soloLleno({
    src,
    srcPequena: foto.srcPequena ? direccion(foto.srcPequena, "Foto pequeña") : src,
    alt: texto(foto.alt, 200, "Descripción de la foto"),
    autor: texto(foto.autor, 200, "Autor de la foto", { obligatorio: true }),
    licencia: texto(foto.licencia, 120, "Licencia de la foto", { obligatorio: true }),
    origen,
  });
}

function validarUsos(usos) {
  if (usos === undefined || usos === null) return [];
  if (!Array.isArray(usos) || usos.length > 20) throw new ErrorDeFicha("Usos: lista no válida.");
  return usos.map((uso) => {
    if (!uso || typeof uso !== "object") throw new ErrorDeFicha("Usos: formato no válido.");
    return {
      categoria: texto(uso.categoria, 40, "Categoría del uso", { obligatorio: true }),
      descripcion: texto(uso.descripcion, 500, "Descripción del uso", { obligatorio: true }),
      parte: texto(uso.parte, 80, "Parte usada"),
      fuente: texto(uso.fuente, 300, "Fuente del uso"),
    };
  });
}

function validarIndividuo(individuo) {
  if (individuo === undefined || individuo === null) return undefined;
  if (typeof individuo !== "object") throw new ErrorDeFicha("Ejemplar: formato no válido.");
  const verificada = individuo.verificada === true;
  const resultado = soloLleno({
    alturaM: numero(individuo.alturaM, 0, 80, "Altura"),
    estado: texto(individuo.estado, 80, "Estado del ejemplar"),
    fechaRegistro: fecha(individuo.fechaRegistro, "Fecha de registro"),
    observaciones: texto(individuo.observaciones, 600, "Observaciones"),
    identificadoPor: texto(individuo.identificadoPor, 120, "Identificado por"),
    fechaIdentificacion: fecha(individuo.fechaIdentificacion, "Fecha de identificación"),
    fuenteTaxonomica: texto(individuo.fuenteTaxonomica, 200, "Fuente taxonómica"),
    verificadoPor: verificada ? texto(individuo.verificadoPor, 120, "Verificado por") : "",
  });
  if (verificada) resultado.verificada = true;
  return Object.keys(resultado).length > 0 ? resultado : undefined;
}

/** Devuelve la ficha limpia (sin código ni orden, que los pone el servidor). */
export function validarParada(c) {
  if (!c || typeof c !== "object") throw new ErrorDeFicha("Ficha no válida.");
  const parada = {
    nombreComun: texto(c.nombreComun, 80, "Nombre común", { obligatorio: true }),
    otrosNombres: lista(c.otrosNombres, 10, 80, "Otros nombres"),
    nombreCientifico: texto(c.nombreCientifico, 120, "Nombre científico", { obligatorio: true }),
    indicacion: texto(c.indicacion, 400, "Cómo llegar"),
  };

  const lat = numero(c.lat, -90, 90, "Latitud");
  const lon = numero(c.lon, -180, 180, "Longitud");
  if ((lat === undefined) !== (lon === undefined)) throw new ErrorDeFicha("Posición: faltan la latitud o la longitud.");
  if (lat !== undefined) {
    parada.lat = Number(lat.toFixed(7));
    parada.lon = Number(lon.toFixed(7));
    const precision = numero(c.precisionM, 0, 10000, "Precisión");
    if (precision !== undefined) parada.precisionM = precision;
    if (c.coordenadaPlaceholder === true) parada.coordenadaPlaceholder = true;
  }

  const f = c.ficha && typeof c.ficha === "object" ? c.ficha : {};
  const ficha = {
    autoridad: texto(f.autoridad, 120, "Autoridad"),
    familia: texto(f.familia, 80, "Familia"),
    resumen: texto(f.resumen, 1500, "Descripción"),
    paises: lista(f.paises, 80, 60, "Países"),
    usos: validarUsos(f.usos),
    ...soloLleno({
      distribucionFuente: texto(f.distribucionFuente, 300, "Fuente de la distribución"),
      morfologia: texto(f.morfologia, 1500, "Morfología"),
      habitat: texto(f.habitat, 1500, "Hábitat"),
      conservacion: texto(f.conservacion, 600, "Conservación"),
      cultivo: texto(f.cultivo, 1500, "Cultivo"),
      curiosidades: texto(f.curiosidades, 1500, "Curiosidades"),
    }),
  };
  const foto = validarFoto(f.foto);
  if (foto) ficha.foto = foto;
  parada.ficha = ficha;

  const individuo = validarIndividuo(c.individuo);
  if (individuo) parada.individuo = individuo;
  if (c.ejemplo === true) parada.ejemplo = true;
  return parada;
}

/** Lo mínimo para mostrarse al público: nombre, descripción, algún uso y alguna región. */
export function faltaParaPublicar(parada) {
  const faltas = [];
  if (!parada.ficha?.resumen) faltas.push("la descripción");
  if (!parada.ficha?.usos?.length) faltas.push("al menos un uso");
  if (!parada.ficha?.paises?.length) faltas.push("la distribución");
  return faltas;
}

const COLUMNAS = "codigo, orden, estado, editada_por, editada_en, datos";

function aFila(fila) {
  const datos = JSON.parse(fila.datos);
  return { ...datos, codigo: fila.codigo, orden: fila.orden, estado: fila.estado, editadaPor: fila.editada_por, editadaEn: fila.editada_en };
}

export function listarParadas(db) {
  return db.prepare(`SELECT ${COLUMNAS} FROM paradas ORDER BY orden`).all().map(aFila);
}

export function leerParada(db, codigo) {
  const fila = db.prepare(`SELECT ${COLUMNAS} FROM paradas WHERE codigo = ?`).get(codigo);
  return fila ? aFila(fila) : null;
}

function siguienteCodigo(db) {
  const codigos = db.prepare("SELECT codigo FROM paradas UNION SELECT codigo FROM codigos_borrados").all();
  const mayor = codigos.reduce((max, { codigo }) => Math.max(max, Number(codigo.replace("PC-", "")) || 0), 0);
  return `PC-${String(mayor + 1).padStart(3, "0")}`;
}

export function crearParada(db, datos, usuario) {
  const { mayor } = db.prepare("SELECT COALESCE(MAX(orden), 0) AS mayor FROM paradas").get();
  const codigo = siguienteCodigo(db);
  db.prepare("INSERT INTO paradas (codigo, orden, publicada, estado, datos, editada_por) VALUES (?, ?, 0, 'borrador', ?, ?)").run(
    codigo,
    mayor + 1,
    JSON.stringify(datos),
    usuario,
  );
  return leerParada(db, codigo);
}

export function guardarParada(db, codigo, datos, usuario) {
  const resultado = db
    .prepare(
      "UPDATE paradas SET datos = ?, editada_por = ?, editada_en = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE codigo = ?",
    )
    .run(JSON.stringify(datos), usuario, codigo);
  if (resultado.changes === 0) throw new ErrorDeFicha("No existe esa parada.", 404);
  return leerParada(db, codigo);
}

/** Reglas del flujo: el editor manda a revisión; solo el administrador publica y despublica. */
export function cambiarEstado(db, codigo, hacia, rol, usuario) {
  if (!ESTADOS.includes(hacia)) throw new ErrorDeFicha("Estado no válido.");
  const actual = leerParada(db, codigo);
  if (!actual) throw new ErrorDeFicha("No existe esa parada.", 404);
  if (actual.estado === hacia) return actual;
  const puedeEditor = actual.estado !== "publicada" && hacia !== "publicada";
  if (rol !== "administrador" && !puedeEditor) {
    throw new ErrorDeFicha("Solo un administrador puede publicar o retirar una ficha.", 403);
  }
  if (hacia === "publicada") {
    const faltas = faltaParaPublicar(actual);
    if (faltas.length > 0) throw new ErrorDeFicha(`Antes de publicar completa: ${faltas.join(", ")}.`);
  }
  db.prepare(
    "UPDATE paradas SET estado = ?, publicada = ?, editada_por = ?, editada_en = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE codigo = ?",
  ).run(hacia, hacia === "publicada" ? 1 : 0, usuario, codigo);
  return leerParada(db, codigo);
}

/** Intercambia el orden con la parada vecina. */
export function moverParada(db, codigo, direccion) {
  const filas = db.prepare("SELECT codigo, orden FROM paradas ORDER BY orden").all();
  const indice = filas.findIndex((fila) => fila.codigo === codigo);
  if (indice < 0) throw new ErrorDeFicha("No existe esa parada.", 404);
  const vecino = filas[indice + direccion];
  if (!vecino) return filas.map((fila) => fila.codigo);
  const propio = filas[indice];
  db.exec("BEGIN");
  try {
    // El orden es único: se libera con signo negativo antes de intercambiar.
    db.prepare("UPDATE paradas SET orden = -orden WHERE codigo IN (?, ?)").run(propio.codigo, vecino.codigo);
    db.prepare("UPDATE paradas SET orden = ? WHERE codigo = ?").run(vecino.orden, propio.codigo);
    db.prepare("UPDATE paradas SET orden = ? WHERE codigo = ?").run(propio.orden, vecino.codigo);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
  return db.prepare("SELECT codigo FROM paradas ORDER BY orden").all().map((fila) => fila.codigo);
}

export function borrarParada(db, codigo) {
  const actual = leerParada(db, codigo);
  if (!actual) throw new ErrorDeFicha("No existe esa parada.", 404);
  if (actual.estado === "publicada") throw new ErrorDeFicha("Primero devuelve la ficha a borrador; una ficha publicada no se borra.", 409);
  db.exec("BEGIN");
  try {
    db.prepare("INSERT OR IGNORE INTO codigos_borrados (codigo) VALUES (?)").run(codigo);
    db.prepare("DELETE FROM paradas WHERE codigo = ?").run(codigo);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
