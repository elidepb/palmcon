// Carga en la base el contenido de server/semilla.json (fichas, fotos, posiciones del borrador).
// Conserva encuestas, eventos y TODO lo que el equipo ya editó desde la web: una parada con
// editada_por se deja tal cual, y las paradas creadas desde la web no se tocan.
// El orden de las paradas que ya existen tampoco cambia: se maneja desde la web.
// Una parada borrada desde la web no vuelve a crearse.
// Uso: npm run db:semilla && npm run db:reponer
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { abrirBase } from "./db.mjs";

const aqui = fileURLToPath(new URL(".", import.meta.url));
const ruta = process.env.DB_PATH ?? join(aqui, "datos", "palmcon.sqlite");
const semilla = JSON.parse(readFileSync(join(aqui, "semilla.json"), "utf8"));
const db = abrirBase(ruta);

const existentes = new Map(db.prepare("SELECT codigo, editada_por FROM paradas").all().map((f) => [f.codigo, f.editada_por]));
const editadas = semilla.filter((p) => existentes.get(p.codigo));
const borrados = new Set(db.prepare("SELECT codigo FROM codigos_borrados").all().map((f) => f.codigo));
const aplicables = semilla.filter((p) => !existentes.get(p.codigo) && !borrados.has(p.codigo));

db.exec("BEGIN");
try {
  const actualizar = db.prepare(
    "UPDATE paradas SET datos = ?, editada_en = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE codigo = ?",
  );
  const crear = db.prepare("INSERT INTO paradas (codigo, orden, publicada, estado, datos) VALUES (?, ?, 1, 'publicada', ?)");
  const ocupado = db.prepare("SELECT 1 FROM paradas WHERE orden = ?");
  const ultimo = db.prepare("SELECT COALESCE(MAX(orden), 0) AS orden FROM paradas");
  for (const parada of aplicables) {
    const datos = JSON.stringify(parada);
    if (existentes.has(parada.codigo)) actualizar.run(datos, parada.codigo);
    // El orden es único: si el de la semilla ya está tomado, la parada nueva va al final.
    else crear.run(parada.codigo, ocupado.get(parada.orden) ? ultimo.get().orden + 1 : parada.orden, datos);
  }
  db.exec("COMMIT");
} catch (error) {
  db.exec("ROLLBACK");
  throw error;
}
console.log(`${aplicables.length} paradas repuestas en ${ruta}`);
if (editadas.length > 0) {
  console.log(`${editadas.length} editadas desde la web se dejaron como están: ${editadas.map((p) => p.codigo).join(", ")}`);
}
db.close();
