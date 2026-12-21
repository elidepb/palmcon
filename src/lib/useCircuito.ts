import { useEffect, useState } from "react";
import { circuitoPiloto } from "../data/circuitoPiloto";
import { pedir } from "./api";
import { urlPequena, type Parada } from "./paradas";

export type Circuito =
  | { estado: "cargando" }
  | { estado: "error" }
  | { estado: "vacio" }
  | {
      estado: "listo";
      paradas: Parada[];
      /** "publicado" viene del servidor; "local" es el borrador que trae la app. */
      origen: "local" | "publicado";
      /** El servidor no respondió: se muestra la última copia guardada en este teléfono. */
      desdeCopia?: boolean;
    };

const CLAVE_COPIA = "palmcon.circuito.v2";

/** La copia local es lo que permite abrir el circuito y las fichas sin señal en el vivero. */
function guardarCopia(paradas: Parada[]) {
  try {
    localStorage.setItem(CLAVE_COPIA, JSON.stringify(paradas));
  } catch {
    // Sin almacenamiento no hay copia; la app sigue funcionando con red.
  }
}

function leerCopia(): Parada[] | null {
  try {
    const guardado = localStorage.getItem(CLAVE_COPIA);
    if (!guardado) return null;
    const valor = JSON.parse(guardado) as unknown;
    return Array.isArray(valor) && valor.length > 0 ? (valor as Parada[]) : null;
  } catch {
    return null;
  }
}

/** Las fotos guardadas con una versión chica reciben su "-p" si el servidor no la trae. */
function completar(paradas: Parada[]): Parada[] {
  return paradas.map((parada) => {
    const foto = parada.ficha?.foto;
    if (!parada.ficha || !foto || foto.srcPequena) return parada;
    return { ...parada, ficha: { ...parada.ficha, foto: { ...foto, srcPequena: urlPequena(foto.src) } } };
  });
}

async function paradasPublicadas(): Promise<Parada[]> {
  const respuesta = await pedir("/circuito");
  if (!respuesta.ok) throw new Error(`circuito ${respuesta.status}`);
  const datos = (await respuesta.json()) as { paradas?: Parada[] };
  if (!Array.isArray(datos.paradas)) throw new Error("circuito sin paradas");
  return completar(datos.paradas).sort((a, b) => a.orden - b.orden);
}

/**
 * Nunca deja la pantalla en blanco: se parte de la última copia guardada (o del borrador que
 * trae la app) y, apenas el servidor responde, se reemplaza por lo publicado.
 */
export function useCircuito(): Circuito {
  const [circuito, setCircuito] = useState<Circuito>(() => {
    const copia = leerCopia();
    return copia
      ? { estado: "listo", paradas: copia, origen: "publicado" }
      : { estado: "listo", paradas: circuitoPiloto, origen: "local" };
  });

  useEffect(() => {
    let activo = true;
    paradasPublicadas()
      .then((paradas) => {
        if (!activo) return;
        if (paradas.length === 0) {
          // El equipo despublicó todo: se vacía también la copia de este teléfono.
          try {
            localStorage.removeItem(CLAVE_COPIA);
          } catch {
            // Nada que limpiar.
          }
          setCircuito({ estado: "vacio" });
          return;
        }
        guardarCopia(paradas);
        setCircuito({ estado: "listo", paradas, origen: "publicado" });
      })
      .catch(() => {
        if (!activo) return;
        // Sin servidor se queda lo que ya se estaba mostrando; si era una copia, se avisa.
        setCircuito((actual) => (actual.estado === "listo" && actual.origen === "publicado" ? { ...actual, desdeCopia: true } : actual));
      });
    return () => {
      activo = false;
    };
  }, []);

  return circuito;
}
