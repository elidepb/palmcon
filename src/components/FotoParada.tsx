import { useState } from "react";
import type { Parada } from "../lib/paradas";
import { esDeAbanico, PalmArt } from "./PalmArt";

type Props = {
  parada: Parada;
  /** "pequena" usa la foto chica en listas y tarjetas. */
  tamano?: "pequena" | "grande";
  /** Si la foto es decorativa porque el nombre ya está escrito al lado. */
  decorativa?: boolean;
  escena?: "una" | "panorama";
  className?: string;
};

/**
 * Foto de la palmera. Si la ficha no tiene foto, o no carga, muestra un dibujo de
 * reserva con la misma forma, para que ninguna pantalla quede con un hueco.
 */
export function FotoParada({ parada, tamano = "grande", decorativa = true, escena = "una", className }: Props) {
  const foto = parada.ficha?.foto;
  const [falla, setFalla] = useState(false);
  const clases = className ? `foto ${className}` : "foto";

  if (!foto || falla) {
    return (
      <div className={`${clases} reserva`}>
        <PalmArt orden={parada.orden} abanico={esDeAbanico(parada.nombreCientifico)} escena={escena} />
      </div>
    );
  }

  return (
    <div className={clases}>
      <img
        src={tamano === "pequena" ? foto.srcPequena : foto.src}
        srcSet={tamano === "grande" ? `${foto.srcPequena} 192w, ${foto.src} 512w` : undefined}
        sizes={tamano === "grande" ? "(max-width: 34rem) 100vw, 34rem" : undefined}
        alt={decorativa ? "" : foto.alt}
        loading={tamano === "grande" ? "eager" : "lazy"}
        decoding="async"
        onError={() => setFalla(true)}
      />
    </div>
  );
}
