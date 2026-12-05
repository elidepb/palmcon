import { useNavigate } from "react-router-dom";
import { t } from "../i18n";
import { IcoAtras } from "./Iconos";

/** Vuelve a la pantalla anterior. Si la ficha se abrió desde un QR, no hay anterior: va a Especies. */
export function BotonAtras({ className }: { className?: string }) {
  const navigate = useNavigate();
  const hayAnterior = ((window.history.state as { idx?: number } | null)?.idx ?? 0) > 0;

  return (
    <button
      type="button"
      className={className ? `round-btn ${className}` : "round-btn"}
      aria-label={t.nav.back}
      onClick={() => (hayAnterior ? navigate(-1) : navigate("/especies"))}
    >
      <IcoAtras />
    </button>
  );
}
