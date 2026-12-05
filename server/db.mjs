import { mkdirSync, readFileSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";

const semilla = JSON.parse(readFileSync(new URL("./semilla.json", import.meta.url), "utf8"));

/**
 * Base del piloto: un solo archivo SQLite. Para respaldarla basta copiar ese archivo.
 * Las fichas se guardan como JSON (la misma forma que usa la app) y solo se publican
 * las que tienen publicada = 1.
 */
export function abrirBase(ruta) {
  if (ruta !== ":memory:") mkdirSync(dirname(ruta), { recursive: true });
  const db = new DatabaseSync(ruta);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;

    CREATE TABLE IF NOT EXISTS paradas (
      codigo    TEXT PRIMARY KEY,
      orden     INTEGER NOT NULL UNIQUE,
      publicada INTEGER NOT NULL DEFAULT 1 CHECK (publicada IN (0, 1)),
      datos     TEXT NOT NULL,
      editada_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );

    CREATE TABLE IF NOT EXISTS encuestas (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      creada_en       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      puntaje         INTEGER NOT NULL CHECK (puntaje BETWEEN 1 AND 5),
      perfil          TEXT CHECK (perfil IS NULL OR perfil IN ('estudiante', 'visitante')),
      comentario      TEXT CHECK (comentario IS NULL OR length(comentario) <= 1100),
      sesion_anonima  TEXT NOT NULL UNIQUE CHECK (length(sesion_anonima) BETWEEN 1 AND 100)
    );

    CREATE TABLE IF NOT EXISTS eventos_uso (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      tipo            TEXT NOT NULL CHECK (tipo IN ('escaneo', 'vista_de_mapa')),
      codigo          TEXT,
      ocurrido_en     TEXT NOT NULL,
      sesion_anonima  TEXT NOT NULL CHECK (length(sesion_anonima) BETWEEN 1 AND 100),
      CHECK (tipo <> 'escaneo' OR codigo IS NOT NULL)
    );
    CREATE INDEX IF NOT EXISTS eventos_tipo_idx ON eventos_uso (tipo, ocurrido_en);
  `);

  // Bases creadas antes de la pregunta de aprendizaje: se agrega la columna sin tocar lo guardado.
  const columnas = db.prepare("PRAGMA table_info(encuestas)").all().map((c) => c.name);
  if (!columnas.includes("aprendizaje")) {
    db.exec("ALTER TABLE encuestas ADD COLUMN aprendizaje TEXT CHECK (aprendizaje IS NULL OR aprendizaje IN ('mucho', 'algo', 'nada'))");
  }

  // Edición desde la web: estado de la ficha (borrador → revisión → publicada) y quién la tocó.
  // Lo que ya estaba publicado sigue publicado; "publicada" queda sincronizada con "estado".
  const columnasParadas = db.prepare("PRAGMA table_info(paradas)").all().map((c) => c.name);
  if (!columnasParadas.includes("estado")) {
    db.exec(
      "ALTER TABLE paradas ADD COLUMN estado TEXT NOT NULL DEFAULT 'publicada' CHECK (estado IN ('borrador', 'revision', 'publicada'))",
    );
    db.exec("UPDATE paradas SET estado = CASE WHEN publicada = 1 THEN 'publicada' ELSE 'borrador' END");
  }
  if (!columnasParadas.includes("editada_por")) {
    db.exec("ALTER TABLE paradas ADD COLUMN editada_por TEXT");
  }

  // Cuentas del equipo (RF-10). Las claves van con scrypt; de la sesión solo se guarda el hash del token.
  db.exec(`
    CREATE TABLE IF NOT EXISTS usuarios (
      id        INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario   TEXT NOT NULL UNIQUE CHECK (length(usuario) BETWEEN 3 AND 40),
      nombre    TEXT NOT NULL,
      rol       TEXT NOT NULL CHECK (rol IN ('editor', 'administrador')),
      clave     TEXT NOT NULL,
      activo    INTEGER NOT NULL DEFAULT 1 CHECK (activo IN (0, 1)),
      creado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );
    CREATE TABLE IF NOT EXISTS sesiones (
      token      TEXT PRIMARY KEY,
      usuario_id INTEGER NOT NULL,
      expira_en  TEXT NOT NULL
    );
  `);

  // El código va impreso en la placa: el de una parada borrada no se vuelve a usar.
  db.exec(`
    CREATE TABLE IF NOT EXISTS codigos_borrados (
      codigo     TEXT PRIMARY KEY,
      borrado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );
  `);

  // Con la base vacía se carga el borrador del piloto. Si ya hay paradas no se toca nada:
  // lo que el equipo haya editado no se pisa al reiniciar.
  const { total } = db.prepare("SELECT COUNT(*) AS total FROM paradas").get();
  if (total === 0) {
    const insertar = db.prepare("INSERT INTO paradas (codigo, orden, publicada, datos) VALUES (?, ?, 1, ?)");
    db.exec("BEGIN");
    try {
      const borrado = db.prepare("SELECT 1 FROM codigos_borrados WHERE codigo = ?");
      for (const parada of semilla) if (!borrado.get(parada.codigo)) insertar.run(parada.codigo, parada.orden, JSON.stringify(parada));
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }
  return db;
}

export function circuitoPublicado(db) {
  // El orden y el código mandan desde las columnas: así reordenar no obliga a reescribir el JSON.
  return db
    .prepare("SELECT codigo, orden, datos FROM paradas WHERE publicada = 1 ORDER BY orden")
    .all()
    .map((fila) => ({ ...JSON.parse(fila.datos), codigo: fila.codigo, orden: fila.orden }));
}

export function guardarEncuesta(db, { puntaje, perfil, aprendizaje, comentario, sesion_anonima }) {
  try {
    db.prepare(
      "INSERT INTO encuestas (puntaje, perfil, aprendizaje, comentario, sesion_anonima) VALUES (?, ?, ?, ?, ?)",
    ).run(puntaje, perfil, aprendizaje, comentario, sesion_anonima);
    return "creada";
  } catch (error) {
    if (String(error?.message).includes("UNIQUE")) return "repetida";
    throw error;
  }
}

export function guardarEvento(db, { tipo, codigo, ocurrido_en, sesion_anonima }) {
  db.prepare("INSERT INTO eventos_uso (tipo, codigo, ocurrido_en, sesion_anonima) VALUES (?, ?, ?, ?)").run(
    tipo,
    codigo,
    ocurrido_en,
    sesion_anonima,
  );
}

export function resumen(db) {
  const unico = (sql) => db.prepare(sql).get();
  const paradas = unico("SELECT COUNT(*) AS total FROM paradas WHERE publicada = 1").total;
  return {
    // Los cuatro indicadores del piloto: ejemplares documentados, personas que usan el recorrido,
    // recorridos completos y satisfacción / aprendizaje percibido.
    ejemplares: paradas,
    personas: unico("SELECT COUNT(DISTINCT sesion_anonima) AS total FROM eventos_uso").total,
    recorridosCompletos: unico(
      `SELECT COUNT(*) AS total FROM (
         SELECT sesion_anonima FROM eventos_uso WHERE tipo = 'escaneo'
         GROUP BY sesion_anonima HAVING COUNT(DISTINCT codigo) >= (SELECT COUNT(*) FROM paradas WHERE publicada = 1)
       )`,
    ).total,
    encuestas: unico("SELECT COUNT(*) AS total, ROUND(AVG(puntaje), 2) AS promedio FROM encuestas"),
    porPuntaje: db.prepare("SELECT puntaje, COUNT(*) AS total FROM encuestas GROUP BY puntaje ORDER BY puntaje").all(),
    porPerfil: db.prepare("SELECT COALESCE(perfil, 'sin dato') AS perfil, COUNT(*) AS total FROM encuestas GROUP BY 1").all(),
    porAprendizaje: db
      .prepare("SELECT COALESCE(aprendizaje, 'sin dato') AS aprendizaje, COUNT(*) AS total FROM encuestas GROUP BY 1")
      .all(),
    comentarios: db
      .prepare("SELECT creada_en, puntaje, comentario FROM encuestas WHERE comentario IS NOT NULL ORDER BY id DESC LIMIT 50")
      .all(),
    escaneosPorParada: db
      .prepare("SELECT codigo, COUNT(*) AS escaneos, COUNT(DISTINCT sesion_anonima) AS visitantes FROM eventos_uso WHERE tipo = 'escaneo' GROUP BY codigo ORDER BY codigo")
      .all(),
    vistasDeMapa: unico("SELECT COUNT(*) AS total, COUNT(DISTINCT sesion_anonima) AS visitantes FROM eventos_uso WHERE tipo = 'vista_de_mapa'"),
  };
}

const TABLAS_EXPORTABLES = {
  encuestas: { tabla: "encuestas", orden: "id", columnas: ["id", "creada_en", "puntaje", "perfil", "aprendizaje", "comentario", "sesion_anonima"] },
  eventos: { tabla: "eventos_uso", orden: "id", columnas: ["id", "tipo", "codigo", "ocurrido_en", "sesion_anonima"] },
  paradas: { tabla: "paradas", orden: "orden", columnas: ["codigo", "orden", "estado", "publicada", "datos", "editada_por", "editada_en"] },
};

/** Columnas y filas de una tabla, para exportar como evidencia del piloto. */
export function exportar(db, nombre) {
  if (!Object.hasOwn(TABLAS_EXPORTABLES, nombre)) return null;
  const { tabla, orden, columnas } = TABLAS_EXPORTABLES[nombre];
  const filas = db.prepare(`SELECT ${columnas.join(", ")} FROM ${tabla} ORDER BY ${orden}`).all();
  return { columnas, filas: filas.map((fila) => ({ ...fila })) };
}
