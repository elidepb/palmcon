"""Genera los iconos PNG de la PWA a partir del mismo trazo de la marca."""

from pathlib import Path

from PIL import Image, ImageDraw

GREEN = (18, 56, 44, 255)
CREAM = (246, 241, 230, 255)
OUT = Path(__file__).resolve().parents[1] / "public" / "icons"


def icon(size: int) -> Image.Image:
    image = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    radius = int(size * 0.22)
    draw.rounded_rectangle((0, 0, size - 1, size - 1), radius=radius, fill=GREEN)

    def pt(x: float, y: float) -> tuple[float, float]:
        return (x * size, y * size)

    width = max(2, int(size * 0.04))
    strokes = [
        (pt(0.50, 0.84), pt(0.50, 0.48)),
        (pt(0.50, 0.50), pt(0.42, 0.34), pt(0.27, 0.26), pt(0.14, 0.25)),
        (pt(0.50, 0.48), pt(0.45, 0.31), pt(0.45, 0.19), pt(0.50, 0.11)),
        (pt(0.50, 0.50), pt(0.58, 0.34), pt(0.73, 0.26), pt(0.86, 0.25)),
        (pt(0.50, 0.55), pt(0.34, 0.50), pt(0.22, 0.58), pt(0.14, 0.70)),
        (pt(0.50, 0.55), pt(0.66, 0.50), pt(0.78, 0.58), pt(0.86, 0.70)),
    ]
    for stroke in strokes:
        draw.line(stroke, fill=CREAM, width=width, joint="curve")
    return image


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    icon(192).save(OUT / "icon-192.png")
    icon(512).save(OUT / "icon-512.png")


if __name__ == "__main__":
    main()
