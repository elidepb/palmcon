import type { Parada } from "../lib/paradas";

/** Lista de trabajo del piloto, en el orden del circuito. No es la ficha publicada. */
export const circuitoPiloto: Parada[] = [
  parada(1, "PC-001", "aguaje", [], "Mauritia flexuosa"),
  parada(2, "PC-011", "aguajillo", [], "Mauritiella armata"),
  parada(3, "PC-002", "huasaí", ["chonta"], "Euterpe precatoria"),
  parada(4, "PC-003", "ungurahui", ["unguragui", "hungurahui", "siname"], "Oenocarpus bataua"),
  parada(5, "PC-004", "pijuayo", ["chunda"], "Bactris gasipaes"),
  parada(6, "PC-005", "chambira", [], "Astrocaryum chambira"),
  parada(7, "PC-006", "yarina", ["tagua"], "Phytelephas tenuicaulis"),
  parada(8, "PC-007", "huacrapona", ["pona"], "Iriartea deltoidea"),
  parada(9, "PC-008", "cashapona", [], "Socratea exorrhiza"),
  parada(10, "PC-009", "shapaja", [], "Attalea phalerata"),
  parada(11, "PC-010", "irapay", [], "Lepidocaryum tenue"),
  parada(12, "PC-012", "piassaba", [], "Aphandra natalia"),
];

function parada(
  orden: number,
  codigo: string,
  nombreComun: string,
  otrosNombres: string[],
  nombreCientifico: string,
): Parada {
  return {
    orden,
    codigo,
    nombreComun,
    otrosNombres,
    nombreCientifico,
    indicacion: "Indicación pendiente: se escribe al recorrer el vivero.",
  };
}
