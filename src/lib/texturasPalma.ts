import { CanvasTexture, LinearFilter, SRGBColorSpace } from "three";
import type { TipoHoja } from "../data/especies3d";

const cache = new Map<string, CanvasTexture>();

/** Recorte de fronda para planos 3D. Se genera una vez por tipo y color. */
export function texturaFronda(tipo: TipoHoja, color: string, llorona = false) {
  const clave = `${tipo}|${color}|${llorona ? "lloro" : "recto"}`;
  const lista = cache.get(clave);
  if (lista) return lista;
  const lienzo = document.createElement("canvas");
  lienzo.width = 256;
  lienzo.height = 512;
  const ctx = lienzo.getContext("2d");
  if (!ctx) throw new Error("sin canvas");
  ctx.clearRect(0, 0, 256, 512);
  if (tipo === "abanico") dibujarAbanico(ctx, color);
  else if (tipo === "pinnada-praemorsa") dibujarPraemorsa(ctx, color);
  else dibujarPinnada(ctx, color, tipo === "pinnada-plumosa", llorona);
  const tex = new CanvasTexture(lienzo);
  tex.colorSpace = SRGBColorSpace;
  tex.minFilter = LinearFilter;
  tex.magFilter = LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  cache.set(clave, tex);
  return tex;
}

export function texturaFrondaSeca() {
  return texturaFronda("abanico", "#7a5a32");
}

function rgb(hex: string): [number, number, number] {
  const n = hex.replace("#", "");
  return [parseInt(n.slice(0, 2), 16), parseInt(n.slice(2, 4), 16), parseInt(n.slice(4, 6), 16)];
}

function tinta(base: [number, number, number], k: number) {
  const [r, g, b] = base.map((c) => Math.max(0, Math.min(255, Math.round(c * k))));
  return `rgb(${r},${g},${b})`;
}

/** Pinnas alargadas a ambos lados del raquis; el pecíolo queda arriba (corona). */
function dibujarPinnada(ctx: CanvasRenderingContext2D, color: string, plumosa: boolean, llorona: boolean) {
  const base = rgb(color);
  const oscuro = tinta(base, 0.88);
  const medio = tinta(base, 1.05);
  const claro = tinta(base, 1.28);
  ctx.strokeStyle = "#5a4634";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(128, 8);
  ctx.lineTo(128, 498);
  ctx.stroke();

  const n = plumosa ? 58 : llorona ? 54 : 48;
  for (let i = 0; i < n; i += 1) {
    const t = i / (n - 1);
    const y = 36 + t * 450;
    const ancho = (plumosa ? 122 : llorona ? 96 : 112) * (0.42 + Math.sin(t * Math.PI) * 0.58);
    const caida = llorona ? 28 + t * 52 : plumosa ? 6 + t * 22 : 4 + t * 12;
    const grosor = plumosa ? 5.5 : llorona ? 4.6 : 6.2;
    ctx.fillStyle = i % 3 === 0 ? claro : i % 3 === 1 ? medio : oscuro;
    pinna(ctx, 128, y, -ancho, caida, grosor);
    pinna(ctx, 128, y + (plumosa ? 3 : 1), ancho, caida + (plumosa ? 8 : 2), grosor);
  }
}

function pinna(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dx: number,
  dy: number,
  grosor: number,
) {
  const mx = x + dx * 0.55;
  const my = y + dy * 0.45;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(mx, my - grosor * 0.35, x + dx, y + dy);
  ctx.quadraticCurveTo(mx + (dx > 0 ? 2 : -2), my + grosor * 0.9, x, y + grosor);
  ctx.closePath();
  ctx.fill();
}

/** Pecíolo arriba; abanico costapalmado hacia el extremo libre. */
function dibujarAbanico(ctx: CanvasRenderingContext2D, color: string) {
  const base = rgb(color);
  const oscuro = tinta(base, 0.86);
  const claro = tinta(base, 1.22);
  const cx = 128;
  const cy = 36;
  ctx.fillStyle = "#5c4a36";
  ctx.fillRect(123, 4, 10, 48);
  const rayos = 32;
  const abanico = Math.PI * 0.88;
  const inicio = Math.PI / 2 - abanico / 2;
  for (let i = 0; i < rayos; i += 1) {
    const a0 = inicio + (i / rayos) * abanico;
    const a1 = inicio + ((i + 0.9) / rayos) * abanico;
    const r = 455 - Math.abs(i - rayos / 2) * 5;
    ctx.fillStyle = i % 2 === 0 ? claro : oscuro;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a0) * r * 0.22, cy + Math.sin(a0) * r * 0.22);
    ctx.lineTo(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r);
    ctx.lineTo(cx + Math.cos(a1) * r, cy + Math.sin(a1) * r);
    ctx.closePath();
    ctx.fill();
  }
}

function dibujarPraemorsa(ctx: CanvasRenderingContext2D, color: string) {
  const base = rgb(color);
  const oscuro = tinta(base, 0.88);
  const claro = tinta(base, 1.24);
  ctx.strokeStyle = "#5a4634";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(128, 10);
  ctx.lineTo(128, 498);
  ctx.stroke();
  const n = 18;
  for (let i = 0; i < n; i += 1) {
    const t = i / (n - 1);
    const y = 40 + t * 430;
    const largo = 108 * (0.55 + Math.sin(t * Math.PI) * 0.45);
    ctx.fillStyle = i % 2 === 0 ? claro : oscuro;
    const dentado = 18;
    ctx.beginPath();
    ctx.moveTo(128, y);
    ctx.lineTo(128 - largo, y + 10);
    ctx.lineTo(128 - largo + 10, y + 10 + dentado);
    ctx.lineTo(128 - largo * 0.55, y + 28);
    ctx.lineTo(128, y + 8);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(128, y + 3);
    ctx.lineTo(128 + largo, y + 12);
    ctx.lineTo(128 + largo - 10, y + 12 + dentado);
    ctx.lineTo(128 + largo * 0.55, y + 30);
    ctx.lineTo(128, y + 10);
    ctx.closePath();
    ctx.fill();
  }
}
