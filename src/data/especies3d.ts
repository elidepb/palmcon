/**
 * Specs de boceto 3D por especie del circuito.
 * No son modelos botánicos a escala: son siluetas low-poly para distinguir
 * cada palmera a ojo en el recinto. Las medidas reales van en comentarios;
 * los campos numéricos son relativos a la altura visual de la malla.
 *
 * Fuentes: Henderson et al. 1995; Palmpedia/Palmweb; Balslev et al. 2008;
 * Barfod 1991; artículos citados en cada entrada.
 */

export type TipoHoja = "abanico" | "pinnada" | "pinnada-plumosa" | "pinnada-praemorsa";
export type Habito = "solitaria" | "cespitosa";
export type EstiloFruto = "racimo" | "cabeza" | "cortina";

export type SpecEspecie3d = {
  clave: string;
  /** Qué se debe reconocer a ~20 m. */
  silueta: string;
  habito: Habito;
  /** Tallos visibles si es cespitosa. */
  tallos: number;
  /** Altura de campo típica usada si el ejemplar no trae `alturaM`. */
  alturaRefM: number;
  pisoVisual?: number;
  techoVisual?: number;
  etiquetaRel: number;
  tronco: {
    /** Fracción de la altura visual que es fuste (sin copa). */
    altoRel: number;
    radioRel: number;
    color: string;
    forma: "cilindro" | "abultada";
    abultamiento?: number;
    colorCapitel?: string;
    capitelRel?: number;
    espinas?: { largoRel: number; anillos: number; porAnillo: number; color: string };
    fibras?: { largoRel: number; mechones: number; color: string };
    basesPersistentes?: boolean;
  };
  hojas: {
    tipo: TipoHoja;
    cantidad: number;
    largoRel: number;
    anchoRel: number;
    /** 0 = tiesas; 1 = muy péndulas. */
    inclinacion: number;
    color: string;
    colorReverso?: string;
    segmentos: number;
  };
  zancos?: {
    cantidad: number;
    altoRel: number;
    radioRel: number;
    color: string;
    abierto: boolean;
    espinas?: boolean;
    colorJoven?: string;
  };
  fruto?: {
    color: string;
    estilo: EstiloFruto;
  };
};

export const ESPECIE_GENERICA: SpecEspecie3d = {
  clave: "generica",
  silueta: "Palmera pinnada simple, sin rasgos de especie.",
  habito: "solitaria",
  tallos: 1,
  alturaRefM: 12,
  etiquetaRel: 0.68,
  tronco: { altoRel: 0.58, radioRel: 0.028, color: "#6b5340", forma: "cilindro" },
  hojas: {
    tipo: "pinnada",
    cantidad: 8,
    largoRel: 0.48,
    anchoRel: 0.22,
    inclinacion: 0.45,
    color: "#2d6a4f",
    segmentos: 8,
  },
};

export const ESPECIES_3D: Record<string, SpecEspecie3d> = {
  "mauritia flexuosa": {
    clave: "mauritia flexuosa",
    silueta: "Columna lisa alta y copa de abanico globosa, sin capitel.",
    // 15–35 m, fuste 30–60 cm, 8–25 hojas costapalmadas, fruto con escamas rojizas.
    habito: "solitaria",
    tallos: 1,
    alturaRefM: 22,
    techoVisual: 7.8,
    etiquetaRel: 0.72,
    tronco: { altoRel: 0.62, radioRel: 0.042, color: "#8a8174", forma: "cilindro" },
    hojas: {
      tipo: "abanico",
      cantidad: 14,
      largoRel: 0.42,
      anchoRel: 0.28,
      inclinacion: 0.35,
      color: "#2f7a48",
      colorReverso: "#6a9a62",
      segmentos: 7,
    },
    fruto: { color: "#a33a22", estilo: "cortina" },
  },
  "mauritiella armata": {
    clave: "mauritiella armata",
    silueta: "Mata de abanicos más bajos; fustes delgados y base erizada.",
    // Cespitosa, 5–10 m típico, fuste 8–25 cm, costapalmada, espinas basales.
    habito: "cespitosa",
    tallos: 4,
    alturaRefM: 9,
    etiquetaRel: 0.7,
    tronco: {
      altoRel: 0.55,
      radioRel: 0.022,
      color: "#c9c2b4",
      forma: "cilindro",
      espinas: { largoRel: 0.035, anillos: 3, porAnillo: 6, color: "#3a3028" },
    },
    hojas: {
      tipo: "abanico",
      cantidad: 10,
      largoRel: 0.34,
      anchoRel: 0.22,
      inclinacion: 0.4,
      color: "#267044",
      colorReverso: "#d5e4d0",
      segmentos: 6,
    },
    fruto: { color: "#b85a32", estilo: "racimo" },
  },
  "euterpe precatoria": {
    clave: "euterpe precatoria",
    silueta: "Fuste fino, capitel verde y pinnas lloronas.",
    // 8–20 m, 4–23 cm, crownshaft 0,5–1,6 m, pinnas péndulas, zancos bajos rojos.
    habito: "solitaria",
    tallos: 1,
    alturaRefM: 16,
    etiquetaRel: 0.78,
    tronco: {
      altoRel: 0.64,
      radioRel: 0.016,
      color: "#c6c2b4",
      forma: "cilindro",
      colorCapitel: "#c4c24a",
      capitelRel: 0.12,
    },
    hojas: {
      tipo: "pinnada",
      cantidad: 12,
      largoRel: 0.42,
      anchoRel: 0.2,
      inclinacion: 0.82,
      color: "#1f6b42",
      segmentos: 10,
    },
    zancos: {
      cantidad: 7,
      altoRel: 0.08,
      radioRel: 0.012,
      color: "#6a4030",
      abierto: true,
      colorJoven: "#b23a2a",
    },
    fruto: { color: "#3b1d4a", estilo: "racimo" },
  },
  "oenocarpus bataua": {
    clave: "oenocarpus bataua",
    silueta: "Copa en embudo de hojas muy largas y erectas, sin capitel.",
    // 10–25 m, 15–45 cm, hojas hasta 8–10 m, inflorescencia en cola de caballo.
    habito: "solitaria",
    tallos: 1,
    alturaRefM: 18,
    etiquetaRel: 0.8,
    tronco: {
      altoRel: 0.48,
      radioRel: 0.034,
      color: "#6e675c",
      forma: "cilindro",
      fibras: { largoRel: 0.08, mechones: 8, color: "#2a2420" },
    },
    hojas: {
      tipo: "pinnada",
      cantidad: 11,
      largoRel: 0.62,
      anchoRel: 0.22,
      inclinacion: 0.18,
      color: "#3a7a52",
      colorReverso: "#c5d4c0",
      segmentos: 11,
    },
    fruto: { color: "#2c1838", estilo: "racimo" },
  },
  "bactris gasipaes": {
    clave: "bactris gasipaes",
    silueta: "Macolla de fustes con anillos de espinas negras y copa plumosa.",
    // Cespitosa 1–15 tallos, 6–18 m, internodos con espinas negras, fruto naranja.
    habito: "cespitosa",
    tallos: 4,
    alturaRefM: 12,
    etiquetaRel: 0.7,
    tronco: {
      altoRel: 0.58,
      radioRel: 0.024,
      color: "#5c4636",
      forma: "cilindro",
      espinas: { largoRel: 0.04, anillos: 5, porAnillo: 7, color: "#1a1410" },
    },
    hojas: {
      tipo: "pinnada-plumosa",
      cantidad: 10,
      largoRel: 0.42,
      anchoRel: 0.22,
      inclinacion: 0.5,
      color: "#2a6e44",
      segmentos: 9,
    },
    fruto: { color: "#e07020", estilo: "racimo" },
  },
  "astrocaryum chambira": {
    clave: "astrocaryum chambira",
    silueta: "Un fuste negro-espinoso y copa tiesa en embudo.",
    // Solitaria 15–22 m, diá. 19–40 cm, espinas negras hasta 20 cm, hojas erectas 5–10 m.
    habito: "solitaria",
    tallos: 1,
    alturaRefM: 18,
    etiquetaRel: 0.78,
    tronco: {
      altoRel: 0.55,
      radioRel: 0.036,
      color: "#2e2824",
      forma: "cilindro",
      espinas: { largoRel: 0.07, anillos: 6, porAnillo: 8, color: "#11100e" },
    },
    hojas: {
      tipo: "pinnada-plumosa",
      cantidad: 10,
      largoRel: 0.52,
      anchoRel: 0.22,
      inclinacion: 0.12,
      color: "#1e5c38",
      colorReverso: "#d8e2d4",
      segmentos: 10,
    },
    fruto: { color: "#c4a032", estilo: "racimo" },
  },
  "phytelephas tenuicaulis": {
    clave: "phytelephas tenuicaulis",
    silueta: "Varios fustes bajos, copa plana y cabezas de fruto bajo las hojas.",
    // Cespitosa, hasta ~7 m, fuste 8–10 cm, pinnas en un plano, infrutescencia globosa.
    habito: "cespitosa",
    tallos: 3,
    alturaRefM: 6,
    pisoVisual: 2.1,
    etiquetaRel: 0.62,
    tronco: {
      altoRel: 0.32,
      radioRel: 0.03,
      color: "#3a332e",
      forma: "cilindro",
      fibras: { largoRel: 0.1, mechones: 6, color: "#6a5040" },
    },
    hojas: {
      tipo: "pinnada",
      cantidad: 8,
      largoRel: 0.7,
      anchoRel: 0.24,
      inclinacion: 0.28,
      color: "#2c6a40",
      segmentos: 9,
    },
    fruto: { color: "#6b4a32", estilo: "cabeza" },
  },
  "iriartea deltoidea": {
    clave: "iriartea deltoidea",
    silueta: "Barriga en el fuste, cono cerrado de zancos y copa plumosa corta.",
    // 15–25 m, hinchazón media, 4–7 hojas praemorsas, zancos densos 1–2 m.
    habito: "solitaria",
    tallos: 1,
    alturaRefM: 20,
    techoVisual: 7.8,
    etiquetaRel: 0.82,
    tronco: {
      altoRel: 0.58,
      radioRel: 0.028,
      color: "#8a8880",
      forma: "abultada",
      abultamiento: 1.85,
      colorCapitel: "#8aa868",
      capitelRel: 0.1,
    },
    hojas: {
      tipo: "pinnada-praemorsa",
      cantidad: 8,
      largoRel: 0.36,
      anchoRel: 0.26,
      inclinacion: 0.4,
      color: "#2a6844",
      segmentos: 7,
    },
    zancos: {
      cantidad: 12,
      altoRel: 0.16,
      radioRel: 0.018,
      color: "#2a2420",
      abierto: false,
      espinas: true,
    },
    fruto: { color: "#1a1a28", estilo: "racimo" },
  },
  "socratea exorrhiza": {
    clave: "socratea exorrhiza",
    silueta: "Zancos pocos y largos, fuste flaco y copa aireada.",
    // 10–20 m, 10–20 cm, cono abierto de zancos con espinas, capitel verde.
    habito: "solitaria",
    tallos: 1,
    alturaRefM: 16,
    etiquetaRel: 0.84,
    tronco: {
      altoRel: 0.52,
      radioRel: 0.018,
      color: "#9a9890",
      forma: "cilindro",
      colorCapitel: "#5a8a40",
      capitelRel: 0.11,
    },
    hojas: {
      tipo: "pinnada-praemorsa",
      cantidad: 8,
      largoRel: 0.36,
      anchoRel: 0.24,
      inclinacion: 0.48,
      color: "#31704a",
      segmentos: 6,
    },
    zancos: {
      cantidad: 10,
      altoRel: 0.34,
      radioRel: 0.03,
      color: "#4a5840",
      abierto: true,
      espinas: true,
    },
    fruto: { color: "#c8b050", estilo: "racimo" },
  },
  "attalea phalerata": {
    clave: "attalea phalerata",
    silueta: "Tronco bajo y gordo con enorme copa plumosa en shuttlecock.",
    // A menudo <4–7 m de fuste, 30–40 cm, hasta 30 hojas erectas 2–3 m+.
    habito: "solitaria",
    tallos: 1,
    alturaRefM: 8,
    pisoVisual: 3.4,
    etiquetaRel: 0.58,
    tronco: {
      altoRel: 0.22,
      radioRel: 0.07,
      color: "#5a4a3a",
      forma: "cilindro",
      basesPersistentes: true,
    },
    hojas: {
      tipo: "pinnada-plumosa",
      cantidad: 14,
      largoRel: 0.78,
      anchoRel: 0.26,
      inclinacion: 0.08,
      color: "#3a7a48",
      segmentos: 12,
    },
    fruto: { color: "#e0a020", estilo: "racimo" },
  },
  "lepidocaryum tenue": {
    clave: "lepidocaryum tenue",
    silueta: "Mini-abanicos coloniales de sotobosque, nunca de dosel.",
    // 1–4 m, tallos 1,5–3 cm, costapalmada partida, colonias por rizoma.
    habito: "cespitosa",
    tallos: 6,
    alturaRefM: 2.4,
    pisoVisual: 1.45,
    techoVisual: 2.2,
    etiquetaRel: 0.9,
    tronco: { altoRel: 0.38, radioRel: 0.014, color: "#4a4038", forma: "cilindro" },
    hojas: {
      tipo: "abanico",
      cantidad: 7,
      largoRel: 0.48,
      anchoRel: 0.2,
      inclinacion: 0.3,
      color: "#3d7a4a",
      segmentos: 4,
    },
    fruto: { color: "#8a3a28", estilo: "racimo" },
  },
  "aphandra natalia": {
    clave: "aphandra natalia",
    silueta: "Barba de fibras pardas bajo la copa; hojas largas de canto.",
    // 5–10 m, 20–30 cm, fibras piassaba 3 m, hojas 6–8 m, un plano.
    habito: "solitaria",
    tallos: 1,
    alturaRefM: 9,
    etiquetaRel: 0.66,
    tronco: {
      altoRel: 0.42,
      radioRel: 0.04,
      color: "#6a5a48",
      forma: "cilindro",
      fibras: { largoRel: 0.38, mechones: 14, color: "#6b4a28" },
    },
    hojas: {
      tipo: "pinnada",
      cantidad: 10,
      largoRel: 0.68,
      anchoRel: 0.22,
      inclinacion: 0.22,
      color: "#2d6842",
      segmentos: 10,
    },
    fruto: { color: "#5a3a22", estilo: "cabeza" },
  },
};
