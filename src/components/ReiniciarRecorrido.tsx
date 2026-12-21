import { useState } from "react";
import { t } from "../i18n";
import { reiniciarVistas } from "../lib/visitas";

/** Borra el progreso de este teléfono, con una confirmación en dos pasos. */
export function ReiniciarRecorrido() {
  const [confirmando, setConfirmando] = useState(false);

  if (!confirmando) {
    return (
      <button type="button" className="text-link" onClick={() => setConfirmando(true)}>
        {t.progress.reset}
      </button>
    );
  }
  return (
    <div className="reinicio" role="group" aria-label={t.progress.confirm}>
      <p>{t.progress.confirm}</p>
      <div className="reinicio-botones">
        <button
          type="button"
          className="button pill"
          onClick={() => {
            reiniciarVistas();
            setConfirmando(false);
          }}
        >
          {t.progress.yes}
        </button>
        <button type="button" className="button pill secondary" onClick={() => setConfirmando(false)}>
          {t.progress.no}
        </button>
      </div>
    </div>
  );
}
