# Recorrido 3D con modelos glTF — especificación y fases

**Rama:** `local/escaneo-3d` · **Base:** `main` (`643891d`) · **Fecha:** 2026-12-21  
**Origen:** alternativa B de `ALTERNATIVAS_ESCANEO_3D.md`  
**Fuera de las fases 0–9 del MVP.** No bloquea el circuito QR ni el mapa 2D.

---

## 1. Qué se construye

Una pantalla de PALMCON donde el visitante **recorre un ambiente 3D en el navegador**: suelo, sendero y palmeras colocadas a partir de modelos **glTF/GLB**. Tocar una palmera abre la ficha `/i/{código}` del circuito publicado.

No hay entrenamiento de modelo, no hay Gaussian splatting y no hay teselas 3D de Google. El aspecto lo dan los modelos y la escena que arma el código.

La interfaz pública sigue siendo solo PALMCON. Los textos salen de `src/i18n/es.ts`.

---

## 2. Fuera de alcance

- Captura en campo, fotogrametría, splat, GPU de escritorio.
- Elegir un rincón físico del vivero: la escena usa las paradas **ya publicadas** (código, nombre, posición si existe).
- Un quinto ítem en la barra inferior (en 360 px ya van cuatro más la marca).
- Guardar la escena en SQLite o precachearla en la PWA.
- Enviar la ubicación del teléfono al servidor.
- Nombrar Palmetum, UNAP u otra institución en pantalla.
- Modelar 12 especies distintas en la primera entrega: uno o dos modelos de palmera **reutilizados** (instancing) bastan. El nombre real va en la etiqueta, no en la malla.

---

## 3. Decisiones de implementación

| Tema | Decisión |
|---|---|
| Ruta | `/recorrido-3d` |
| Entrada | Tarjeta en el inicio y enlace en `/mapa`. La barra inferior no cambia |
| Stack 3D | `three` + `@react-three/fiber` + `@react-three/drei` (encaja con React 19 ya usado) |
| Formato | glTF binario (`.glb`), preferible con Draco |
| Dónde viven los modelos | `public/modelos/` (no en git si pesan de más: ver fase 2) |
| Créditos | `src/data/modelos.json`: archivo, autor, licencia, origen. La escena muestra un pie de créditos |
| Circuito | `useCircuito()` igual que el mapa: paradas publicadas, orden, vistas en `localStorage` |
| Colocación | Plano local en metros. Si la parada tiene `lat`/`lon`, se proyecta respecto al centro del conjunto. Si no, se reparte a lo largo de un sendero |
| Cámara (móvil) | Órbita táctil (arrastrar, pellizcar). Un botón «Caminar» activa desplazamiento por el suelo |
| Cámara (teclado) | Órbita con ratón; en modo caminar, WASD y clic para mirar |
| Carga | `lazy()` de la página, como `CircuitoMapa`. El canvas no se monta hasta entrar a la ruta |
| PWA | Los `.glb` no entran al precaché (`globPatterns` actuales no los incluyen; no ampliarlos). Runtime cache opcional, con tope de tamaño |
| Servidor | No cambia la API. CSP: los modelos salen de `'self'`. `worker-src 'self' blob:` ya cubre workers de Three/Draco |
| Aviso | Pie visible: la escena es una **ilustración**, no un escaneo del vivero |

---

## 4. Comportamiento

1. El visitante abre `/recorrido-3d`. Ve un estado de carga (textos de `es.ts`) y luego el canvas a pantalla útil (bajo el dock).
2. Puede orbitar el conjunto y, si elige caminar, moverse por el sendero. No sale del recinto (colisión simple con un rectángulo o con el suelo).
3. Cada parada publicada es un punto: modelo de palmera + etiqueta con nombre común y código. Las ya vistas usan el mismo criterio visual que el mapa (distinción “vista”).
4. Tocar la palmera o la etiqueta navega a `/i/{código}`. «Volver» del layout existente regresa.
5. Sin WebGL, o si el modelo no carga: mensaje en español y enlace al mapa 2D. La app no se cae.
6. `prefers-reduced-motion: reduce`: sin auto-rotación; la cámara queda fija o solo se mueve si el usuario arrastra.

Áreas de toque de etiquetas y botones: **48 px** o más. En 360 px de ancho el HUD no tapa el centro de la escena.

---

## 5. Archivos previstos (cuando se implemente)

```
src/pages/Recorrido3dPage.tsx      # ruta, título, fallback
src/components/escena3d/
  Escena.tsx                       # Canvas, luces, suelo, niebla
  Controles.tsx                    # órbita / caminar
  PalmeraInstanciada.tsx           # useGLTF + instancias
  Parada3d.tsx                     # marcador + enlace
src/lib/escena3d.ts                # lat/lon → metros en el plano
src/data/modelos.json              # créditos
public/modelos/*.glb
src/i18n/es.ts                     # clave nueva `recorrido3d`
src/App.tsx                        # ruta
src/pages/HomePage.tsx             # tarjeta de entrada
src/pages/MapPage.tsx              # enlace de texto
vite.config.ts                     # chunk 3D fuera del precaché, como jsPDF
```

No se toca `server/db.mjs` ni el esquema.

---

## 6. Modelos

- Un `.glb` de palmera (copa + tronco) y, si cabe, un segundo para variar (por ejemplo palmera baja).
- Suelo y sendero: geometría en código (plano + camino), no un GLB de paisaje.
- Licencia reutilizable en la web (CC-BY o similar). Autor y enlace en `modelos.json` y al pie de la pantalla.
- Objetivo de peso: **≤ 8 MB** el conjunto que se descarga al abrir la ruta (Draco + una palmera instanciada). Si un modelo libre pesa más, se recorta o se sustituye antes de publicarlo.
- Los modelos **no** representan la especie botánica exacta. El visitante lee el nombre en la etiqueta y en la ficha.

---

## 7. Rendimiento (celular)

- `dpr` máximo 1,5.
- Una geometría de palmera, muchas instancias (`InstancedMesh` o `Instances` de drei).
- Sombras apagadas por defecto en anchos &lt; 40 rem; se pueden encender en escritorio.
- No precargar Three en `/` ni en `/mapa`.
- Si el primer fotograma tarda, el estado de carga permanece; no hay pantalla negra.

---

## Fases de desarrollo

Cada fase cierra con algo que se abre en el navegador. No se pasa a la siguiente sin cumplir los criterios. Verificar en escritorio y en ~360 px.

### Fase 0 — Enchufe

**Objetivo.** La ruta existe, carga un canvas vacío y no rompe el resto de la PWA.

**Hacer.**

- Añadir `three`, `@react-three/fiber`, `@react-three/drei`.
- Ruta `/recorrido-3d` con `lazy()` y `Suspense`.
- Textos en `es.ts` (`title`, `lead`, `loading`, `noWebgl`, `backToMap`).
- Enlaces desde inicio (tarjeta) y desde el mapa. Dock sin cambios.
- `vite.config.ts`: ignorar el chunk 3D en el precaché (mismo criterio que jsPDF).

**Aceptación.**

- `npm run dev`: `/recorrido-3d` muestra un canvas (color de fondo del tema) y el título PALMCON.
- `/`, `/mapa` y `/i/PC-001` no descargan Three (comprobar en la red del navegador).
- Sin mención a Palmetum ni UNAP.
- `tsc --noEmit` pasa.

### Fase 1 — Cámara y recinto

**Objetivo.** Recorrer un espacio vacío con suelo, luz y límites.

**Hacer.**

- Suelo, sendero simple, luz hemisferio + sol, niebla suave con los verdes del tema (`--green`, `--bg`).
- Controles de órbita táctiles.
- Botón «Caminar» / «Orbitar» (textos en `es.ts`). En caminar: movimiento sobre el plano, cámara a altura de persona.
- Límite del recinto para no alejarse al infinito.
- HUD inferior: no invade el dock; botones ≥ 48 px.

**Aceptación.**

- En 360 px se orbita con el dedo y se pellizca el zoom.
- En escritorio se orbita con el ratón; en caminar, WASD mueve.
- Sin modelos todavía: se entiende que es un claro con un camino.

### Fase 2 — Modelos glTF

**Objetivo.** Ver palmeras repetidas a lo largo del sendero.

**Hacer.**

- Colocar un `.glb` en `public/modelos/` y `modelos.json` con autor, licencia y origen.
- Cargar con `useGLTF` (Draco si el archivo lo trae).
- Instanciar 8–14 palmeras a lo largo del camino (número fijo de demostración, aún sin circuito).
- Pie de créditos visible.
- Fallback si el `.glb` 404: geometría simple (tronco + copa) para no dejar el claro vacío.

**Aceptación.**

- Las palmeras se ven de pie, con escala creíble respecto a la cámara.
- El archivo de modelo no se precachea en el service worker.
- El pie cita autor y licencia.
- Si se borra el `.glb` a propósito, la escena sigue abriendo con el fallback.

### Fase 3 — Circuito publicado

**Objetivo.** Las palmeras **son** las paradas del piloto.

**Hacer.**

- Leer `useCircuito()`. Una instancia (o grupo) por parada publicada, en el orden del circuito.
- Proyección lat/lon → plano en `src/lib/escena3d.ts`. Sin posición: hueco en el sendero según `orden`.
- Etiqueta: nombre común + código. Estado «vista» alineado con `visitas.ts`.
- Clic / toque → `/i/{código}` (mismo `Link` / `navigate` que el mapa).
- Lista corta opcional bajo el canvas (nombres) para quien no acierte el toque 3D.

**Aceptación.**

- Con el circuito local o el servidor, hay tantas palmeras como paradas publicadas.
- Abrir una palmera llega a la ficha real. «Vista» coincide con el mapa.
- Circuito vacío: mensaje existente de “todavía no hay paradas” y enlace al inicio, sin canvas roto.
- Los códigos `PC-001`… no cambian.

### Fase 4 — Demo en el celular

**Objetivo.** Que se pueda mostrar en un Android de gama media sin tumbar el recorrido QR.

**Hacer.**

- Detectar WebGL; si falta, `t.recorrido3d.noWebgl` + enlace a `/mapa`.
- `dpr` tope, sombras solo en escritorio, `prefers-reduced-motion`.
- Estado de carga hasta el primer frame con modelo (o fallback).
- Aviso de ilustración en el lead.
- Comprobar que el build (`npm run build`) no mete el GLB en el precaché y que el chunk 3D no entra en la home.

**Aceptación.**

- En ~360 px: órbita usable, etiquetas legibles, toques 48 px, sin solaparse con el dock.
- Home y ficha siguen igual de rápidas que antes de la fase 0.
- Sin WebGL, la página explica y no queda en blanco.

---

## 8. Criterio de “listo para mostrar”

El extra se puede enseñar cuando las fases **0–4** cumplen aceptación: el visitante entra desde el inicio, recorre el claro, toca una palmera y lee la ficha. El mapa 2D y los QR no dependen de esta ruta.

Si el tiempo no alcanza, el corte útil es **fase 2** (escena con modelos y créditos) aunque las palmeras aún no estén ligadas al circuito. No se publica un canvas vacío (solo fase 0) como extra de demostración.
