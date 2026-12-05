# PALMCON

Aplicación web del circuito piloto: fichas de palmeras, mapa y códigos QR, sin instalación.

El inicio explica cómo recorrer el circuito. Comenzar abre las paradas en orden, Especies permite buscar por nombre si el QR no se lee, y cada código abre su ficha. El mapa muestra un pin por parada (visitada o pendiente) y la ubicación de quien recorre, la encuesta mide la satisfacción y los QR salen de `/admin/qr`. El equipo edita las fichas y revisa los resultados en `/admin`, con usuario y clave. Las fichas publicadas salen de la base del servidor; si el servidor no responde, la app muestra la última copia guardada en el teléfono o el borrador que trae.

## Requisitos

- Node.js 22.18 o superior (el servidor usa `node:sqlite` y ejecuta TypeScript sin compilar)

## Entorno local

```bash
npm install
npm run servidor   # API y base SQLite en http://127.0.0.1:8787
npm run dev        # web en http://localhost:5173 (reenvía /api al servidor)
```

Sin el servidor la web también funciona: usa el borrador que trae la app y deja las encuestas en la cola del teléfono.

`.env` tiene las variables públicas. Lo que sea secreto va en `.env.local`, que no se versiona. Plantillas: `.env.example` y `.env.piloto.example`.

## Entorno piloto

```bash
cp .env.piloto.example .env.piloto
npm run dev:piloto
```

`.env.piloto` no se versiona. El dominio de las placas se define solo con `VITE_PUBLIC_BASE_URL`. Cambiarlo más adelante no cambia los códigos `PC-001`, `PC-002`, etc.: se regeneran los QR con la nueva base.

`npm run build:piloto` genera el sitio con esas variables.

## Direcciones reservadas

| Ruta | Uso |
|---|---|
| `/` | Inicio y los tres pasos del recorrido |
| `/mapa` | Mapa del circuito |
| `/especies` | Lista con fotos y búsqueda |
| `/i/PC-001` | Ficha del individuo. Es la URL del QR: el visitante la abre con la cámara normal del teléfono |
| `/encuesta` | Satisfacción del piloto |
| `/admin` | Equipo de contenido y sistemas (pide usuario y clave) |
| `/admin/fichas` | Crear, editar, revisar y publicar fichas; orden de las paradas |
| `/admin/usuarios` | Usuarios y roles (solo administrador) |
| `/admin/qr` | Placas con QR para imprimir (PNG y PDF); desde `/admin` y desde cada parada hay un enlace «Placa QR» |
| `/admin/resultados` | Indicadores del piloto y descarga de datos |

**Fotos.** Las pantallas están pensadas para fotografías: la ficha, la lista y el mapa las muestran grandes. Las fotos de las 12 especies están en `public/fotos/` (`pc-NNN.jpg` y `pc-NNN-p.jpg`, la pequeña) y sus datos, con autor, licencia y enlace de origen, en `src/data/fotos.json`; todas son de Wikimedia Commons con licencia CC BY o CC BY-SA, y la ficha muestra el crédito. Para cambiar una foto: `python scripts/poner-foto.py PC-005 ruta/foto.jpg --autor "…" --licencia "…" --origen "…"` (prepara los dos tamaños y actualiza `fotos.json`; hace falta Pillow) y luego `npm run db:semilla` y `npm run db:reponer`. Si una ficha no tiene foto (o no carga) se ve un dibujo de reserva, que no es la planta real. La imagen del inicio es `public/img/inicio.jpg`. Tipografías: Plus Jakarta Sans y Cormorant Garamond cursiva (paquetes `@fontsource`, sin pedir nada a internet).

La dirección de un QR se arma así: `{VITE_PUBLIC_BASE_URL}/i/{código}`.

## Datos y servidor

Un solo proceso de Node (`server/index.mjs`, sin dependencias) entrega la web compilada y la API. La base es un archivo SQLite (`server/datos/palmcon.sqlite`): respaldar es copiar el archivo. Elegimos SQLite porque el piloto lo escribe una sola máquina y no necesita instalar ni mantener otro servicio en el servidor.

| Ruta de la API | Qué hace |
|---|---|
| `GET /api/circuito` | Paradas publicadas con su ficha (con `ETag`) |
| `POST /api/encuestas` | Guarda una encuesta; la misma sesión cuenta una sola vez |
| `POST /api/eventos` | Guarda un escaneo o una vista del mapa, solo con la sesión anónima |
| `GET /api/salud` | Responde `{"ok":true}` si la base está viva |
| `GET /api/admin/resumen` | Resultados (promedio, comentarios, escaneos, recorridos completos). Pide `Authorization: Bearer` con un token de sesión o `ADMIN_TOKEN` |
| `GET /api/admin/exportar?tabla=encuestas\|eventos\|paradas&formato=csv\|json` | Descarga de datos, con la misma clave |

Hay 14 paradas (14 ejemplares de 12 especies de los alrededores de Iquitos; el aguaje y el huasaí tienen dos ejemplares cada uno). Su contenido sale de `src/data/circuitoPiloto.ts`. `npm run db:semilla` lo escribe en `server/semilla.json` y `npm run db:reponer` lo carga en la base sin tocar encuestas ni eventos. La distribución salió de Plants of the World Online el 2026-12-05 (`datos/powo/`).

**Datos de ejemplo.** Todavía no hay información validada del arboreto. Cada parada lleva `ejemplo: true` (la ficha pública no muestra ningún aviso). Los datos del ejemplar (estado, altura, fecha de registro, dónde está, observaciones, quién lo identificó y si está verificado) están en `individuo` y se muestran en la sección «Este ejemplar» de `/i/PC-xxx`; son inventados para probar el recorrido completo. Las posiciones están repartidas en un círculo de unos 30 m alrededor del punto del arboreto de la Facultad de Ciencias Forestales (`-3.833388, -73.374282`, `ARBORETUM` en `circuitoPiloto.ts`) y están marcadas como referencia, no como GPS de cada palmera. Al tener datos reales se cambian en ese archivo, se quita `ejemplo` y se corre `npm run db:semilla` y luego `npm run db:reponer`.

**Acceso y edición del equipo.** Todo `/admin` pide usuario y clave. Hay dos roles: *editor* (edita y manda a revisión) y *administrador* (además publica, borra, exporta datos y maneja usuarios en `/admin/usuarios`). Con la base sin usuarios, el servidor crea `admin` con la clave de `ADMIN_TOKEN`. En `/admin/fichas` se crean y editan fichas (textos, usos, distribución, datos del ejemplar, quién y con qué fuente identificó la especie), se ordenan las paradas, se sube foto propia (se reduce en el navegador) y se fija la posición tocando el mapa, arrastrando el pin o con el GPS del teléfono. Flujo: borrador → en revisión → publicada; solo las publicadas las ve el público. `npm run db:reponer` ya no pisa las fichas editadas desde la web ni cambia el orden de las paradas existentes. El código de una parada borrada no se reutiliza ni la semilla la vuelve a crear. Pruebas del servidor: `npm test`.

**Resultados del piloto.** `/admin/resultados` muestra los indicadores que prometimos medir —ejemplares documentados, personas que usan el recorrido, recorridos completos, satisfacción y aprendizaje percibido— y, para el administrador, descarga las encuestas, el uso y las paradas.

Resultados desde el servidor: `npm run db:resumen`. Respaldo: `node server/respaldo.mjs` (guarda las últimas 14 copias).

## PWA

El build de producción incluye el manifiesto y un service worker que guarda la aplicación (incluido el mapa), las teselas que el visitante llegó a ver y las fotos de las fichas que abrió. El circuito publicado se guarda además en el teléfono (`localStorage`): si el servidor no responde, o no hay red, se muestra esa copia con un aviso. La encuesta y los eventos anónimos quedan en una cola local y se envían al volver la señal.

El PDF de las placas no entra en la precarga: pesa 800 KB y solo lo usa administración.

El mapa usa por defecto las teselas públicas de OpenStreetMap, aptas para el piloto. Para producción con mucho tráfico, define `VITE_MAP_TILES_URL` con tu propio servidor de teselas (`https://…/{z}/{x}/{y}.png`).

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Desarrollo local (la API se levanta con `npm run servidor`) |
| `npm run dev:piloto` | Desarrollo con `.env.piloto` |
| `npm run build` | Compila el entorno local |
| `npm run build:piloto` | Compila el entorno piloto |
| `npm run servidor` | Sirve `dist/` y la API (puerto 8787) |
| `npm run db:semilla` | Escribe `server/semilla.json` desde el borrador del piloto |
| `npm run db:reponer` | Carga ese contenido en la base |
| `npm run db:resumen` | Muestra resultados de encuesta y uso |
