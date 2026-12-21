const CLAVE = "palmcon.recarga";

/**
 * Tras publicar una versión nueva, una pestaña abierta puede pedir un archivo que ya cambió.
 * Vite avisa con "vite:preloadError": se recarga una vez (como mucho una por minuto, para no
 * entrar en bucle). Sin señal no se recarga: no arreglaría nada.
 */
export function recargarSiFaltaUnaParte() {
  window.addEventListener("vite:preloadError", () => {
    if (!navigator.onLine) return;
    try {
      const ultima = Number(sessionStorage.getItem(CLAVE) ?? 0);
      if (Date.now() - ultima < 60_000) return;
      sessionStorage.setItem(CLAVE, String(Date.now()));
    } catch {
      return; // Sin almacenamiento no se puede evitar el bucle: queda la pantalla de error.
    }
    window.location.reload();
  });
}
