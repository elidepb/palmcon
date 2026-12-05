/** Diccionario de la interfaz. La app solo muestra estos textos. */
export const es = {
  appName: "PALMCON",
  nav: {
    primary: "Recorrido",
    skip: "Saltar al contenido",
    map: "Mapa",
    species: "Especies",
    survey: "Encuesta",
    admin: "Equipo",
  },
  home: {
    eyebrow: "Recorrido de palmeras",
    howTitle: "Cómo funciona",
    lead: "Escanea la placa de una palmera y conoce su nombre, su origen y sus usos. No hace falta instalar nada.",
    steps: [
      {
        title: "Busca la placa",
        body: "En el circuito, cada palmera tiene un código QR a la vista.",
      },
      {
        title: "Escanea",
        body: "Abre la cámara y apunta al código. La ficha se abre en el navegador.",
      },
      {
        title: "Lee la ficha",
        body: "Ahí están el nombre, las fotos, la distribución y los usos.",
      },
    ],
    start: "Comenzar",
    species: "Ver especies",
  },
  map: {
    title: "Recorrido",
    lead: "Estas son las paradas, en el orden del circuito.",
    mapLater: "El mapa con el punto de cada palmera llega en la siguiente etapa.",
    localNote: "Los textos son el borrador del piloto. El equipo los verifica antes de darlos por publicados.",
    of: "de",
    seen: "Vista",
    finish: "Ver el resumen",
    empty: "Todavía no hay paradas publicadas. Cuando una ficha se publique, aparece aquí.",
    loading: "Cargando el circuito.",
    error: "No se pudo leer el circuito.",
  },
  species: {
    title: "Especies",
    body: "Si el QR está dañado o no se lee al sol, busca la palmera por su nombre.",
    label: "Buscar por nombre",
    placeholder: "aguaje o Mauritia",
    emptyQuery: "Ninguna especie coincide con esa búsqueda.",
    empty: "Todavía no hay especies publicadas.",
    loading: "Cargando las especies.",
    error: "No se pudo leer el circuito.",
  },
  finish: {
    title: "Fin del recorrido",
    lead: "En este teléfono viste",
    of: "de",
    tail: "paradas.",
    none: "Todavía no abriste ninguna parada en este teléfono.",
    survey: "Ir a la encuesta",
    back: "Volver al recorrido",
  },
  individual: {
    unavailableTitle: "Esta ficha no está disponible",
    unavailableBody: "El código no está en el circuito o la ficha todavía no se ha publicado.",
    next: "Siguiente parada",
    end: "Terminar el recorrido",
    home: "Volver al inicio",
    species: "Buscar la especie",
  },
  ficha: {
    family: "Familia",
    distribution: "Distribución",
    morphology: "Morfología",
    habitat: "Hábitat",
    uses: "Usos",
    conservation: "Conservación",
    cultivation: "Cultivo",
    curiosities: "Curiosidades",
    map: "Ver en el mapa",
    categories: {
      alimentario: "Alimentario",
      tradicional: "Tradicional",
      construccion: "Construcción",
    },
  },
  survey: {
    title: "Encuesta",
    body: "Al terminar el recorrido vas a poder dejar una valoración corta, sin datos personales.",
  },
  admin: {
    title: "Administración",
    body: "Desde aquí el equipo va a cargar fichas, ordenar el circuito e imprimir los QR. El acceso con usuario llega en la siguiente etapa.",
    dataReady: "En este entorno la base de datos está configurada.",
    dataPending: "En este entorno la base de datos todavía no está conectada.",
  },
  notFound: {
    title: "No encontramos esta página",
    body: "El enlace no corresponde a una pantalla del recorrido.",
  },
  footer: {
    note: "Prototipo para el circuito piloto.",
  },
  manifest: {
    description: "Fichas de palmeras para recorrer un circuito.",
  },
} as const;

export type Dictionary = typeof es;
