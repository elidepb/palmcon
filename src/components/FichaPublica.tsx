import type { ReactNode } from "react";
import { t } from "../i18n";
import type { ContenidoFicha, Parada } from "../lib/paradas";
import { Link } from "react-router-dom";
import { BotonAtras } from "./BotonAtras";
import { FotoParada } from "./FotoParada";
import { IcoCanasto, IcoCasa, IcoGlobo, IcoHoja, IcoManzana } from "./Iconos";

type Seccion = {
  titulo: string;
  texto?: string;
  paises?: string[];
  fuente?: string;
  usos?: ContenidoFicha["usos"];
};

export function FichaPublica({
  parada,
  accion,
  otros = [],
  children,
}: {
  parada: Parada;
  /** Otros individuos de la misma especie dentro del circuito. */
  otros?: Parada[];
  /** Botón redondo que va en la esquina de la foto, a la derecha. */
  accion?: ReactNode;
  children?: ReactNode;
}) {
  const ficha = parada.ficha;
  const secciones = ficha ? seccionesVisibles(ficha) : [];
  const foto = ficha?.foto;

  return (
    <article className="ficha">
      <header className="ficha-hero">
        <FotoParada parada={parada} decorativa={false} className="ficha-foto" />
        <BotonAtras className="ficha-atras" />
        {accion}
        <svg className="ficha-ola" viewBox="0 0 400 64" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 64V30C70 4 140 4 210 24S345 58 400 26V64Z" />
        </svg>
        <p className="ficha-code">{parada.codigo}</p>
      </header>

      <div className="ficha-cuerpo">
        <h1 className="nombre">{parada.nombreComun}</h1>
        <p className="binomial">
          <i>{parada.nombreCientifico}</i>
          {ficha?.autoridad ? ` ${ficha.autoridad}` : null}
        </p>
        {ficha?.familia ? (
          <p className="family">
            {t.ficha.family} {ficha.familia}
          </p>
        ) : null}

        {ficha ? (
          <ul className="datos">
            {resumenPaises(ficha.paises) ? (
              <li>
                <IcoGlobo />
                <span>
                  <small>{t.ficha.distribution}</small>
                  {resumenPaises(ficha.paises)}
                </span>
              </li>
            ) : null}
            {ficha.usos.length > 0 ? (
              <li>
                <IcoHoja />
                <span>
                  <small>{t.ficha.usesLabel}</small>
                  {categoriasDeUso(ficha.usos)}
                </span>
              </li>
            ) : null}
          </ul>
        ) : null}

        {ficha?.resumen ? (
          <section className="ficha-bloque">
            <h2>{t.ficha.description}</h2>
            <p>{ficha.resumen}</p>
          </section>
        ) : null}

        <Ejemplar parada={parada} />

        {secciones.map((seccion) => (
          <details key={seccion.titulo} className="ficha-bloque ficha-detalle" open>
            <summary>{seccion.titulo}</summary>
            {seccion.texto ? <p>{seccion.texto}</p> : null}
            {seccion.paises ? (
              <ul className="countries">
                {seccion.paises.map((pais) => (
                  <li key={pais}>{pais}</li>
                ))}
              </ul>
            ) : null}
            {seccion.usos ? (
              <ul className="uses">
                {seccion.usos.map((uso) => (
                  <li key={`${uso.categoria}-${uso.descripcion}`}>
                    <span className="uso-ico">{iconoDeUso(uso.categoria)}</span>
                    <span>
                      <strong>{etiqueta(uso.categoria)}</strong>
                      {uso.descripcion}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
            {seccion.fuente ? <p className="hint">{seccion.fuente}</p> : null}
          </details>
        ))}

        {otros.length > 0 ? (
          <section className="ficha-bloque">
            <h2>{t.ficha.others}</h2>
            <ul className="otros">
              {otros.map((otro) => (
                <li key={otro.codigo}>
                  <Link to={`/i/${encodeURIComponent(otro.codigo)}`}>
                    <span className="stop-code">{otro.codigo}</span>
                    <span>{otro.individuo?.estado ?? otro.nombreComun}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {foto ? (
          <p className="credit">
            {t.ficha.credit} {foto.autor}. {foto.licencia}.{" "}
            {foto.origen ? (
              <a href={foto.origen} target="_blank" rel="noreferrer">
                {t.ficha.source}
              </a>
            ) : null}
          </p>
        ) : null}

        {children}
      </div>
    </article>
  );
}

function fechaLarga(iso: string) {
  const fecha = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(fecha.getTime())) return iso;
  return fecha.toLocaleDateString("es-PE", { day: "numeric", month: "long", year: "numeric" });
}

/** Lo propio de esta palmera en este lugar. Lo que no tiene dato no se muestra (RF-03). */
function Ejemplar({ parada }: { parada: Parada }) {
  const filas = t.ficha.specimenRows;
  const individuo = parada.individuo;
  const donde = parada.indicacion.trim() && !/pendiente/i.test(parada.indicacion) ? parada.indicacion : "";
  const posicion =
    parada.lat !== undefined && parada.lon !== undefined
      ? `${parada.lat.toFixed(5)}, ${parada.lon.toFixed(5)}${parada.coordenadaPlaceholder ? ` (${filas.referencePosition})` : ""}`
      : "";
  const verificacion = individuo?.verificada
    ? `${filas.verifiedBy} ${individuo.verificadoPor ?? "el equipo botánico"}`
    : filas.pendingVerification;
  const lista: [string, string][] = [
    [filas.code, parada.codigo],
    [filas.state, individuo?.estado ?? ""],
    [filas.height, individuo?.alturaM ? `${individuo.alturaM} m` : ""],
    [filas.registered, individuo?.fechaRegistro ? fechaLarga(individuo.fechaRegistro) : ""],
    [filas.where, donde],
    [filas.position, posicion],
    [filas.identification, individuo?.identificadoPor ? `${verificacion}. ${filas.identifiedBy}: ${individuo.identificadoPor}.` : verificacion],
    [filas.notes, individuo?.observaciones ?? ""],
  ];
  return (
    <section className="ficha-bloque ejemplar">
      <h2>{t.ficha.specimen}</h2>
      <dl>
        {lista
          .filter(([, valor]) => valor)
          .map(([etiqueta, valor]) => (
            <div key={etiqueta}>
              <dt>{etiqueta}</dt>
              <dd>{valor}</dd>
            </div>
          ))}
      </dl>
    </section>
  );
}

function resumenPaises(paises: string[]) {
  const lista = [...new Set(paises.map((pais) => pais.trim()).filter(Boolean))];
  if (lista.length === 0) return "";
  if (lista.includes("Perú")) {
    return lista.length === 1 ? "Perú" : `Perú y ${lista.length - 1} ${t.ficha.countriesMore}`;
  }
  return `${lista.length} países`;
}

function categoriasDeUso(usos: ContenidoFicha["usos"]) {
  return [...new Set(usos.map((uso) => etiqueta(uso.categoria)))].join(", ");
}

function seccionesVisibles(ficha: ContenidoFicha): Seccion[] {
  const secciones: Seccion[] = [];
  const paises = [...new Set(ficha.paises.map((pais) => pais.trim()).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, "es"),
  );
  if (ficha.usos.length > 0) {
    const fuentes = [...new Set(ficha.usos.map((uso) => uso.fuente).filter(Boolean))];
    secciones.push({
      titulo: t.ficha.uses,
      usos: ficha.usos,
      fuente: fuentes.join(" "),
    });
  }
  if (paises.length > 0) {
    secciones.push({ titulo: t.ficha.distribution, paises, fuente: ficha.distribucionFuente });
  }
  if (ficha.morfologia) secciones.push({ titulo: t.ficha.morphology, texto: ficha.morfologia });
  if (ficha.habitat) secciones.push({ titulo: t.ficha.habitat, texto: ficha.habitat });
  if (ficha.conservacion) secciones.push({ titulo: t.ficha.conservation, texto: ficha.conservacion });
  if (ficha.cultivo) secciones.push({ titulo: t.ficha.cultivation, texto: ficha.cultivo });
  if (ficha.curiosidades) secciones.push({ titulo: t.ficha.curiosities, texto: ficha.curiosidades });
  return secciones;
}

function iconoDeUso(categoria: string) {
  if (categoria === "alimentario") return <IcoManzana />;
  if (categoria === "construccion") return <IcoCasa />;
  return <IcoCanasto />;
}

function etiqueta(categoria: string) {
  if (categoria === "alimentario") return t.ficha.categories.alimentario;
  if (categoria === "tradicional") return t.ficha.categories.tradicional;
  if (categoria === "construccion") return t.ficha.categories.construccion;
  return categoria;
}
