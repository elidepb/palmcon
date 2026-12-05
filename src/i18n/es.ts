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
    title: "Mapa del circuito",
    body: "Aquí vas a ver las paradas del circuito, cuáles ya visitaste y dónde estás. El mapa se conecta en la siguiente etapa.",
  },
  species: {
    title: "Especies",
    body: "Si el QR no se puede leer, vas a poder buscar la palmera por su nombre. La lista se habilita cuando las fichas estén cargadas.",
  },
  individual: {
    preparing: "Ficha en preparación",
    body: "La ficha de esta palmera todavía no está publicada. La dirección del QR ya queda reservada.",
    urlLabel: "Dirección de la placa",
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
