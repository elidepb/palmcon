const CLAVE = "palmcon.sesion";

function nuevoId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

let enMemoria: string | null = null;

/**
 * Identificador anónimo de este teléfono. Se genera aquí, no identifica a nadie y sirve
 * solo para no contar dos veces la misma encuesta. Si el navegador bloquea el
 * almacenamiento, vale solo mientras la pestaña siga abierta.
 */
export function sesionAnonima() {
  if (enMemoria) return enMemoria;
  try {
    const guardada = localStorage.getItem(CLAVE);
    if (guardada) {
      enMemoria = guardada;
      return guardada;
    }
  } catch {
    // Sin almacenamiento: se usa el de memoria.
  }
  enMemoria = nuevoId();
  try {
    localStorage.setItem(CLAVE, enMemoria);
  } catch {
    // No pasa nada: el identificador queda en memoria.
  }
  return enMemoria;
}
