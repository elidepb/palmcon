import QRCode from "qrcode";
import { t } from "../i18n";
import type { Parada } from "./paradas";

/**
 * Placa imprimible de una palmera: QR + código + nombre común + frase.
 * Medidas reales: 80 × 105 mm a 300 ppp. El QR mide unos 6 cm (mínimo exigido: 3 cm).
 */
const PPP = 300;
const MM = PPP / 25.4;
export const PLACA_MM = { ancho: 80, alto: 105 } as const;
const ANCHO = Math.round(PLACA_MM.ancho * MM);
const ALTO = Math.round(PLACA_MM.alto * MM);
const VERDE = "#12382c";
const TINTA = "#14241c";
const SERIF = 'Georgia, "Iowan Old Style", Palatino, "Palatino Linotype", serif';
const MONO = 'ui-monospace, "Cascadia Mono", "Segoe UI Mono", monospace';

/** Nivel Q: tolera hasta ~25 % de daño por sol, lluvia o rayones y sigue siendo legible. */
const CORRECCION = "Q" as const;

function ajustarTexto(
  ctx: CanvasRenderingContext2D,
  texto: string,
  fuente: (px: number) => string,
  pxInicial: number,
  anchoMax: number,
) {
  let px = pxInicial;
  ctx.font = fuente(px);
  while (ctx.measureText(texto).width > anchoMax && px > 18) {
    px -= 2;
    ctx.font = fuente(px);
  }
}

function dibujarQr(ctx: CanvasRenderingContext2D, url: string, x: number, y: number, lado: number) {
  const qr = QRCode.create(url, { errorCorrectionLevel: CORRECCION });
  const modulos = qr.modules;
  const zonaSilencio = 4;
  const total = modulos.size + zonaSilencio * 2;
  // Tamaño entero por módulo para que el borde quede nítido al imprimir.
  const modulo = Math.max(1, Math.floor(lado / total));
  const real = modulo * total;
  const origenX = x + Math.round((lado - real) / 2);
  const origenY = y + Math.round((lado - real) / 2);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(origenX, origenY, real, real);
  ctx.fillStyle = "#000000";
  for (let fila = 0; fila < modulos.size; fila += 1) {
    for (let col = 0; col < modulos.size; col += 1) {
      if (modulos.get(fila, col)) {
        ctx.fillRect(
          origenX + (col + zonaSilencio) * modulo,
          origenY + (fila + zonaSilencio) * modulo,
          modulo,
          modulo,
        );
      }
    }
  }
}

export function dibujarPlaca(parada: Pick<Parada, "codigo" | "nombreComun">, url: string) {
  const lienzo = document.createElement("canvas");
  lienzo.width = ANCHO;
  lienzo.height = ALTO;
  const ctx = lienzo.getContext("2d");
  if (!ctx) throw new Error("El navegador no puede dibujar la placa.");

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, ANCHO, ALTO);
  ctx.strokeStyle = VERDE;
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, ANCHO - 14, ALTO - 14);

  const centro = ANCHO / 2;
  const margen = 60;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  ctx.fillStyle = VERDE;
  ctx.font = `700 54px ${SERIF}`;
  ctx.fillText(t.appName, centro, 100);

  const ladoQr = 700;
  const topeQr = 125;
  dibujarQr(ctx, url, Math.round((ANCHO - ladoQr) / 2), topeQr, ladoQr);

  ctx.fillStyle = TINTA;
  ajustarTexto(ctx, parada.codigo, (px) => `700 ${px}px ${MONO}`, 96, ANCHO - margen * 2);
  ctx.fillText(parada.codigo, centro, topeQr + ladoQr + 100);

  ajustarTexto(ctx, parada.nombreComun, (px) => `700 ${px}px ${SERIF}`, 88, ANCHO - margen * 2);
  ctx.fillText(parada.nombreComun, centro, topeQr + ladoQr + 205);

  ctx.fillStyle = VERDE;
  ajustarTexto(ctx, t.admin.qr.slogan, (px) => `500 ${px}px system-ui, "Segoe UI", sans-serif`, 44, ANCHO - margen * 2);
  ctx.fillText(t.admin.qr.slogan, centro, ALTO - 120);

  ctx.fillStyle = "#4a5a50";
  ajustarTexto(ctx, url, (px) => `400 ${px}px ${MONO}`, 30, ANCHO - margen * 2);
  ctx.fillText(url, centro, ALTO - 60);

  return lienzo;
}

export function placaComoPng(lienzo: HTMLCanvasElement) {
  return new Promise<Blob>((resolver, rechazar) => {
    lienzo.toBlob((blob) => (blob ? resolver(blob) : rechazar(new Error("No se pudo crear el PNG."))), "image/png");
  });
}

export function descargarBlob(blob: Blob, nombre: string) {
  const enlace = document.createElement("a");
  const direccion = URL.createObjectURL(blob);
  enlace.href = direccion;
  enlace.download = nombre;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(direccion), 1000);
}

/** PDF de una sola placa, del tamaño exacto de la placa. */
export async function placaComoPdf(parada: Parada, url: string) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: [PLACA_MM.ancho, PLACA_MM.alto], orientation: "portrait" });
  const imagen = dibujarPlaca(parada, url).toDataURL("image/png");
  doc.addImage(imagen, "PNG", 0, 0, PLACA_MM.ancho, PLACA_MM.alto, undefined, "FAST");
  doc.setProperties({ title: `Placa ${parada.codigo} · ${t.appName}` });
  return doc.output("blob");
}

/** Planilla A4 con todas las placas, 3 × 3 por hoja y marcas para recortar. */
export async function planillaComoPdf(paradas: Parada[], urlDe: (codigo: string) => string) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  const escala = 0.78;
  const w = PLACA_MM.ancho * escala;
  const h = PLACA_MM.alto * escala;
  const columnas = 3;
  const filas = 3;
  const margenX = (210 - columnas * w) / 2;
  const margenY = (297 - filas * h) / 2;
  const porHoja = columnas * filas;

  paradas.forEach((parada, indice) => {
    if (indice > 0 && indice % porHoja === 0) doc.addPage();
    const posicion = indice % porHoja;
    const x = margenX + (posicion % columnas) * w;
    const y = margenY + Math.floor(posicion / columnas) * h;
    const imagen = dibujarPlaca(parada, urlDe(parada.codigo)).toDataURL("image/png");
    doc.addImage(imagen, "PNG", x, y, w, h, undefined, "FAST");
    doc.setDrawColor(160);
    doc.setLineWidth(0.1);
    doc.rect(x, y, w, h);
  });
  doc.setProperties({ title: `Placas del circuito · ${t.appName}` });
  return doc.output("blob");
}
