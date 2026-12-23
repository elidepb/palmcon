import type { ReactNode } from "react";

type Props = { className?: string };

function Icono({ children, className }: Props & { children: ReactNode }) {
  return (
    <svg
      className={className ? `ico ${className}` : "ico"}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export const IcoInicio = (p: Props) => (
  <Icono {...p}>
    <path d="M3 11 12 3l9 8" />
    <path d="M5 10v10h5v-6h4v6h5V10" />
  </Icono>
);

export const IcoMapa = (p: Props) => (
  <Icono {...p}>
    <path d="m9 4-6 2v14l6-2 6 2 6-2V4l-6 2-6-2Z" />
    <path d="M9 4v14M15 6v14" />
  </Icono>
);

export const IcoHoja = (p: Props) => (
  <Icono {...p}>
    <path d="M11 20A7 7 0 0 1 4 13c0-6 6-9 16-10 0 10-3 17-9 17Z" />
    <path d="M4 21c2-4 5-7 9-9" />
  </Icono>
);

export const IcoEncuesta = (p: Props) => (
  <Icono {...p}>
    <rect x="5" y="4" width="14" height="17" rx="2" />
    <path d="M9 4V3h6v1M9 13l2 2 4-4" />
  </Icono>
);

export const IcoAtras = (p: Props) => (
  <Icono {...p}>
    <path d="M19 12H5M12 19l-7-7 7-7" />
  </Icono>
);

export const IcoSiguiente = (p: Props) => (
  <Icono {...p}>
    <path d="M5 12h14M12 5l7 7-7 7" />
  </Icono>
);

export const IcoChevron = (p: Props) => (
  <Icono {...p}>
    <path d="m9 6 6 6-6 6" />
  </Icono>
);

export const IcoBuscar = (p: Props) => (
  <Icono {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="m21 21-4.3-4.3" />
  </Icono>
);

export const IcoCheck = (p: Props) => (
  <Icono {...p}>
    <path d="M20 6 9 17l-5-5" />
  </Icono>
);

export const IcoExpandir = (p: Props) => (
  <Icono {...p}>
    <path d="M9 3H3v6M15 3h6v6M9 21H3v-6M21 15v6h-6" />
  </Icono>
);

export const IcoComprimir = (p: Props) => (
  <Icono {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Icono>
);

export const IcoMarcador = ({ llena, className }: Props & { llena: boolean }) => (
  <svg
    className={className ? `ico ${className}` : "ico"}
    viewBox="0 0 24 24"
    aria-hidden="true"
    focusable="false"
  >
    <path d="M6 3h12v18l-6-4.5L6 21Z" fill={llena ? "currentColor" : "none"} />
  </svg>
);

export const IcoPin = (p: Props) => (
  <Icono {...p}>
    <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z" />
    <circle cx="12" cy="10" r="3" />
  </Icono>
);

export const IcoUbicacion = (p: Props) => (
  <Icono {...p}>
    <circle cx="12" cy="12" r="3" />
    <circle cx="12" cy="12" r="8" />
    <path d="M12 1v3M12 20v3M1 12h3M20 12h3" />
  </Icono>
);

export const IcoGlobo = (p: Props) => (
  <Icono {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18" />
  </Icono>
);

export const IcoManzana = (p: Props) => (
  <Icono {...p}>
    <path d="M12 7c-2-2-7-1-7 5 0 5 3 9 5 9 1 0 1.5-.5 2-.5s1 .5 2 .5c2 0 5-4 5-9 0-6-5-7-7-5Z" />
    <path d="M12 7c0-2 1-4 3-5" />
  </Icono>
);

export const IcoCanasto = (p: Props) => (
  <Icono {...p}>
    <path d="M5 11h14l-1.5 9h-11Z" />
    <path d="m8 11 4-7 4 7M3 11h18" />
  </Icono>
);

export const IcoCasa = (p: Props) => (
  <Icono {...p}>
    <path d="M3 11 12 3l9 8M5 10v10h14V10" />
  </Icono>
);

export const IcoPlay = (p: Props) => (
  <Icono {...p}>
    <path d="M8 5v14l11-7Z" fill="currentColor" />
  </Icono>
);

export const IcoEstrella = ({ llena, className }: Props & { llena: boolean }) => (
  <svg
    className={className ? `ico ${className}` : "ico"}
    viewBox="0 0 24 24"
    aria-hidden="true"
    focusable="false"
  >
    <path
      d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.6L12 17.4l-5.9 3.2 1.2-6.6L2.5 9.4l6.6-.9Z"
      fill={llena ? "currentColor" : "none"}
    />
  </svg>
);
