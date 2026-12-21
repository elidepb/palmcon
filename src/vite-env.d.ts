/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_PUBLIC_BASE_URL: string;
  /** Dirección de la API. Por defecto es el mismo servidor que entrega la web ("/api"). */
  readonly VITE_API_URL?: string;
  /** Plantilla de teselas ráster, por ejemplo https://tile.openstreetmap.org/{z}/{x}/{y}.png */
  readonly VITE_MAP_TILES_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
