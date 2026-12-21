import { useId, type ReactNode } from "react";

/**
 * Imagen de reserva para una palmera sin foto. Es un dibujo, no la planta real:
 * en cuanto la ficha tiene foto, esta imagen deja de verse.
 */

type Punto = [number, number];

type Paleta = {
  cielo: readonly string[];
  lejos: string;
  medio: string;
  suelo: string;
  hoja1: string;
  hoja2: string;
};

const PALETAS: readonly Paleta[] = [
  { cielo: ["#bfe0ea", "#f4f0d8"], lejos: "#8fb58a", medio: "#6fa069", suelo: "#4d8a55", hoja1: "#2f7d4f", hoja2: "#215f3d" },
  { cielo: ["#cfe8dc", "#f6f1d6"], lejos: "#98bd90", medio: "#78a773", suelo: "#55915a", hoja1: "#3a8a58", hoja2: "#27663f" },
  { cielo: ["#f6d9b8", "#fbf3dc"], lejos: "#9bb98a", medio: "#74a068", suelo: "#4e8a50", hoja1: "#2c7a4c", hoja2: "#1d5a38" },
  { cielo: ["#c4dcec", "#f1efd9"], lejos: "#8db08c", medio: "#6b9d6b", suelo: "#4a8553", hoja1: "#348455", hoja2: "#245f3e" },
  { cielo: ["#e8dcc4", "#f8f1dc"], lejos: "#a1be8e", medio: "#7ba66e", suelo: "#58924f", hoja1: "#3c8a50", hoja2: "#285f3a" },
  { cielo: ["#cde5e6", "#f2f1dc"], lejos: "#93b88f", medio: "#709f6c", suelo: "#4c8854", hoja1: "#2f8056", hoja2: "#20603f" },
];

function bezier(p0: Punto, p1: Punto, p2: Punto, t: number): Punto {
  const a = (1 - t) ** 2;
  const b = 2 * (1 - t) * t;
  const c = t * t;
  return [a * p0[0] + b * p1[0] + c * p2[0], a * p0[1] + b * p1[1] + c * p2[1]];
}

function tangente(p0: Punto, p1: Punto, p2: Punto, t: number): Punto {
  return [
    2 * (1 - t) * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]),
    2 * (1 - t) * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]),
  ];
}

const f = (n: number) => n.toFixed(1);

/** Hoja pinnada: un raquis curvo con foliolos a ambos lados. */
function pinada(x: number, y: number, ang: number, largo: number, caida: number, color: string) {
  const dx = Math.cos(ang);
  const dy = Math.sin(ang);
  const p0: Punto = [x, y];
  const p1: Punto = [x + dx * largo * 0.55, y + dy * largo * 0.55 - largo * 0.28];
  const p2: Punto = [x + dx * largo, y + dy * largo * 0.8 + caida];
  let raquis = `M${f(x)} ${f(y)}Q${f(p1[0])} ${f(p1[1])} ${f(p2[0])} ${f(p2[1])}`;
  let foliolos = "";
  const n = 15;
  for (let i = 2; i <= n; i += 1) {
    const t = i / n;
    const pt = bezier(p0, p1, p2, t);
    const tg = tangente(p0, p1, p2, t);
    const m = Math.hypot(tg[0], tg[1]) || 1;
    const nx = -tg[1] / m;
    const ny = tg[0] / m;
    const tam = largo * 0.27 * Math.sin(Math.PI * (0.12 + 0.82 * t));
    for (const lado of [-1, 1]) {
      const ex = pt[0] + nx * lado * tam * 0.9 + (tg[0] / m) * tam * 0.55;
      const ey = pt[1] + ny * lado * tam * 0.9 + (tg[1] / m) * tam * 0.55 + tam * 0.55;
      foliolos += `M${f(pt[0])} ${f(pt[1])}L${f(ex)} ${f(ey)}`;
    }
  }
  return (
    <g key={`${ang}`}>
      <path d={raquis} stroke={color} strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <path d={foliolos} stroke={color} strokeWidth="1.5" fill="none" strokeLinecap="round" />
    </g>
  );
}

/** Hoja en abanico, como la del aguaje. */
function abanico(x: number, y: number, ang: number, largo: number, color: string, nervio: string) {
  const abre = 0.34;
  const punta = (a: number): Punto => [x + Math.cos(a) * largo, y + Math.sin(a) * largo * 0.8 + largo * 0.12];
  const e1 = punta(ang - abre);
  const e2 = punta(ang + abre);
  const medio = punta(ang);
  const forma = `M${x} ${y}Q${f((x + e1[0]) / 2)} ${f((y + e1[1]) / 2 - 18)} ${f(e1[0])} ${f(e1[1])}Q${f(medio[0])} ${f(medio[1] + largo * 0.12)} ${f(e2[0])} ${f(e2[1])}Q${f((x + e2[0]) / 2)} ${f((y + e2[1]) / 2 - 18)} ${x} ${y}Z`;
  let rayos = "";
  for (let i = 0; i <= 9; i += 1) {
    const e = punta(ang - abre + (2 * abre * i) / 9);
    rayos += `M${x} ${y}L${f(e[0])} ${f(e[1])}`;
  }
  return (
    <g key={`${ang}`}>
      <path d={forma} fill={color} />
      <path d={rayos} stroke={nervio} strokeWidth="1.2" fill="none" opacity="0.7" />
    </g>
  );
}

type Palmera = { x: number; base: number; escala: number; abanico: boolean; opacidad: number };

function palmera({ x, base, escala, abanico: esAbanico, opacidad }: Palmera, pal: Paleta) {
  const alto = (esAbanico ? 96 : 118) * escala;
  const cima = base - alto;
  const largo = (esAbanico ? 70 : 80) * escala;
  const hojas: ReactNode[] = [];
  if (esAbanico) {
    [-2.75, -2.2, -1.75, -1.4, -1.0, -0.55, -0.1].forEach((a, i) => {
      hojas.push(abanico(x, cima, a, largo, i % 2 ? pal.hoja1 : pal.hoja2, "#d6ecc9"));
    });
  } else {
    for (let i = 0; i < 11; i += 1) {
      const a = -3.0 + (2.86 * i) / 10;
      hojas.push(
        pinada(x, cima, a, largo * (0.88 + 0.12 * Math.sin(i * 2.3)), 34 * escala, i % 2 ? pal.hoja1 : pal.hoja2),
      );
    }
  }
  return (
    <g key={`${x}-${base}`} opacity={opacidad}>
      <path
        d={`M${x - 1} ${base}C${x - 5} ${f(base - alto * 0.5)} ${x + 5} ${f(base - alto * 0.8)} ${x} ${f(cima)}`}
        stroke="#6b5a3e"
        strokeWidth={7 * escala}
        fill="none"
        strokeLinecap="round"
      />
      {hojas}
    </g>
  );
}

type Props = {
  /** Cambia los colores de un dibujo a otro. */
  orden: number;
  /** Las hojas en abanico son de aguaje y aguajillo. */
  abanico?: boolean;
  /** "panorama" dibuja varias palmeras, para la portada. */
  escena?: "una" | "panorama";
  className?: string;
};

export function PalmArt({ orden, abanico: esAbanico = false, escena = "una", className }: Props) {
  const id = useId();
  const pal = PALETAS[(Math.max(1, orden) - 1) % PALETAS.length];
  const W = 320;
  const H = escena === "panorama" ? 420 : 240;
  const base = H - 30;

  const principales: Palmera[] =
    escena === "panorama"
      ? [
          { x: 96, base: base - 6, escala: 1.5, abanico: esAbanico, opacidad: 1 },
          { x: 232, base: base + 10, escala: 1.15, abanico: !esAbanico && false, opacidad: 1 },
        ]
      : [{ x: 160, base, escala: 1, abanico: esAbanico, opacidad: 1 }];

  const lejanas: Palmera[] = [
    { x: 30, base: base - 6, escala: 0.45, abanico: esAbanico, opacidad: 0.45 },
    { x: 290, base: base - 6, escala: 0.5, abanico: esAbanico, opacidad: 0.45 },
    { x: 215, base: base - 10, escala: 0.34, abanico: esAbanico, opacidad: 0.4 },
  ];

  return (
    <svg
      className={className ? `palm-art ${className}` : "palm-art"}
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={`${id}c`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={pal.cielo[0]} />
          <stop offset="1" stopColor={pal.cielo[1]} />
        </linearGradient>
        <radialGradient id={`${id}s`} cx="0.78" cy="0.2" r="0.55">
          <stop offset="0" stopColor="#fffbe6" stopOpacity="0.95" />
          <stop offset="1" stopColor="#fffbe6" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#${id}c)`} />
      <rect width={W} height={H} fill={`url(#${id}s)`} />
      <path
        d={`M0 ${H * 0.6}C60 ${H * 0.48} 120 ${H * 0.58} 190 ${H * 0.5}C250 ${H * 0.44} 290 ${H * 0.54} 320 ${H * 0.48}V${H}H0Z`}
        fill={pal.lejos}
      />
      {lejanas.map((p) => palmera(p, { ...pal, hoja1: pal.lejos, hoja2: pal.medio }))}
      <path
        d={`M0 ${H * 0.8}C80 ${H * 0.73} 160 ${H * 0.82} 240 ${H * 0.76}C280 ${H * 0.73} 300 ${H * 0.76} 320 ${H * 0.74}V${H}H0Z`}
        fill={pal.medio}
      />
      {principales.map((p) => palmera(p, pal))}
      <path
        d={`M0 ${H * 0.92}C90 ${H * 0.87} 180 ${H * 0.94} 320 ${H * 0.89}V${H}H0Z`}
        fill={pal.suelo}
      />
    </svg>
  );
}

export function esDeAbanico(nombreCientifico: string) {
  return /^(Mauritia|Mauritiella)\b/.test(nombreCientifico);
}
