# PALMCON

Aplicación web del circuito piloto: fichas de palmeras, mapa y códigos QR, sin instalación.

El inicio explica cómo recorrer el circuito. Comenzar abre las paradas en orden, Especies permite buscar por nombre si el QR no se lee, y cada código abre su ficha. El mapa de pines, el panel y la encuesta siguen en etapas posteriores. Sin una base conectada se muestra el borrador del piloto; con Supabase, solo las fichas publicadas.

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

## Supabase

Hace falta una cuenta de Supabase para crear el proyecto del piloto. En el panel del proyecto copia la URL y la clave `anon` a `.env.local`. No uses la clave de servicio en esta app: el navegador solo debe recibir la clave anónima.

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
