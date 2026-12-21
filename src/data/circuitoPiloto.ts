import type { ContenidoFicha, FotoFicha, IndividuoFicha, Parada, UsoFicha } from "../lib/paradas";
import fotosJson from "./fotos.json" with { type: "json" };

/*
 * BORRADOR DE DEMOSTRACIÓN DEL PILOTO.
 * Los nombres científicos, usos y distribución vienen de las fuentes citadas, pero los textos de
 * morfología, conservación, cultivo y curiosidades, las indicaciones de acceso y los datos de cada
 * ejemplar (altura, estado, fecha) son de EJEMPLO para mostrar cómo funciona la ficha completa.
 * El equipo botánico los reemplaza por datos validados. Cada parada lleva `ejemplo: true` y la
 * app lo avisa al visitante.
 */

const FUENTE_USOS =
  "Balslev, Grandez, Paniagua Zambrana, Møller y Hansen. 2008. Palmas (Arecaceae) útiles en los alrededores de Iquitos, Amazonía peruana. Revista Peruana de Biología 15(supl. 1): 121-132.";
const FUENTE_DISTRIBUCION = "Plants of the World Online (WCVP), consulta del 2026-12-05.";
const CONSERVACION_EJEMPLO =
  "Categoría de ejemplo. Se completa con la Lista Roja de la UICN cuando el equipo botánico valide la ficha.";

type EntradaFoto = { archivo: string; alt: string; autor: string; licencia: string; origen?: string };
const FOTOS = fotosJson as Record<string, EntradaFoto>;

/** Foto de la ficha, si el equipo ya cargó una para este código en fotos.json. */
function fotoDe(codigo: string): FotoFicha | undefined {
  const foto = FOTOS[codigo];
  if (!foto) return undefined;
  return {
    src: `/fotos/${foto.archivo}.jpg`,
    srcPequena: `/fotos/${foto.archivo}-p.jpg`,
    alt: foto.alt,
    autor: foto.autor,
    licencia: foto.licencia,
    origen: foto.origen,
  };
}

/**
 * Arboretum de la Facultad de Ciencias Forestales (UNAP, Puerto Almendras), según la ubicación
 * que compartió el equipo. NO es el GPS de cada palmera: las posiciones de abajo son un recorrido
 * de ejemplo alrededor de ese punto hasta que el equipo mida cada ejemplar en campo.
 */
export const ARBORETUM = { lat: -3.833388, lon: -73.374282 };
const M_POR_GRADO_LAT = 110_600;
const M_POR_GRADO_LON = 111_050;

function posicion(este: number, norte: number) {
  return { lat: ARBORETUM.lat + norte / M_POR_GRADO_LAT, lon: ARBORETUM.lon + este / M_POR_GRADO_LON };
}

type Sitio = {
  /** Metros al este y al norte del punto de referencia. */
  este: number;
  norte: number;
  indicacion: string;
  individuo: IndividuoFicha;
  /** Para un segundo ejemplar de la misma especie: de qué código toma la foto. */
  fotoDe?: string;
};

const EQUIPO = "Equipo PALMCON";

const SITIOS: Record<string, Sitio> = {
  "PC-001": {
    este: -30, norte: -95,
    indicacion: "Entrando por el portón principal, a la derecha del camino, junto al primer letrero del arboretum.",
    individuo: { alturaM: 18, estado: "Adulta con frutos verdes", fechaRegistro: "2026-11-20", observaciones: "Hembra. Los frutos aún no maduran: en la temporada de fructificación se ven escamas rojizas.", identificadoPor: EQUIPO },
  },
  "PC-011": {
    este: -70, norte: -60,
    indicacion: "Siguiendo el sendero hacia la izquierda, en la zona baja donde se acumula el agua.",
    individuo: { alturaM: 9, estado: "Grupo de varios tallos", fechaRegistro: "2026-11-20", observaciones: "Crece en macolla; se registró el tallo más alto del grupo.", identificadoPor: EQUIPO },
  },
  "PC-002": {
    este: -95, norte: -15,
    indicacion: "A 30 pasos de la parada anterior, junto al tronco caído que cruza el sendero.",
    individuo: { alturaM: 14, estado: "Adulto con frutos", fechaRegistro: "2026-11-21", observaciones: "Tallo delgado y solitario; copa con racimos de fruto oscuro.", identificadoPor: EQUIPO },
  },
  "PC-003": {
    este: -85, norte: 35,
    indicacion: "Donde el sendero sube un poco, a la sombra de un árbol grande a mano izquierda.",
    individuo: { alturaM: 16, estado: "Adulto", fechaRegistro: "2026-11-21", observaciones: "Hojas erguidas con aspecto de pluma. Sin frutos al momento del registro.", identificadoPor: EQUIPO },
  },
  "PC-004": {
    este: -55, norte: 75,
    indicacion: "En el claro cultivado, junto a la cerca de alambre.",
    individuo: { alturaM: 11, estado: "Adulto con racimo", fechaRegistro: "2026-11-22", observaciones: "Planta cultivada. Tallo cubierto de anillos de espinas negras.", identificadoPor: EQUIPO },
  },
  "PC-005": {
    este: -10, norte: 95,
    indicacion: "Al final de la recta, a la izquierda; cuidado con las espinas, no tocar el tronco.",
    individuo: { alturaM: 12, estado: "Adulta", fechaRegistro: "2026-11-22", observaciones: "Espinas largas en tronco y hojas. Se recomienda mirar sin tocar.", identificadoPor: EQUIPO },
  },
  "PC-006": {
    este: 40, norte: 90,
    indicacion: "Bajando hacia la quebrada, entre los árboles del sotobosque.",
    individuo: { alturaM: 6, estado: "Adulta con hojas largas", fechaRegistro: "2026-11-23", observaciones: "Hojas de varios metros que casi tocan el suelo.", identificadoPor: EQUIPO },
  },
  "PC-007": {
    este: 80, norte: 60,
    indicacion: "En el cruce de dos senderos, frente a la banca de madera.",
    individuo: { alturaM: 20, estado: "Adulta", fechaRegistro: "2026-11-23", observaciones: "Tronco recto, abultado hacia la mitad, sobre raíces en forma de zancos.", identificadoPor: EQUIPO },
  },
  "PC-008": {
    este: 100, norte: 15,
    indicacion: "A pocos metros de la parada anterior, se reconoce por las raíces que parecen patas.",
    individuo: { alturaM: 15, estado: "Adulta", fechaRegistro: "2026-11-24", observaciones: "Raíces zanco con espinitas; el tronco queda levantado del suelo.", identificadoPor: EQUIPO },
  },
  "PC-009": {
    este: 90, norte: -35,
    indicacion: "En el área abierta del lado este, a la vista desde el sendero.",
    individuo: { alturaM: 10, estado: "Adulta", fechaRegistro: "2026-11-24", observaciones: "Hojas largas y erguidas; frutos grandes en racimo cuando fructifica.", identificadoPor: EQUIPO },
  },
  "PC-010": {
    este: 60, norte: -70,
    indicacion: "Bajo el dosel, a unos 5 metros del sendero, junto a un helecho grande.",
    individuo: { alturaM: 2, estado: "Grupo de tallos delgados", fechaRegistro: "2026-11-25", observaciones: "Palma pequeña de sotobosque; se mira desde el borde del sendero para no pisarla.", identificadoPor: EQUIPO },
  },
  "PC-012": {
    este: 20, norte: -95,
    indicacion: "De regreso hacia la entrada, a la izquierda del camino principal.",
    individuo: { alturaM: 8, estado: "Adulta", fechaRegistro: "2026-11-25", observaciones: "Tronco cubierto por las bases fibrosas de hojas viejas.", identificadoPor: EQUIPO },
  },
  // Segundos ejemplares de especies que ya están en el circuito: muestran que una especie puede
  // tener varios individuos, cada uno con su código, su lugar y sus datos.
  "PC-013": {
    este: -20, norte: -10,
    indicacion: "En el interior del circuito, junto a la caseta de información.",
    fotoDe: "PC-001",
    individuo: { alturaM: 11, estado: "Joven, aún sin frutos", fechaRegistro: "2026-11-26", observaciones: "Segundo aguaje del circuito: más joven y más bajo que el de la entrada.", identificadoPor: EQUIPO },
  },
  "PC-014": {
    este: 30, norte: 20,
    indicacion: "Al lado del vivero pequeño, frente al estanque.",
    fotoDe: "PC-002",
    individuo: { alturaM: 9, estado: "Joven", fechaRegistro: "2026-11-26", observaciones: "Segundo huasaí del circuito; sirve para comparar tamaños con el de la parada 3.", identificadoPor: EQUIPO },
  },
};

/** Lista de trabajo del piloto, en el orden del circuito. */
export const circuitoPiloto: Parada[] = [
  parada(1, "PC-001", "aguaje", [], "Mauritia flexuosa", "L.f.", {
    resumen:
      "Palmera alta de los aguajales, reconocible por su copa redonda y sus frutos cubiertos de escamas. En Iquitos el fruto se come, se prepara en bebidas y helados, y se vende en el mercado.",
    morfologia:
      "Palma solitaria que puede superar los 30 m. Tronco liso y grueso, hojas en forma de abanico muy grandes y frutos ovalados cubiertos de escamas rojizas, con la pulpa de color amarillo anaranjado.",
    habitat: "Bosques inundables y aguajales de la Amazonía, abundante en Loreto.",
    cultivo: "Se propaga por semilla fresca. Pide suelos húmedos o encharcados y germina con lentitud.",
    curiosidades:
      "Hay palmeras macho y hembra: solo las hembras dan fruto. Por eso en los aguajales se cuidan las hembras al cosechar.",
    usos: [
      uso("alimentario", "Fruto, palmito y bebidas.", "fruto"),
      uso("tradicional", "Fibras de la hoja joven para abanicos, canastos y soguilla.", "hoja"),
      uso("construccion", "Uso ocasional del tronco.", "tronco"),
    ],
    paises: ["Bolivia", "Brasil", "Colombia", "Ecuador", "Guayana Francesa", "Guyana", "Perú", "Surinam", "Trinidad y Tobago", "Venezuela"],
  }),
  parada(2, "PC-011", "aguajillo", [], "Mauritiella armata", "(Mart.) Burret", {
    resumen: "Palmera de zonas húmedas, útil para compararla con el aguaje en la misma visita.",
    morfologia:
      "Crece en grupos de varios tallos que alcanzan unos 15 m. Los tallos tienen espinas y las hojas son en abanico, más pequeñas que las del aguaje. Los frutos tienen escamas rojizas.",
    habitat: "Cerca de aguajales y zonas húmedas.",
    cultivo: "Se reproduce por semilla y por los brotes de su base. Necesita humedad constante.",
    curiosidades:
      "Se parece al aguaje a simple vista. La pista para distinguirlos es que el aguajillo crece en grupos de varios tallos y el aguaje en un solo tronco.",
    usos: [
      uso("alimentario", "Fruto comestible.", "fruto"),
      uso("construccion", "Uso menor y techos temporales.", "hoja"),
    ],
    paises: ["Bolivia", "Brasil", "Colombia", "Ecuador", "Guyana", "Perú", "Surinam", "Venezuela"],
  }),
  parada(3, "PC-002", "huasaí", ["chonta"], "Euterpe precatoria", "Mart.", {
    resumen: "Palmera de fruto y palmito presentes en el mercado de Iquitos. El nombre local más usado es huasaí.",
    morfologia:
      "Palma solitaria de tronco delgado, de hasta unos 20 m. Las hojas forman una copa en plumero y el tallo termina en un cilindro verde liso. Los frutos son pequeños, redondos y de color morado oscuro.",
    habitat: "Bosques de la región, de amplia presencia.",
    cultivo: "Se siembra por semilla fresca. Prefiere sombra parcial y suelo con buen drenaje.",
    curiosidades:
      "Del fruto se saca una bebida espesa y oscura muy apreciada. Al palmito se le llama también cogollo.",
    usos: [
      uso("alimentario", "Fruto y palmito.", "fruto"),
      uso("construccion", "Madera para paredes y cercos.", "tronco"),
    ],
    paises: ["Bolivia", "Brasil", "Colombia", "Ecuador", "Guayana Francesa", "Guyana", "Perú", "Surinam", "Trinidad y Tobago", "Venezuela"],
  }),
  parada(4, "PC-003", "ungurahui", ["unguragui", "hungurahui", "siname"], "Oenocarpus bataua", "Mart.", {
    resumen: "Palmera de bebida y aceite muy conocidos en Iquitos, llamada ungurahui.",
    morfologia:
      "Palma solitaria y robusta, de hasta 25 m. Las hojas son erguidas y sus segmentos salen en distintos planos, lo que le da un aspecto de pluma despeinada. Los frutos son ovalados y de color morado oscuro.",
    habitat: "Tierra firme y suelos húmedos.",
    cultivo: "Se propaga por semilla. Crece mejor con sol parcial y suelos bien drenados.",
    curiosidades:
      "El aceite que se extrae del fruto se compara por su calidad con el de oliva. Se vende en bebida en los mercados de la ciudad.",
    usos: [
      uso("alimentario", "Bebida del fruto y aceite.", "fruto"),
      uso("construccion", "Tronco y hojas usados en la vivienda.", "tronco"),
      uso("tradicional", "Fibras de la hoja.", "hoja"),
    ],
    paises: ["Bolivia", "Brasil", "Colombia", "Ecuador", "Guayana Francesa", "Guyana", "Panamá", "Perú", "Surinam", "Trinidad y Tobago", "Venezuela"],
  }),
  parada(5, "PC-004", "pijuayo", ["chunda"], "Bactris gasipaes", "Kunth", {
    resumen: "Palmera cultivada, fácil de reconocer en un vivero o una chacra. En Iquitos se llama pijuayo.",
    morfologia:
      "Palma de varios tallos que llega a unos 20 m. El tronco tiene anillos de espinas negras. Los frutos cuelgan en racimos pesados y cambian de verde a rojo, naranja o amarillo.",
    habitat: "Cultivada en comunidades y chacras.",
    cultivo: "Es la palma cultivada por excelencia: se siembra por semilla o por hijuelos y rinde bien a pleno sol.",
    curiosidades:
      "Se conoce solo en cultivo: las comunidades amazónicas la domesticaron hace mucho. El fruto no se come crudo, se cocina en agua con sal.",
    usos: [uso("alimentario", "Fruto cocido, chicha y palmito. El racimo se comercializa.", "fruto")],
    paises: ["Bolivia", "Brasil", "Colombia", "Costa Rica", "Ecuador", "El Salvador", "Guayana Francesa", "Honduras", "Nicaragua", "Panamá", "Perú", "Trinidad y Tobago", "Venezuela"],
  }),
  parada(6, "PC-005", "chambira", [], "Astrocaryum chambira", "Burret", {
    resumen: "Palmera espinosa cuyas fibras se trabajan en artesanía y se venden en la ciudad.",
    morfologia:
      "Palma espinosa de unos 20 m. Tronco y hojas llevan espinas largas y negras. Los frutos son grandes, ovalados y terminan en una punta.",
    habitat: "Restingas, bosque secundario y cercanías de poblados.",
    cultivo: "Se propaga por semilla; la germinación es lenta. Tolera sol parcial.",
    curiosidades:
      "La fibra de la hoja joven se hila a mano. Con ella se tejen bolsas, hamacas y cordeles, y es base de la artesanía de muchas comunidades.",
    usos: [
      uso("tradicional", "Fibras de la hoja joven para bolsas, hamacas y abanicos.", "hoja"),
      uso("alimentario", "Fruto y semilla comestibles.", "fruto"),
    ],
    paises: ["Brasil", "Colombia", "Ecuador", "Perú", "Venezuela"],
  }),
  parada(7, "PC-006", "yarina", ["tagua"], "Phytelephas tenuicaulis", "(Barfod) A.J.Hend.", {
    resumen: "Palmera cuya semilla, la tagua, se usa en artesanía. En Iquitos se llama yarina.",
    morfologia:
      "Palma de hojas pinnadas muy largas, de varios metros. Hay plantas macho y plantas hembra. Las hembras llevan frutos agrupados en una cabeza espinosa que guarda las semillas.",
    habitat: "Tierra firme de los alrededores de Iquitos.",
    cultivo: "Se propaga por semilla. Pide sombra y suelos ricos y húmedos.",
    curiosidades:
      "La semilla madura es muy dura y blanca, y se llama marfil vegetal: se talla como el marfil para hacer botones y figuras.",
    usos: [
      uso("construccion", "Hojas usadas para techar.", "hoja"),
      uso("tradicional", "Semilla para artesanía.", "semilla"),
      uso("alimentario", "Palmito ocasional.", "palmito"),
    ],
    paises: ["Bolivia", "Colombia", "Ecuador", "Perú"],
  }),
  parada(8, "PC-007", "huacrapona", ["pona"], "Iriartea deltoidea", "Ruiz & Pav.", {
    resumen: "Palmera de tronco usado en pisos y paredes. En Iquitos se llama huacrapona o pona.",
    morfologia:
      "Palma solitaria de hasta 25 m, con el tronco abultado hacia la mitad. Se apoya en un haz de raíces zanco. Las hojas son pinnadas y sus segmentos tienen forma de abanico irregular.",
    habitat: "Bosque de tierra firme.",
    cultivo: "Se propaga por semilla; crece con sombra al inicio y luz después. Su crecimiento es rápido.",
    curiosidades:
      "La madera del tronco se abre en tiras duras y se usa para pisos y paredes de casas rurales; es la pona que se ve en muchas viviendas.",
    usos: [
      uso("construccion", "Madera para pisos y paredes.", "tronco"),
      uso("alimentario", "Palmito ocasional.", "palmito"),
    ],
    paises: ["Bolivia", "Brasil", "Colombia", "Costa Rica", "Ecuador", "Nicaragua", "Panamá", "Perú", "Venezuela"],
  }),
  parada(9, "PC-008", "cashapona", [], "Socratea exorrhiza", "(Mart.) H.Wendl.", {
    resumen: "Palmera de raíces zanco, útil como parada para explicar cómo se afirma en el suelo.",
    morfologia:
      "Palma de tronco delgado, de hasta 20 m, sostenida por raíces zanco con espinitas que la levantan del suelo. Termina en un cilindro verde y las hojas tienen segmentos en abanico.",
    habitat: "Bosques de tierra firme y de inundación estacional.",
    cultivo: "Se propaga por semilla. Necesita sombra y humedad.",
    curiosidades:
      "Se cuenta que la palma \"camina\" porque emite raíces nuevas y deja morir las viejas. Es un cuento popular: en realidad solo se afirma sobre ellas.",
    usos: [uso("construccion", "Madera para pisos y paredes.", "tronco")],
    paises: ["Bolivia", "Brasil", "Colombia", "Costa Rica", "Ecuador", "Guayana Francesa", "Guyana", "Nicaragua", "Panamá", "Perú", "Surinam", "Venezuela"],
  }),
  parada(10, "PC-009", "shapaja", [], "Attalea phalerata", "Mart. ex Spreng.", {
    resumen: "Palmera de hojas muy usadas para techar. En Iquitos el nombre shapaja se aplica a varias Attalea.",
    morfologia:
      "Palma de hojas pinnadas largas y erguidas, de hasta 10 m. Los frutos son grandes, crecen en racimos y tienen una cáscara interna muy dura.",
    habitat: "Bosques y áreas abiertas.",
    cultivo: "Se propaga por semilla. Soporta sol directo y suelos variados.",
    curiosidades:
      "Las hojas se trenzan para techar casas. Un techo de hoja de shapaja puede durar varios años si se arma bien.",
    usos: [
      uso("construccion", "Hojas para techo.", "hoja"),
      uso("alimentario", "Fruto y semilla comestibles.", "fruto"),
      uso("tradicional", "Artesanía menor de la hoja.", "hoja"),
    ],
    paises: ["Bolivia", "Brasil", "Paraguay", "Perú"],
  }),
  parada(11, "PC-010", "irapay", [], "Lepidocaryum tenue", "Mart.", {
    resumen: "Palmera de sotobosque. Con su hoja se arman las crisnejas de los techos en Iquitos.",
    morfologia:
      "Palma pequeña de sotobosque, de tallos delgados que crecen en grupo hasta unos 3 m. Las hojas son en abanico y están divididas en segmentos angostos.",
    habitat: "Sotobosque.",
    cultivo: "Se propaga por semilla y por brotes. Necesita sombra y humedad.",
    curiosidades:
      "Es una de las palmas de techar más apreciadas de la zona: las hojas se doblan sobre un palo para armar las crisnejas.",
    usos: [uso("construccion", "Hojas para techar, en crisnejas.", "hoja")],
    paises: ["Brasil", "Colombia", "Guyana", "Perú", "Venezuela"],
  }),
  parada(12, "PC-012", "piassaba", [], "Aphandra natalia", "(Balslev & A.J.Hend.) Barfod", {
    resumen: "Palmera de fibra distinta de la chambira. Muestra que fibra de palma no es una sola especie.",
    morfologia:
      "Palma de hasta unos 15 m con el tronco cubierto por las fibras de las bases de hojas viejas. Las hojas son pinnadas y erguidas.",
    habitat: "Bosques de la región.",
    cultivo: "Se propaga por semilla. Crece con sombra parcial y suelo húmedo.",
    curiosidades:
      "La fibra de la base de la hoja, llamada piassaba, es dura y se usa para escobas y cuerdas. Tiene uso comercial en la región.",
    usos: [uso("tradicional", "Fibra de la base de la hoja, para escobas y cordelería, con uso comercial.", "hoja")],
    paises: ["Brasil", "Ecuador", "Perú"],
  }),
  parada(13, "PC-013", "aguaje", [], "Mauritia flexuosa", "L.f.", {
    resumen:
      "Palmera alta de los aguajales, reconocible por su copa redonda y sus frutos cubiertos de escamas. En Iquitos el fruto se come, se prepara en bebidas y helados, y se vende en el mercado.",
    morfologia:
      "Palma solitaria que puede superar los 30 m. Tronco liso y grueso, hojas en forma de abanico muy grandes y frutos ovalados cubiertos de escamas rojizas, con la pulpa de color amarillo anaranjado.",
    habitat: "Bosques inundables y aguajales de la Amazonía, abundante en Loreto.",
    cultivo: "Se propaga por semilla fresca. Pide suelos húmedos o encharcados y germina con lentitud.",
    curiosidades:
      "Hay palmeras macho y hembra: solo las hembras dan fruto. Por eso en los aguajales se cuidan las hembras al cosechar.",
    usos: [
      uso("alimentario", "Fruto, palmito y bebidas.", "fruto"),
      uso("tradicional", "Fibras de la hoja joven para abanicos, canastos y soguilla.", "hoja"),
      uso("construccion", "Uso ocasional del tronco.", "tronco"),
    ],
    paises: ["Bolivia", "Brasil", "Colombia", "Ecuador", "Guayana Francesa", "Guyana", "Perú", "Surinam", "Trinidad y Tobago", "Venezuela"],
  }),
  parada(14, "PC-014", "huasaí", ["chonta"], "Euterpe precatoria", "Mart.", {
    resumen: "Palmera de fruto y palmito presentes en el mercado de Iquitos. El nombre local más usado es huasaí.",
    morfologia:
      "Palma solitaria de tronco delgado, de hasta unos 20 m. Las hojas forman una copa en plumero y el tallo termina en un cilindro verde liso. Los frutos son pequeños, redondos y de color morado oscuro.",
    habitat: "Bosques de la región, de amplia presencia.",
    cultivo: "Se siembra por semilla fresca. Prefiere sombra parcial y suelo con buen drenaje.",
    curiosidades:
      "Del fruto se saca una bebida espesa y oscura muy apreciada. Al palmito se le llama también cogollo.",
    usos: [
      uso("alimentario", "Fruto y palmito.", "fruto"),
      uso("construccion", "Madera para paredes y cercos.", "tronco"),
    ],
    paises: ["Bolivia", "Brasil", "Colombia", "Ecuador", "Guayana Francesa", "Guyana", "Perú", "Surinam", "Trinidad y Tobago", "Venezuela"],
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
  const sitio = SITIOS[codigo];
  return {
    orden,
    codigo,
    nombreComun,
    otrosNombres,
    nombreCientifico,
    indicacion: sitio.indicacion,
    ...posicion(sitio.este, sitio.norte),
    coordenadaPlaceholder: true,
    ejemplo: true,
    individuo: sitio.individuo,
    ficha: {
      autoridad,
      familia: "Arecaceae",
      distribucionFuente: FUENTE_DISTRIBUCION,
      conservacion: CONSERVACION_EJEMPLO,
      ...datos,
      foto: fotoDe(sitio.fotoDe ?? codigo),
    },
  };
}
