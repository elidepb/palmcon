import { useSyncExternalStore } from "react";
import { t } from "../i18n";

function suscribir(aviso: () => void) {
  window.addEventListener("online", aviso);
  window.addEventListener("offline", aviso);
  return () => {
    window.removeEventListener("online", aviso);
    window.removeEventListener("offline", aviso);
  };
}

/** Aviso de "Sin conexión". El texto lleva el estado; el punto solo lo refuerza. */
export function EstadoRed({ className = "" }: { className?: string }) {
  const enLinea = useSyncExternalStore(
    suscribir,
    () => navigator.onLine,
    () => true,
  );
  // Con conexión no hace falta decir nada: el aviso solo aparece cuando algo cambia para el visitante.
  if (enLinea) return null;
  return (
    <p className={`estado-red sin-linea ${className}`.trim()} role="status">
      <span className="punto" aria-hidden="true" />
      {t.nav.offline}
    </p>
  );
}
