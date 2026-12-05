# PALMCON

Aplicación web del circuito piloto: fichas de palmeras, mapa y códigos QR, sin instalación.

La aplicación reserva las rutas del recorrido y ya tiene el modelo de datos del piloto. El mapa, el panel y la encuesta todavía son el lugar donde van a vivir esas pantallas. Las fichas de la semilla están en borrador y no se muestran al visitante.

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

La dirección de un QR se arma así: `{VITE_PUBLIC_BASE_URL}/i/{código}`.

## Datos

El esquema y la semilla viven en `supabase/`. Hay 12 palmeras de los alrededores de Iquitos, todas en borrador. La distribución salió de Plants of the World Online el 2026-12-05. Las coordenadas son el centro de Iquitos en OpenStreetMap y están marcadas como referencia de desarrollo: no son el GPS de cada palmera.

```bash
npm run db:verificar
```

Eso levanta un Postgres desechable, aplica el esquema, repone la semilla dos veces y comprueba que un visitante anónimo no puede leer los borradores.

En el proyecto de Supabase, ejecuta primero `supabase/migrations/20261205120000_esquema_inicial.sql` y después `supabase/seed.sql`. Reponer la semilla borra fichas, individuos y el circuito. No borra los usuarios del equipo. La URL y la clave anónima van en `.env.local`, que no se versiona. No pongas la clave de servicio en esta app.

La app pública sigue mostrando la ficha en preparación: nada de la semilla está publicado, y sin las claves de Supabase el navegador no consulta la base.

## PWA

El build de producción incluye el manifiesto y un service worker que guarda la cáscara de la aplicación. La caché de fichas y del circuito, para cuando falle la señal en el vivero, queda para una etapa posterior.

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
