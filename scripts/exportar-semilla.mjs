// Escribe server/semilla.json desde el borrador del piloto (src/data/circuitoPiloto.ts).
// Uso: npm run db:semilla  (Node 22.18 o superior, que ejecuta TypeScript sin compilar).
import { writeFileSync } from "node:fs";
import { circuitoPiloto } from "../src/data/circuitoPiloto.ts";

const ruta = new URL("../server/semilla.json", import.meta.url);
writeFileSync(ruta, JSON.stringify(circuitoPiloto, null, 2) + "\n");
console.log(`${circuitoPiloto.length} paradas escritas en server/semilla.json`);
