# PALMCON

Aplicación web del circuito piloto: fichas de palmeras, mapa y códigos QR, sin instalación.

El inicio explica cómo recorrer el circuito. Comenzar abre las paradas en orden, Especies permite buscar por nombre si el QR no se lee, y cada código abre su ficha. El mapa muestra un pin por parada (visitada o pendiente) y la ubicación de quien recorre, la encuesta mide la satisfacción y los QR salen de `/admin/qr`. El panel con usuarios (fase 5) y el tablero siguen pendientes. Sin una base conectada se muestra el borrador del piloto; con Supabase, solo las fichas publicadas.

## Requisitos

- Node.js 22 o superior

## Entorno local

```bash
npm install
npm run dev
```

Abre `http://localhost:5173`.

Las variables públicas están en `.env`. Si creas un proyecto en Supabase, copia la URL y la clave anónima a `.env.local` (no se versiona) y reinicia el servidor. La plantilla está en `.env.example`.

La app pública arranca aunque Supabase todavía no esté conectado. En Administración se indica si este entorno ya tiene base de datos.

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
| `/especies` | Lista y búsqueda |
| `/i/PC-001` | Ficha del individuo. Es la URL del QR |
| `/encuesta` | Satisfacción del piloto |
| `/admin` | Equipo de contenido y sistemas |
| `/admin/qr` | Placas con QR para imprimir (PNG y PDF) |

La dirección de un QR se arma así: `{VITE_PUBLIC_BASE_URL}/i/{código}`.

## Datos

El esquema y la semilla viven en `supabase/`. Hay 12 palmeras de los alrededores de Iquitos, todas en borrador. La distribución salió de Plants of the World Online el 2026-12-05. Las coordenadas son el centro de Iquitos en OpenStreetMap y están marcadas como referencia de desarrollo: no son el GPS de cada palmera.

```bash
npm run db:verificar
```

Eso levanta un Postgres desechable, aplica el esquema, repone la semilla dos veces y comprueba que un visitante anónimo no puede leer los borradores.

En el proyecto de Supabase, ejecuta las migraciones de `supabase/migrations/` en orden (`20261205120000_esquema_inicial.sql`, luego `20261205130000_encuestas_limites.sql`) y después `supabase/seed.sql`. Reponer la semilla borra fichas, individuos y el circuito. No borra los usuarios del equipo. La URL y la clave anónima van en `.env.local`, que no se versiona. No pongas la clave de servicio en esta app.

La semilla no publica ninguna ficha. Sin las claves de Supabase, el navegador muestra el borrador del piloto. Con la base conectada, el visitante solo ve lo que esté publicado.

## PWA

El build de producción incluye el manifiesto y un service worker que guarda la aplicación (incluido el mapa), las teselas que el visitante llegó a ver y las fotos de las fichas que abrió. El circuito publicado se guarda además en el teléfono (`localStorage`): si el servidor no responde en 2,5 s, o no hay red, se muestra esa copia con un aviso. La encuesta y los eventos anónimos quedan en una cola local y se envían al volver la señal.

El PDF de las placas no entra en la precarga: pesa 800 KB y solo lo usa administración.

El mapa usa por defecto las teselas públicas de OpenStreetMap, aptas para el piloto. Para producción con mucho tráfico, define `VITE_MAP_TILES_URL` con tu propio servidor de teselas (`https://…/{z}/{x}/{y}.png`).

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Desarrollo local |
| `npm run dev:piloto` | Desarrollo con `.env.piloto` |
| `npm run build` | Compila el entorno local |
| `npm run build:piloto` | Compila el entorno piloto |
| `npm run preview` | Sirve el último build |
| `npm run db:verificar` | Comprueba esquema, semilla y el acceso anónimo |
| `npm run db:semilla` | Vuelve a escribir `supabase/seed.sql` desde la consulta guardada |
