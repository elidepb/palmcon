/** Hojas de palmera de adorno para las esquinas de las pantallas anchas. */

type Punto = [number, number];

function fronda(largo: number, curva: number, folios: number): string {
  // Raquis: curva cuadrática desde (0,0) hacia arriba y a la izquierda.
  const p0: Punto = [0, 0];
  const p1: Punto = [-largo * 0.35, -largo * curva];
  const p2: Punto = [-largo, -largo * 0.55];
  const trazos: string[] = [`M0 0Q${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`];
  for (let i = 1; i <= folios; i += 1) {
    const s = i / (folios + 1);
    const x = (1 - s) ** 2 * p0[0] + 2 * (1 - s) * s * p1[0] + s ** 2 * p2[0];
    const y = (1 - s) ** 2 * p0[1] + 2 * (1 - s) * s * p1[1] + s ** 2 * p2[1];
    const tx = 2 * (1 - s) * (p1[0] - p0[0]) + 2 * s * (p2[0] - p1[0]);
    const ty = 2 * (1 - s) * (p1[1] - p0[1]) + 2 * s * (p2[1] - p1[1]);
    const norma = Math.hypot(tx, ty);
    const ux = tx / norma;
    const uy = ty / norma;
    const nx = -uy;
    const ny = ux;
    const folio = (largo * 0.34) * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, s * 1.05)));
    for (const lado of [1, -1]) {
      const dx = ux * 0.55 + nx * lado * 0.83;
      const dy = uy * 0.55 + ny * lado * 0.83;
      const fx = x + dx * folio;
      const fy = y + dy * folio;
      const cx = x + dx * folio * 0.55 + ux * folio * 0.12;
      const cy = y + dy * folio * 0.55 + uy * folio * 0.12;
      trazos.push(`M${x.toFixed(1)} ${y.toFixed(1)}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${fx.toFixed(1)} ${fy.toFixed(1)}`);
    }
  }
  return trazos.join("");
}

const FRONDAS = [
  { d: fronda(300, 0.05, 26), giro: 0, color: "var(--hoja-1)", ancho: 4.5 },
  { d: fronda(250, 0.2, 22), giro: 38, color: "var(--hoja-2)", ancho: 4 },
  { d: fronda(210, -0.1, 20), giro: -34, color: "var(--hoja-3)", ancho: 4 },
];

export function HojasDecor({ posicion }: { posicion: "arriba" | "abajo" }) {
  return (
    <svg className={`hojas hojas-${posicion}`} viewBox="-340 -330 360 360" aria-hidden="true" focusable="false">
      <g fill="none" strokeLinecap="round">
        {FRONDAS.map((fronda, indice) => (
          <path key={indice} d={fronda.d} stroke={fronda.color} strokeWidth={fronda.ancho} transform={`rotate(${fronda.giro})`} />
        ))}
      </g>
    </svg>
  );
}
