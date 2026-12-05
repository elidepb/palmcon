"""Arma supabase/seed.sql desde la consulta a POWO del 2026-12-05.

La distribución no se escribe de memoria: cada país y región sale de los
códigos TDWG que devolvió Plants of the World Online, traducidos con las
tablas del World Geographical Scheme (TDWG).
"""

from __future__ import annotations

import json
import urllib.request
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
POWO_PATH = ROOT / "supabase" / "powo" / "consulta-2026-12-05.json"
SEED_PATH = ROOT / "supabase" / "seed.sql"
TDWG_L3 = "https://raw.githubusercontent.com/tdwg/wgsrpd/master/109-488-1-ED/2nd%20Edition/tblLevel3.txt"
TDWG_L4 = "https://raw.githubusercontent.com/tdwg/wgsrpd/master/109-488-1-ED/2nd%20Edition/tblLevel4.txt"
CONSULTADO = "2026-12-05"
FUENTE_POWO = "Plants of the World Online (WCVP)"
FUENTE_BALSLEV = (
    "Balslev, Grandez, Paniagua Zambrana, Møller y Hansen. 2008. "
    "Palmas (Arecaceae) útiles en los alrededores de Iquitos, Amazonía peruana. "
    "Revista Peruana de Biología 15(supl. 1): 121-132."
)
NOTA_COORDENADA = (
    "Coordenada de desarrollo: centro de Iquitos según OpenStreetMap, "
    "consultado el 2026-12-05. No es la posición de la palmera. "
    "Reemplazar con GPS de campo."
)
INDICACION = "Indicación pendiente: se escribe al recorrer el vivero."
# Centro de la ciudad de Iquitos en OpenStreetMap, no el vivero.
LAT0 = -3.7493650
LON0 = -73.2444145
NS = uuid.UUID("8d8e3e2a-6c1b-5f44-9a10-0c2b7e4d91aa")

PAIS = {
    "BO": "Bolivia",
    "BR": "Brasil",
    "CO": "Colombia",
    "CR": "Costa Rica",
    "EC": "Ecuador",
    "GF": "Guayana Francesa",
    "GY": "Guyana",
    "HN": "Honduras",
    "NI": "Nicaragua",
    "PA": "Panamá",
    "PE": "Perú",
    "PY": "Paraguay",
    "SR": "Surinam",
    "SV": "El Salvador",
    "TT": "Trinidad y Tobago",
    "VE": "Venezuela",
}

# Orden didáctico del circuito.
ORDEN = [
    "PC-001",
    "PC-011",
    "PC-002",
    "PC-003",
    "PC-004",
    "PC-005",
    "PC-006",
    "PC-007",
    "PC-008",
    "PC-009",
    "PC-010",
    "PC-012",
]

FICHAS = {
    "PC-001": {
        "cientifico": "Mauritia flexuosa",
        "resumen": (
            "Palmera alta de los aguajales, reconocible por su copa redonda y "
            "sus frutos cubiertos de escamas. En Iquitos el fruto se come, se "
            "prepara en bebidas y helados, y se vende en el mercado."
        ),
        "habitat": "Bosques inundables y aguajales de la Amazonía, abundante en Loreto.",
        "nombres": ["aguaje"],
        "usos": [
            ("alimentario", "Fruto, palmito y bebidas.", "fruto"),
            ("tradicional", "Fibras de la hoja joven para abanicos, canastos y soguilla.", "hoja"),
            ("construccion", "Uso ocasional del tronco.", "tronco"),
        ],
        "nota": "",
        "foto": True,
    },
    "PC-002": {
        "cientifico": "Euterpe precatoria",
        "resumen": "Palmera de fruto y palmito presentes en el mercado de Iquitos. El nombre local más usado es huasaí.",
        "habitat": "Bosques de la región, de amplia presencia.",
        "nombres": ["huasaí", "chonta"],
        "usos": [
            ("alimentario", "Fruto y palmito.", "fruto"),
            ("medicinal", "Usos medicinales registrados en las comunidades del estudio.", None),
            ("construccion", "Madera para paredes y cercos.", "tronco"),
        ],
        "nota": "",
        "foto": False,
    },
    "PC-003": {
        "cientifico": "Oenocarpus bataua",
        "resumen": "Palmera de bebida y aceite muy conocidos en Iquitos, llamada ungurahui.",
        "habitat": "Tierra firme y suelos húmedos.",
        "nombres": ["ungurahui", "unguragui", "hungurahui", "siname"],
        "usos": [
            ("alimentario", "Bebida del fruto y aceite.", "fruto"),
            ("medicinal", "Usos medicinales registrados en las comunidades del estudio.", None),
            ("construccion", "Tronco y hojas usados en la vivienda.", "tronco"),
            ("tradicional", "Fibras de la hoja.", "hoja"),
        ],
        "nota": "",
        "foto": False,
    },
    "PC-004": {
        "cientifico": "Bactris gasipaes",
        "resumen": "Palmera cultivada, fácil de reconocer en un vivero o una chacra. En Iquitos se llama pijuayo.",
        "habitat": "Cultivada en comunidades y chacras.",
        "nombres": ["pijuayo", "chunda"],
        "usos": [
            ("alimentario", "Fruto cocido, chicha y palmito. El racimo se comercializa.", "fruto"),
        ],
        "nota": "",
        "foto": False,
    },
    "PC-005": {
        "cientifico": "Astrocaryum chambira",
        "resumen": "Palmera espinosa cuyas fibras se trabajan en artesanía y se venden en la ciudad.",
        "habitat": "Restingas, bosque secundario y cercanías de poblados.",
        "nombres": ["chambira"],
        "usos": [
            ("tradicional", "Fibras de la hoja joven para bolsas, hamacas y abanicos.", "hoja"),
            ("alimentario", "Fruto y semilla comestibles.", "fruto"),
        ],
        "nota": "",
        "foto": False,
    },
    "PC-006": {
        "cientifico": "Phytelephas tenuicaulis",
        "resumen": "Palmera cuya semilla, la tagua, se usa en artesanía. En Iquitos se llama yarina.",
        "habitat": "Tierra firme de los alrededores de Iquitos.",
        "nombres": ["yarina", "tagua"],
        "usos": [
            ("construccion", "Hojas usadas para techar.", "hoja"),
            ("tradicional", "Semilla para artesanía.", "semilla"),
            ("alimentario", "Palmito ocasional.", "palmito"),
        ],
        "nota": (
            "POWO, consultado el 2026-12-05, mantiene Phytelephas tenuicaulis como "
            "nombre aceptado. El basiónimo devuelto es Phytelephas macrocarpa subsp. tenuicaulis."
        ),
        "foto": False,
    },
    "PC-007": {
        "cientifico": "Iriartea deltoidea",
        "resumen": "Palmera de tronco usado en pisos y paredes. En Iquitos se llama huacrapona o pona.",
        "habitat": "Bosque de tierra firme.",
        "nombres": ["huacrapona", "pona"],
        "usos": [
            ("construccion", "Madera para pisos y paredes.", "tronco"),
            ("alimentario", "Palmito ocasional.", "palmito"),
        ],
        "nota": "El nombre pona también se aplica a otras palmeras. Confirmarlo frente a la planta.",
        "foto": False,
    },
    "PC-008": {
        "cientifico": "Socratea exorrhiza",
        "resumen": "Palmera de raíces zanco, útil como parada para explicar cómo se afirma en el suelo.",
        "habitat": "Bosques de tierra firme y de inundación estacional.",
        "nombres": ["cashapona"],
        "usos": [
            ("construccion", "Madera para pisos y paredes.", "tronco"),
        ],
        "nota": "Confirmar el nombre local frente a la planta: en la zona también circula pona.",
        "foto": False,
    },
    "PC-009": {
        "cientifico": "Attalea phalerata",
        "resumen": "Palmera de hojas muy usadas para techar. En Iquitos el nombre shapaja se aplica a varias Attalea.",
        "habitat": "Bosques y áreas abiertas.",
        "nombres": ["shapaja"],
        "usos": [
            ("construccion", "Hojas para techo.", "hoja"),
            ("alimentario", "Fruto y semilla comestibles.", "fruto"),
            ("tradicional", "Artesanía menor de la hoja.", "hoja"),
        ],
        "nota": "Si el individuo del vivero es Attalea butyracea, se cambia la ficha. No se cambia el cartel a ciegas.",
        "foto": False,
    },
    "PC-010": {
        "cientifico": "Lepidocaryum tenue",
        "resumen": "Palmera de sotobosque. Con su hoja se arman las crisnejas de los techos en Iquitos.",
        "habitat": "Sotobosque.",
        "nombres": ["irapay"],
        "usos": [
            ("construccion", "Hojas para techar, en crisnejas.", "hoja"),
        ],
        "nota": (
            "POWO, consultado el 2026-12-05, mantiene Lepidocaryum tenue como nombre "
            "aceptado. Mauritia tenuis figura como sinónimo homotípico. Lepidocaryum "
            "tessmannii no vino en los sinónimos de esta consulta."
        ),
        "foto": False,
    },
    "PC-011": {
        "cientifico": "Mauritiella armata",
        "resumen": "Palmera de zonas húmedas, útil para compararla con el aguaje en la misma visita.",
        "habitat": "Cerca de aguajales y zonas húmedas.",
        "nombres": ["aguajillo"],
        "usos": [
            ("alimentario", "Fruto comestible.", "fruto"),
            ("construccion", "Uso menor y techos temporales.", "hoja"),
        ],
        "nota": "",
        "foto": False,
    },
    "PC-012": {
        "cientifico": "Aphandra natalia",
        "resumen": "Palmera de fibra distinta de la chambira. Muestra que fibra de palma no es una sola especie.",
        "habitat": "Bosques de la región.",
        "nombres": ["piassaba"],
        "usos": [
            ("tradicional", "Fibra de la base de la hoja, para escobas y cordelería, con uso comercial.", "hoja"),
        ],
        "nota": "",
        "foto": False,
    },
}


def sql(value: str | None) -> str:
    if value is None:
        return "null"
    return "'" + value.replace("'", "''") + "'"


def sql_array(items: list[str]) -> str:
    if not items:
        return "array[]::text[]"
    return "array[" + ", ".join(sql(item) for item in items) + "]"


def uid(kind: str, key: str) -> str:
    return str(uuid.uuid5(NS, f"palmcon:{kind}:{key}"))


def download(url: str) -> str:
    request = urllib.request.Request(url, headers={"User-Agent": "palmcon-seed"})
    with urllib.request.urlopen(request, timeout=60) as response:
        return response.read().decode("latin-1")


def load_tdwg() -> tuple[dict[str, dict[str, str]], dict[str, dict[str, str]]]:
    level3: dict[str, dict[str, str]] = {}
    level4: dict[str, dict[str, str]] = {}
    for line in download(TDWG_L3).splitlines()[1:]:
        code, area, _l2, iso, *_rest = line.split("*")
        level3[code] = {"area": area, "iso": iso}
    for line in download(TDWG_L4).splitlines()[1:]:
        code, country, l3, iso, *_rest = line.split("*")
        level4[code] = {"region": country, "l3": l3, "iso": iso}
    return level3, level4


def filas_distribucion(codes: list[str], level3: dict, level4: dict) -> list[tuple[str, str | None]]:
    normalized = [code.replace("_", "-") for code in codes]
    present = set(normalized)
    parents_with_children = set()
    rows: list[tuple[str, str | None]] = []
    unknown: list[str] = []

    for code in normalized:
        if "-" in code:
            parents_with_children.add(code.split("-", 1)[0])

    for code in normalized:
        if code in level4:
            info = level4[code]
            iso = info["iso"]
            if iso not in PAIS:
                unknown.append(f"{code} iso {iso}")
                continue
            region = None if code.endswith("-OO") else info["region"]
            rows.append((PAIS[iso], region))
            continue
        if code in level3:
            if code in parents_with_children:
                continue
            iso = level3[code]["iso"]
            if iso not in PAIS:
                unknown.append(f"{code} iso {iso}")
                continue
            rows.append((PAIS[iso], None))
            continue
        if code in {
            "BRAZIL",
            "SOUTHERN-AMERICA",
            "NORTHERN-SOUTH-AMERICA",
            "WESTERN-SOUTH-AMERICA",
            "SOUTHERN-SOUTH-AMERICA",
            "CENTRAL-AMERICA",
            "CARIBBEAN",
        }:
            continue
        unknown.append(code)

    if unknown:
        raise SystemExit("Códigos de distribución sin mapa: " + ", ".join(unknown))

    unique: list[tuple[str, str | None]] = []
    seen: set[tuple[str, str | None]] = set()
    for row in rows:
        if row not in seen:
            seen.add(row)
            unique.append(row)
    return unique


def main() -> None:
    consulta = json.loads(POWO_PATH.read_text(encoding="utf-8"))
    by_name = {item["name"]: item for item in consulta}
    level3, level4 = load_tdwg()
    lines: list[str] = [
        "-- Semilla del circuito piloto. Todas las fichas quedan en borrador.",
        "-- Reponerla borra el contenido de fichas, individuos y circuito.",
        "-- No borra perfiles de usuario: TRUNCATE no incluye esa tabla.",
        "-- Distribución: Plants of the World Online, consulta del 2026-12-05.",
        "-- Los polígonos no vienen en esa consulta, así que geometria queda vacía.",
        "begin;",
        "truncate table",
        "  eventos_uso,",
        "  encuestas,",
        "  paradas,",
        "  fotos,",
        "  distribuciones,",
        "  usos,",
        "  nombres_comunes,",
        "  individuos,",
        "  fichas,",
        "  taxones,",
        "  circuitos,",
        "  instituciones",
        "restart identity cascade;",
        "",
    ]

    institucion = uid("institucion", "piloto")
    circuito = uid("circuito", "piloto")
    lines.append(
        "insert into instituciones (id, nombre) values "
        f"({sql(institucion)}, {sql('Colección piloto')});"
    )
    lines.append(
        "insert into circuitos (id, institucion_id, nombre, descripcion) values ("
        f"{sql(circuito)}, {sql(institucion)}, {sql('Circuito piloto')}, "
        f"{sql('Recorrido de ejemplo con palmeras de los alrededores de Iquitos. Las fichas están en borrador.')});"
    )
    lines.append("")

    for index, codigo in enumerate(ORDEN):
        ficha = FICHAS[codigo]
        taxon = by_name[ficha["cientifico"]]
        if taxon["status"] != "Accepted" or taxon["synonym"]:
            raise SystemExit(f"{ficha['cientifico']} no está aceptado en la consulta")
        taxon_id = uid("taxon", codigo)
        ficha_id = uid("ficha", codigo)
        individuo_id = uid("individuo", codigo)
        sinonimos = [f"{item['name']} {item['author']}" for item in taxon["synonyms"]]
        lines.append(
            "insert into taxones "
            "(id, grupo, familia, genero, epiteto, nombre_aceptado, autoridad, sinonimos, fuente, url_fuente, consultado_en) "
            "values ("
            f"{sql(taxon_id)}, 'palmera', {sql(taxon['family'])}, {sql(taxon['genus'])}, "
            f"{sql(taxon['species'])}, {sql(taxon['name'])}, {sql(taxon['authors'])}, "
            f"{sql_array(sinonimos)}, {sql(FUENTE_POWO)}, "
            f"{sql('https://powo.science.kew.org/taxon/' + taxon['fqId'])}, date {sql(CONSULTADO)});"
        )
        lines.append(
            "insert into fichas "
            "(id, taxon_id, resumen, habitat, estado) values ("
            f"{sql(ficha_id)}, {sql(taxon_id)}, {sql(ficha['resumen'])}, {sql(ficha['habitat'])}, 'borrador');"
        )
        for nombre in ficha["nombres"]:
            lines.append(
                "insert into nombres_comunes (ficha_id, nombre, lengua, region) values ("
                f"{sql(ficha_id)}, {sql(nombre)}, 'español', 'Loreto');"
            )
        for categoria, descripcion, parte in ficha["usos"]:
            lines.append(
                "insert into usos (ficha_id, categoria, descripcion, parte_planta, fuente) values ("
                f"{sql(ficha_id)}, {sql(categoria)}, {sql(descripcion)}, {sql(parte)}, {sql(FUENTE_BALSLEV)});"
            )
        for pais, region in filas_distribucion(taxon["locations"], level3, level4):
            lines.append(
                "insert into distribuciones (ficha_id, pais, region, tipo, geometria, fuente, consultado_en) values ("
                f"{sql(ficha_id)}, {sql(pais)}, {sql(region)}, 'nativa', null, {sql(FUENTE_POWO)}, date {sql(CONSULTADO)});"
            )
        lat = LAT0 + index * 0.00012
        lon = LON0 + index * 0.00012
        nota = NOTA_COORDENADA if not ficha["nota"] else NOTA_COORDENADA + " " + ficha["nota"]
        lines.append(
            "insert into individuos "
            "(id, codigo, ficha_id, lat, lon, precision_m, observaciones, registrado_en, "
            "identificacion_verificada, coordenada_placeholder) values ("
            f"{sql(individuo_id)}, {sql(codigo)}, {sql(ficha_id)}, {lat:.7f}, {lon:.7f}, null, "
            f"{sql(nota)}, date {sql(CONSULTADO)}, false, true);"
        )
        lines.append(
            "insert into paradas (circuito_id, orden, individuo_id, indicacion) values ("
            f"{sql(circuito)}, {index + 1}, {sql(individuo_id)}, {sql(INDICACION)});"
        )
        if ficha["foto"]:
            lines.append(
                "insert into fotos (ficha_id, parte, url, autor, licencia, solo_presentacion) values ("
                f"{sql(ficha_id)}, 'planta', '/favicon.svg', "
                f"{sql('Prototipo PALMCON')}, "
                f"{sql('Marca de presentación. Sustituir por una foto del equipo antes de publicar.')}, "
                "true);"
            )
        lines.append("")

    lines.append("commit;")
    lines.append("")
    SEED_PATH.write_text("\n".join(lines), encoding="utf-8")
    print(f"Semilla escrita en {SEED_PATH}")


if __name__ == "__main__":
    main()
