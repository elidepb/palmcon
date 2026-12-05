import type { ContenidoFicha, Parada, UsoFicha } from "../lib/paradas";

const FUENTE_USOS =
  "Balslev, Grandez, Paniagua Zambrana, Møller y Hansen. 2008. Palmas (Arecaceae) útiles en los alrededores de Iquitos, Amazonía peruana. Revista Peruana de Biología 15(supl. 1): 121-132.";
const FUENTE_DISTRIBUCION = "Plants of the World Online (WCVP), consulta del 2026-12-05.";

const FOTO_PRESENTACION = {
  src: "/icons/icon-512.png",
  srcPequena: "/icons/icon-192.png",
  alt: "Marca de una palmera. Es una imagen de presentación, no una foto de esta planta.",
  autor: "Prototipo PALMCON",
  licencia: "Marca de presentación. Sustituir por una foto del equipo antes de publicar.",
};

const CENTRO_DESARROLLO = { lat: -3.749365, lon: -73.2444145 };
const PASO_DESARROLLO = 0.00012;

/** Lista de trabajo del piloto, en el orden del circuito. */
export const circuitoPiloto: Parada[] = [
  parada(1, "PC-001", "aguaje", [], "Mauritia flexuosa", "L.f.", {
    resumen:
      "Palmera alta de los aguajales, reconocible por su copa redonda y sus frutos cubiertos de escamas. En Iquitos el fruto se come, se prepara en bebidas y helados, y se vende en el mercado.",
    habitat: "Bosques inundables y aguajales de la Amazonía, abundante en Loreto.",
    usos: [
      uso("alimentario", "Fruto, palmito y bebidas.", "fruto"),
      uso("tradicional", "Fibras de la hoja joven para abanicos, canastos y soguilla.", "hoja"),
      uso("construccion", "Uso ocasional del tronco.", "tronco"),
    ],
    paises: ["Bolivia", "Brasil", "Colombia", "Ecuador", "Guayana Francesa", "Guyana", "Perú", "Surinam", "Trinidad y Tobago", "Venezuela"],
    foto: FOTO_PRESENTACION,
  }),
  parada(2, "PC-011", "aguajillo", [], "Mauritiella armata", "(Mart.) Burret", {
    resumen: "Palmera de zonas húmedas, útil para compararla con el aguaje en la misma visita.",
    habitat: "Cerca de aguajales y zonas húmedas.",
    usos: [
      uso("alimentario", "Fruto comestible.", "fruto"),
      uso("construccion", "Uso menor y techos temporales.", "hoja"),
    ],
    paises: ["Bolivia", "Brasil", "Colombia", "Ecuador", "Guyana", "Perú", "Surinam", "Venezuela"],
  }),
  parada(3, "PC-002", "huasaí", ["chonta"], "Euterpe precatoria", "Mart.", {
    resumen: "Palmera de fruto y palmito presentes en el mercado de Iquitos. El nombre local más usado es huasaí.",
    habitat: "Bosques de la región, de amplia presencia.",
    usos: [
      uso("alimentario", "Fruto y palmito.", "fruto"),
      uso("construccion", "Madera para paredes y cercos.", "tronco"),
    ],
    paises: ["Bolivia", "Brasil", "Colombia", "Ecuador", "Guayana Francesa", "Guyana", "Perú", "Surinam", "Trinidad y Tobago", "Venezuela"],
  }),
  parada(4, "PC-003", "ungurahui", ["unguragui", "hungurahui", "siname"], "Oenocarpus bataua", "Mart.", {
    resumen: "Palmera de bebida y aceite muy conocidos en Iquitos, llamada ungurahui.",
    habitat: "Tierra firme y suelos húmedos.",
    usos: [
      uso("alimentario", "Bebida del fruto y aceite.", "fruto"),
      uso("construccion", "Tronco y hojas usados en la vivienda.", "tronco"),
      uso("tradicional", "Fibras de la hoja.", "hoja"),
    ],
    paises: ["Bolivia", "Brasil", "Colombia", "Ecuador", "Guayana Francesa", "Guyana", "Panamá", "Perú", "Surinam", "Trinidad y Tobago", "Venezuela"],
  }),
  parada(5, "PC-004", "pijuayo", ["chunda"], "Bactris gasipaes", "Kunth", {
    resumen: "Palmera cultivada, fácil de reconocer en un vivero o una chacra. En Iquitos se llama pijuayo.",
    habitat: "Cultivada en comunidades y chacras.",
    usos: [uso("alimentario", "Fruto cocido, chicha y palmito. El racimo se comercializa.", "fruto")],
    paises: ["Bolivia", "Brasil", "Colombia", "Costa Rica", "Ecuador", "El Salvador", "Guayana Francesa", "Honduras", "Nicaragua", "Panamá", "Perú", "Trinidad y Tobago", "Venezuela"],
  }),
  parada(6, "PC-005", "chambira", [], "Astrocaryum chambira", "Burret", {
    resumen: "Palmera espinosa cuyas fibras se trabajan en artesanía y se venden en la ciudad.",
    habitat: "Restingas, bosque secundario y cercanías de poblados.",
    usos: [
      uso("tradicional", "Fibras de la hoja joven para bolsas, hamacas y abanicos.", "hoja"),
      uso("alimentario", "Fruto y semilla comestibles.", "fruto"),
    ],
    paises: ["Brasil", "Colombia", "Ecuador", "Perú", "Venezuela"],
  }),
  parada(7, "PC-006", "yarina", ["tagua"], "Phytelephas tenuicaulis", "(Barfod) A.J.Hend.", {
    resumen: "Palmera cuya semilla, la tagua, se usa en artesanía. En Iquitos se llama yarina.",
    habitat: "Tierra firme de los alrededores de Iquitos.",
    usos: [
      uso("construccion", "Hojas usadas para techar.", "hoja"),
      uso("tradicional", "Semilla para artesanía.", "semilla"),
      uso("alimentario", "Palmito ocasional.", "palmito"),
    ],
    paises: ["Bolivia", "Colombia", "Ecuador", "Perú"],
  }),
  parada(8, "PC-007", "huacrapona", ["pona"], "Iriartea deltoidea", "Ruiz & Pav.", {
    resumen: "Palmera de tronco usado en pisos y paredes. En Iquitos se llama huacrapona o pona.",
    habitat: "Bosque de tierra firme.",
    usos: [
      uso("construccion", "Madera para pisos y paredes.", "tronco"),
      uso("alimentario", "Palmito ocasional.", "palmito"),
    ],
    paises: ["Bolivia", "Brasil", "Colombia", "Costa Rica", "Ecuador", "Nicaragua", "Panamá", "Perú", "Venezuela"],
  }),
  parada(9, "PC-008", "cashapona", [], "Socratea exorrhiza", "(Mart.) H.Wendl.", {
    resumen: "Palmera de raíces zanco, útil como parada para explicar cómo se afirma en el suelo.",
    habitat: "Bosques de tierra firme y de inundación estacional.",
    usos: [uso("construccion", "Madera para pisos y paredes.", "tronco")],
    paises: ["Bolivia", "Brasil", "Colombia", "Costa Rica", "Ecuador", "Guayana Francesa", "Guyana", "Nicaragua", "Panamá", "Perú", "Surinam", "Venezuela"],
  }),
  parada(10, "PC-009", "shapaja", [], "Attalea phalerata", "Mart. ex Spreng.", {
    resumen: "Palmera de hojas muy usadas para techar. En Iquitos el nombre shapaja se aplica a varias Attalea.",
    habitat: "Bosques y áreas abiertas.",
    usos: [
      uso("construccion", "Hojas para techo.", "hoja"),
      uso("alimentario", "Fruto y semilla comestibles.", "fruto"),
      uso("tradicional", "Artesanía menor de la hoja.", "hoja"),
    ],
    paises: ["Bolivia", "Brasil", "Paraguay", "Perú"],
  }),
  parada(11, "PC-010", "irapay", [], "Lepidocaryum tenue", "Mart.", {
    resumen: "Palmera de sotobosque. Con su hoja se arman las crisnejas de los techos en Iquitos.",
    habitat: "Sotobosque.",
    usos: [uso("construccion", "Hojas para techar, en crisnejas.", "hoja")],
    paises: ["Brasil", "Colombia", "Guyana", "Perú", "Venezuela"],
  }),
  parada(12, "PC-012", "piassaba", [], "Aphandra natalia", "(Balslev & A.J.Hend.) Barfod", {
    resumen: "Palmera de fibra distinta de la chambira. Muestra que fibra de palma no es una sola especie.",
    habitat: "Bosques de la región.",
    usos: [uso("tradicional", "Fibra de la base de la hoja, para escobas y cordelería, con uso comercial.", "hoja")],
    paises: ["Brasil", "Ecuador", "Perú"],
  }),
];

function uso(categoria: UsoFicha["categoria"], descripcion: string, parte: string): UsoFicha {
  return { categoria, descripcion, parte, fuente: FUENTE_USOS };
}

function parada(
  orden: number,
  codigo: string,
  nombreComun: string,
  otrosNombres: string[],
  nombreCientifico: string,
  autoridad: string,
  datos: Omit<ContenidoFicha, "autoridad" | "familia" | "distribucionFuente">,
): Parada {
  return {
    orden,
    codigo,
    nombreComun,
    otrosNombres,
    nombreCientifico,
    indicacion: "Indicación pendiente: se escribe al recorrer el vivero.",
    // Coordenada de desarrollo, la misma de supabase/seed.sql: centro de Iquitos en
    // OpenStreetMap más un paso pequeño por parada. No es el GPS de la palmera.
    lat: CENTRO_DESARROLLO.lat + (orden - 1) * PASO_DESARROLLO,
    lon: CENTRO_DESARROLLO.lon + (orden - 1) * PASO_DESARROLLO,
    coordenadaPlaceholder: true,
    ficha: {
      autoridad,
      familia: "Arecaceae",
      distribucionFuente: FUENTE_DISTRIBUCION,
      ...datos,
    },
  };
}
