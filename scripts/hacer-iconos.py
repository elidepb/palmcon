"""Dibuja los íconos de la app (palma crema sobre verde). Uso: python scripts/hacer-iconos.py"""
import os
from PIL import Image, ImageDraw

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VERDE = (31, 77, 59)
CREMA = (246, 241, 230)

# Cada trazo es una curva de Bézier cúbica en un lienzo de 64 x 64.
TRAZOS = [
    ((32, 55), (32, 46), (32, 38), (32, 30), 3.0),  # tronco
    ((32, 31), (26, 21), (17, 17), (9, 18), 2.6),  # hojas
    ((32, 30), (28, 21), (28, 13), (32, 8), 2.6),
    ((32, 31), (38, 21), (47, 17), (55, 18), 2.6),
    ((32, 34), (23, 29), (14, 33), (9, 43), 2.6),
    ((32, 34), (41, 29), (50, 33), (55, 43), 2.6),
]


def punto(p0, p1, p2, p3, t):
    u = 1 - t
    return tuple(u**3 * a + 3 * u * u * t * b + 3 * u * t * t * c + t**3 * d for a, b, c, d in zip(p0, p1, p2, p3))


def dibujar(lado, redondeado, escala_palma):
    s = 4
    n = lado * s
    im = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if redondeado:
        d.rounded_rectangle((0, 0, n - 1, n - 1), radius=int(n * 0.22), fill=VERDE)
    else:
        d.rectangle((0, 0, n, n), fill=VERDE)
    k = n / 64 * escala_palma
    desplazo = n * (1 - escala_palma) / 2
    for p0, p1, p2, p3, grosor in TRAZOS:
        w = grosor * k
        # Se estampan círculos a lo largo de la curva: el borde queda liso.
        for i in range(401):
            x, y = punto(p0, p1, p2, p3, i / 400)
            x, y = x * k + desplazo, y * k + desplazo
            d.ellipse((x - w / 2, y - w / 2, x + w / 2, y + w / 2), fill=CREMA)
    return im.resize((lado, lado), Image.LANCZOS)


salida = os.path.join(RAIZ, "public", "icons")
dibujar(192, True, 1.0).save(os.path.join(salida, "icon-192.png"), optimize=True)
dibujar(512, True, 1.0).save(os.path.join(salida, "icon-512.png"), optimize=True)
# Para "maskable" el sistema recorta con su propia forma: sin esquinas y con la palma más chica.
dibujar(512, False, 0.74).save(os.path.join(salida, "icon-maskable-512.png"), optimize=True)
print("listo")
