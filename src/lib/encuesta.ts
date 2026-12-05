import { encolar } from "./cola";
import { sesionAnonima } from "./sesion";

const CLAVE = "palmcon.encuestaEnviada";
export const LIMITE_COMENTARIO = 500;

export type Perfil = "estudiante" | "visitante";

export type RespuestaEncuesta = {
  puntaje: number;
  perfil: Perfil | "";
  claro: string;
  mejorar: string;
};

export function yaRespondio() {
  try {
    return localStorage.getItem(CLAVE) === "1";
  } catch {
    return false;
  }
}

function marcarRespondida() {
  try {
    localStorage.setItem(CLAVE, "1");
  } catch {
    // Sin almacenamiento solo se pierde el aviso de "ya respondiste".
  }
}

/** Une los dos comentarios en el único campo de comentario de la tabla. */
export function armarComentario(claro: string, mejorar: string) {
  const partes = [
    claro.trim() ? `Quedó claro: ${claro.trim()}` : "",
    mejorar.trim() ? `Mejorar: ${mejorar.trim()}` : "",
  ].filter(Boolean);
  return partes.length > 0 ? partes.join("\n") : null;
}

/** Guarda la respuesta en el teléfono y la envía cuando hay base y señal. */
export function enviarEncuesta(respuesta: RespuestaEncuesta, circuitoId: string | undefined) {
  if (circuitoId) {
    encolar("encuestas", {
      circuito_id: circuitoId,
      puntaje: respuesta.puntaje,
      comentario: armarComentario(respuesta.claro, respuesta.mejorar),
      perfil: respuesta.perfil || null,
      sesion_anonima: sesionAnonima(),
    });
  }
  marcarRespondida();
}
