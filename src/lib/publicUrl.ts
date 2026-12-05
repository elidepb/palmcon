function readPublicBaseUrl(): string {
  const value = import.meta.env.VITE_PUBLIC_BASE_URL?.trim() ?? "";
  if (!value) {
    throw new Error(
      "Falta VITE_PUBLIC_BASE_URL. Es el origen de las direcciones que se imprimen en los QR.",
    );
  }
  return value.replace(/\/+$/, "");
}

/** Único origen de las URL de los QR. */
export const PUBLIC_BASE_URL = readPublicBaseUrl();

export function individualPublicUrl(code: string): string {
  return `${PUBLIC_BASE_URL}/i/${encodeURIComponent(code)}`;
}
