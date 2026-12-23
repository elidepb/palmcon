# Alternativas de implementación: recorrido 3D en la web

**Rama:** `local/escaneo-3d` · **Base:** `main` (`643891d`) · **Fecha:** 2026-12-21

**Qué se busca.** Un recorrido en un ambiente 3D **dentro de PALMCON**, con un resultado visual convincente en la página. El extra B habla de Gaussian splatting; aquí no se toma esa técnica como requisito. Importa lo que el visitante ve y puede recorrer en el navegador.

**Alcance de este texto.** Solo implementación de software: rutas, librerías, cómo se dibuja la escena y cómo se engancha a la PWA. No cubre captura en campo, qué rincón del vivero usar, permisos ni el plan de trabajo del piloto.

---

## 1. ¿Hace falta entrenar un modelo y una GPU?

**Para Gaussian splatting, sí.** Esa técnica no es un “efecto” que se active en React. El flujo es: muchas fotos → un programa de optimización (el “entrenamiento”) que corre en un PC con GPU durante minutos u horas → un archivo enorme de puntos (`.ply` / `.splat`) → el navegador solo lo pinta. El VPS de PALMCON no hace ese entrenamiento. Sin ese archivo previo, no hay splat que mostrar.

**No es la única forma de un recorrido 3D en la página.** Cualquier escena WebGL usa la GPU del teléfono para *dibujar*, igual que MapLibre. Eso no es entrenar un modelo. Se puede construir el ambiente en código, con modelos 3D ya hechos, o con teselas de un mapa 3D. Ahí no hay fase de entrenamiento.

| Camino | ¿Entrena un modelo? | ¿GPU de escritorio? | Qué corre en el celular |
|---|---|---|---|
| Gaussian splatting | Sí, antes de publicar | Sí, para generar el archivo | Visor WebGL del splat |
| Malla reconstruida (fotogrametría) | Reconstrucción, no “red”, pero sí proceso pesado | Casi siempre | Visor de `glTF` |
| Teselas 3D tipo Google Maps | No (las genera el proveedor) | No | Cesium / visor de tiles |
| Escena 3D escrita en código | No | No | Three.js / Babylon |
| Modelos 3D (palmeras, suelo) montados en código | No | No | Three.js + `glTF` |

---

## 2. Por qué el documento anterior hablaba de “zona”

En Gaussian splatting el archivo *es* un lugar fotografiado. Sin decidir qué se fotografió no hay qué servir. Si el 3D se **genera o se monta en software**, esa decisión de campo no entra en la implementación. Por eso aquí no se discute.

---

## 3. Alternativas de software

Criterio común: una ruta nueva (por ejemplo `/recorrido-3d`), textos en `src/i18n/es.ts`, carga diferida del visor (`import()`), y el service worker **no** precachea la escena. MapLibre se queda en `/mapa`. El servidor Node no procesa 3D: solo entrega estáticos o la app compilada. La UI pública no nombra Palmetum ni UNAP.

### A. Escena 3D generada en código

Three.js o **React Three Fiber**. Suelo, sendero, luz, niebla y palmeras hechas con geometría (instancing) o con un modelo repetido. El visitante camina (WASD / joystick táctil) o orbita. Tocar una palmera puede abrir `/i/PC-xxx`.

- **Visual.** Ilustrativo o semi-realista, según el modelado. No es una foto del vivero; se puede acercar a un “bosque de palmeras” creíble.
- **Software.** Todo vive en el repo: componentes, assets pequeños, sin pipeline externo.
- **A favor.** Encaja con “usar código para generar escenas”. Control total, peso bajo, no pide GPU de entrenamiento.
- **En contra.** El aspecto lo define el arte procedural; no es fotorrealismo de un escaneo.
- **Dependencias nuevas.** `three` y, si se quiere, `@react-three/fiber` + `@react-three/drei`.

### B. Escena 3D montada con modelos (glTF)

Igual que A, pero las palmeras, el suelo o un tramo de sendero son archivos `.glb` (Sketchfab/CC, o un modelo propio ya exportado). El código coloca, escala y recorre.

- **Visual.** Más “árbol de verdad” que un cilindro con un abanico de triángulos.
- **A favor.** Sigue siendo solo software + assets; un recorrido tipo juego ligero.
- **En contra.** Hay que elegir licencias y no inflar `public/` (un `.glb` de palmera suele ir de 1 a 15 MB si no se cuida).
- **Dependencias.** Las de A más el loader `GLTFLoader` (ya viene en `three`).

### C. Recorrido estilo visor 3D de Google Maps

Cámara inclinada, terreno, giro suave, sensación de “volar” sobre el lugar.

En software hay dos lecturas:

**C1. Mapa 3D con teselas de un proveedor** (CesiumJS + Google Photorealistic 3D Tiles, MapTiler 3D, similares).

- **Visual.** En ciudades con cobertura se parece a Google Maps 3D.
- **A favor.** Poco modelado propio.
- **En contra.** Hace falta clave de API, coste, ToS, y **cobertura**. Un arboreto en Iquitos casi seguro no tiene malla fotorrealista de Google. El CSP y la privacidad del spec (sin terceros) se complican. No es un paseo entre palmeras, es un globo/mapa.

**C2. La *interacción* de Google Maps (órbita, inclinación, arrastre) sobre la escena de A o B.**

- **Visual.** El de A/B, con controles familiares.
- **A favor.** Se programa con controles de cámara (`MapControls` / `PointerLockControls`); no depende de Google.
- **En contra.** No hereda el fotorrealismo de Maps.

Para PALMCON, C2 es implementación realista. C1 no aporta el vivero si el proveedor no lo tiene escaneado.

### D. Visor de Gaussian splatting (solo el visor)

Spark, SuperSplat o GaussianSplats3D cargan un `.splat` ya generado. PALMCON no entrena nada: sirve el archivo y pinta.

- **Visual.** El más fotorrealista *si* existe el archivo.
- **A favor.** Cumple el nombre de la tarea extra.
- **En contra.** Sin ese archivo no hay feature. Archivos pesados; hay que excluirlos del precaché. El software del repo es poco (un componente + un estático).
- **Dependencias.** El visor elegido (PlayCanvas Spark o un paquete Three de splats).

### E. Un `glTF` único a pantalla completa

Un solo archivo de escena (hecho fuera) y `<model-viewer>` o Three para orbitar. El software es un visor, no un generador.

- **Visual.** El de quien haya modelado o reconstruido esa escena.
- **A favor.** Poco código.
- **En contra.** El recorrido a pie hay que haberlo dejado *dentro* del modelo; si no, solo se gira alrededor. Sigue dependiendo de un asset que este documento no produce.

---

## 4. Comparación (solo lo que se programa)

| | Recorrido a pie en la página | Fotorrealismo | Código en PALMCON | Extra fuera del repo | Celular |
|---|---|---|---|---|---|
| **A. Escena en código** | Sí | Bajo / medio (estilizado) | Alto | No | Ligero |
| **B. Código + glTF** | Sí | Medio | Alto | Modelos con licencia | Medio |
| **C2. Controles tipo Maps sobre A/B** | Órbita o paseo | El de A/B | Medio | No | Ligero |
| **C1. Teselas Google/MapTiler** | Vuelo de mapa, no sendero | Alto donde hay cobertura | Medio | API, cuenta, red | Medio |
| **D. Visor splat** | Paseo limitado (órbita / walk del visor) | Alto | Bajo | Archivo entrenado con GPU | Pesado |
| **E. Un GLB de escena** | Según el modelo | Según el modelo | Bajo | El GLB | Medio |

---

## 5. Encaje mínimo en el código actual

Si se implementa cualquiera de A–E:

- Nueva ruta en `src/App.tsx` (hoy no hay nada 3D más allá del mapa 2D).
- Página nueva con `lazy()` como ya hace `/mapa` con `CircuitoMapa`.
- Enlace desde inicio o mapa; diccionario `es.ts`.
- `vite.config.ts`: el chunk 3D fuera del precaché (igual que jsPDF).
- CSP en `server/index.mjs`: el visor puede pedir `worker-src` o wasm; se abre lo mínimo.

No hace falta cambiar SQLite, fichas ni QR.

---

## 6. Lectura para PALMCON

El resultado que describes —**recorrido en un ambiente 3D en la web**— se implementa con **A o B**, con controles **C2** si se quiere la sensación de Maps. Eso no entrena un modelo y no exige GPU de escritorio.

Gaussian splatting (**D**) es otra línea: solo software de visor, y el visual depende de un archivo que no se genera en este repositorio.

C1 (Google Maps 3D de verdad) no es fiable para un vivero amazónico y mete un tercero.

Si el criterio es el **resultado visual en la página** y un paseo, A/B+C2 es el camino de software autónomo. D se añade después únicamente si alguien entrega un splat ya compactado.
