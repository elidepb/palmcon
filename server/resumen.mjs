// Muestra los resultados de la encuesta y del uso en la terminal. Uso: npm run db:resumen
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { abrirBase, resumen } from "./db.mjs";

const ruta = process.env.DB_PATH ?? join(fileURLToPath(new URL(".", import.meta.url)), "datos", "palmcon.sqlite");
const datos = resumen(abrirBase(ruta));
console.log(JSON.stringify(datos, null, 2));
