import { useSyncExternalStore } from "react";
import { pedir } from "./api";

export type Rol = "editor" | "administrador";
export type Sesion = { token: string; usuario: string; nombre: string; rol: Rol };

const CLAVE = "palmcon.sesionEquipo";
const oyentes = new Set<() => void>();

function leer(): Sesion | null {
  try {
    const guardada = sessionStorage.getItem(CLAVE);
    return guardada ? (JSON.parse(guardada) as Sesion) : null;
  } catch {
    return null;
  }
}

// La sesión vive solo mientras la pestaña esté abierta (sessionStorage) y vence en el servidor a las 12 horas.
let actual: Sesion | null = leer();

function fijar(sesion: Sesion | null) {
  actual = sesion;
  try {
    if (sesion) sessionStorage.setItem(CLAVE, JSON.stringify(sesion));
    else sessionStorage.removeItem(CLAVE);
  } catch {
    // Sin almacenamiento la sesión queda solo en memoria.
  }
  oyentes.forEach((aviso) => aviso());
}

export function useSesion(): Sesion | null {
  return useSyncExternalStore(
    (aviso) => {
      oyentes.add(aviso);
      return () => oyentes.delete(aviso);
    },
    () => actual,
  );
}

export class ErrorDeApi extends Error {
  estado: number;
  constructor(mensaje: string, estado: number) {
    super(mensaje);
    this.estado = estado;
  }
}

async function mensajeDe(respuesta: Response) {
  try {
    const cuerpo = (await respuesta.json()) as { error?: string };
    if (cuerpo.error) return cuerpo.error;
  } catch {
    // Sin cuerpo legible: se usa el texto genérico.
  }
  return respuesta.status === 429 ? "Demasiados intentos. Espera un minuto." : "No se pudo completar la acción.";
}

export async function entrar(usuario: string, clave: string) {
  let respuesta: Response;
  try {
    respuesta = await pedir("/sesion", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ usuario, clave }),
    });
  } catch {
    throw new ErrorDeApi("No se pudo hablar con el servidor. Revisa la conexión.", 0);
  }
  if (!respuesta.ok) throw new ErrorDeApi(await mensajeDe(respuesta), respuesta.status);
  const datos = (await respuesta.json()) as Sesion;
  fijar({ token: datos.token, usuario: datos.usuario, nombre: datos.nombre, rol: datos.rol });
}

export async function salir() {
  const sesion = actual;
  fijar(null);
  if (!sesion) return;
  try {
    await pedir("/sesion", { method: "DELETE", headers: { Authorization: `Bearer ${sesion.token}` } }, 4000);
  } catch {
    // Si no hay señal, la sesión igual vence sola en el servidor.
  }
}

/** Petición del equipo: lleva la sesión y, si el servidor ya no la reconoce, vuelve a pedir el acceso. */
export async function pedirEquipo(ruta: string, init: RequestInit = {}, esperaMs = 15000) {
  if (!actual) throw new ErrorDeApi("Inicia sesión para continuar.", 401);
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${actual.token}`);
  let respuesta: Response;
  try {
    respuesta = await pedir(ruta, { ...init, headers }, esperaMs);
  } catch {
    throw new ErrorDeApi("No se pudo hablar con el servidor. Revisa la conexión.", 0);
  }
  if (respuesta.status === 401) {
    fijar(null);
    throw new ErrorDeApi("La sesión venció. Entra de nuevo.", 401);
  }
  return respuesta;
}

export async function jsonEquipo<T>(ruta: string, init: RequestInit = {}, esperaMs?: number): Promise<T> {
  const respuesta = await pedirEquipo(ruta, init, esperaMs);
  if (!respuesta.ok) throw new ErrorDeApi(await mensajeDe(respuesta), respuesta.status);
  return (await respuesta.json()) as T;
}

export function enviarJson<T>(ruta: string, metodo: "POST" | "PUT" | "DELETE", cuerpo?: unknown) {
  return jsonEquipo<T>(ruta, {
    method: metodo,
    headers: { "Content-Type": "application/json" },
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  });
}
