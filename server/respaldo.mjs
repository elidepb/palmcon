// Copia consistente de la base (aunque el servidor esté en uso) y borra las más viejas.
// Uso: node server/respaldo.mjs [carpeta]   (por defecto server/datos/respaldos, 14 copias)
import { mkdirSync, readdirSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const aqui = fileURLToPath(new URL(".", import.meta.url));
const ruta = process.env.DB_PATH ?? join(aqui, "datos", "palmcon.sqlite");
const carpeta = process.argv[2] ?? join(aqui, "datos", "respaldos");
const conservar = Number(process.env.RESPALDOS ?? 14);

mkdirSync(carpeta, { recursive: true });
const destino = join(carpeta, `palmcon-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.sqlite`);
const db = new DatabaseSync(ruta);
db.exec(`VACUUM INTO '${destino.replaceAll("'", "''")}'`);
db.close();

const copias = readdirSync(carpeta).filter((n) => /^palmcon-.*\.sqlite$/.test(n)).sort();
for (const vieja of copias.slice(0, Math.max(0, copias.length - conservar))) unlinkSync(join(carpeta, vieja));
console.log(`Respaldo: ${destino}`);
