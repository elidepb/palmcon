#!/usr/bin/env python3
"""Cambia la foto de una parada: prepara los dos tamaños y actualiza src/data/fotos.json.

Uso (desde la carpeta palmcon):
  python scripts/poner-foto.py PC-005 ruta/a/la-foto.jpg \
      --autor "Nombre de quien la tomó" --licencia "CC BY 4.0" \
      --origen "https://commons.wikimedia.org/wiki/File:..." \
      --alt "Chambira: racimo de frutos"

Hace falta Pillow (pip install pillow). La foto original no se toca.
Si la foto es tuya, usa --autor "Tu nombre" --licencia "Foto propia" y omite --origen.
Después regenera la semilla de Supabase con: python scripts/construir-semilla.py
"""
import argparse
import json
import re
import sys
from pathlib import Path

try:
    from PIL import Image, ImageOps
except ImportError:
    sys.exit("Falta Pillow. Instálalo con: pip install pillow")

RAIZ = Path(__file__).resolve().parent.parent
CARPETA = RAIZ / "public" / "fotos"
MANIFIESTO = RAIZ / "src" / "data" / "fotos.json"


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("codigo", help="Código de la parada, por ejemplo PC-005")
    ap.add_argument("foto", type=Path, help="Archivo de la foto (JPG o PNG)")
    ap.add_argument("--autor", required=True)
    ap.add_argument("--licencia", required=True, help='Por ejemplo "CC BY 4.0" o "Foto propia"')
    ap.add_argument("--origen", default="", help="Dirección de donde viene la foto (si la hay)")
    ap.add_argument("--alt", default="", help="Texto alternativo; si se omite se conserva el anterior")
    args = ap.parse_args()

    if not re.fullmatch(r"PC-\d{3}", args.codigo):
        sys.exit("El código debe verse como PC-005.")
    if not args.foto.is_file():
        sys.exit(f"No encuentro el archivo: {args.foto}")

    manifiesto = json.loads(MANIFIESTO.read_text(encoding="utf-8")) if MANIFIESTO.exists() else {}
    anterior = manifiesto.get(args.codigo, {})
    archivo = f"pc-{args.codigo[3:]}"

    imagen = ImageOps.exif_transpose(Image.open(args.foto)).convert("RGB")
    CARPETA.mkdir(parents=True, exist_ok=True)
    for sufijo, lado, calidad in (("", 1000, 82), ("-p", 480, 78)):
        copia = imagen.copy()
        copia.thumbnail((lado, lado))
        copia.save(CARPETA / f"{archivo}{sufijo}.jpg", quality=calidad, optimize=True, progressive=True)

    manifiesto[args.codigo] = {
        "archivo": archivo,
        "alt": args.alt or anterior.get("alt", ""),
        "autor": args.autor,
        "licencia": args.licencia,
        **({"origen": args.origen} if args.origen else {}),
    }
    MANIFIESTO.write_text(json.dumps(dict(sorted(manifiesto.items())), ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Listo: {args.codigo} -> public/fotos/{archivo}.jpg y {archivo}-p.jpg; datos en src/data/fotos.json")


if __name__ == "__main__":
    main()
