import { t } from "../i18n";
import type { ContenidoFicha, Parada } from "../lib/paradas";

type Seccion = {
  titulo: string;
  texto?: string;
  paises?: string[];
  fuente?: string;
  usos?: ContenidoFicha["usos"];
};

export function FichaPublica({ parada }: { parada: Parada }) {
  const ficha = parada.ficha;
  const secciones = ficha ? seccionesVisibles(ficha) : [];

  return (
    <>
      {ficha?.foto ? (
        <figure className="photo">
          <img
            src={ficha.foto.src}
            srcSet={`${ficha.foto.srcPequena} 192w, ${ficha.foto.src} 512w`}
            sizes="(max-width: 40rem) 100vw, 40rem"
            alt={ficha.foto.alt}
            width={512}
            height={512}
          />
          <figcaption>
            {ficha.foto.autor}. {ficha.foto.licencia}
          </figcaption>
        </figure>
      ) : null}
      <h1>{parada.nombreComun}</h1>
      <p className="binomial">
        <i>{parada.nombreCientifico}</i>
        {ficha?.autoridad ? ` ${ficha.autoridad}` : null}
      </p>
      {ficha?.familia ? (
        <p>
          {t.ficha.family} {ficha.familia}
        </p>
      ) : null}
      <p className="code">{parada.codigo}</p>
      {ficha?.resumen ? <p className="lead">{ficha.resumen}</p> : null}
      {secciones.length > 0 ? (
        <div className="ficha-sections">
          {secciones.map((seccion) => (
            <details key={seccion.titulo} open>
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
                      <strong>{etiqueta(uso.categoria)}</strong>
                      {uso.descripcion}
                    </li>
                  ))}
                </ul>
              ) : null}
              {seccion.fuente ? <p className="hint">{seccion.fuente}</p> : null}
            </details>
          ))}
        </div>
      ) : null}
    </>
  );
}

function seccionesVisibles(ficha: ContenidoFicha): Seccion[] {
  const secciones: Seccion[] = [];
  const paises = [...new Set(ficha.paises.map((pais) => pais.trim()).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, "es"),
  );
  if (paises.length > 0) {
    secciones.push({ titulo: t.ficha.distribution, paises, fuente: ficha.distribucionFuente });
  }
  if (ficha.morfologia) secciones.push({ titulo: t.ficha.morphology, texto: ficha.morfologia });
  if (ficha.habitat) secciones.push({ titulo: t.ficha.habitat, texto: ficha.habitat });
  if (ficha.usos.length > 0) {
    const fuentes = [...new Set(ficha.usos.map((uso) => uso.fuente).filter(Boolean))];
    secciones.push({
      titulo: t.ficha.uses,
      usos: ficha.usos,
      fuente: fuentes.join(" "),
    });
  }
  if (ficha.conservacion) secciones.push({ titulo: t.ficha.conservation, texto: ficha.conservacion });
  if (ficha.cultivo) secciones.push({ titulo: t.ficha.cultivation, texto: ficha.cultivo });
  if (ficha.curiosidades) secciones.push({ titulo: t.ficha.curiosities, texto: ficha.curiosidades });
  return secciones;
}

function etiqueta(categoria: string) {
  if (categoria === "alimentario") return t.ficha.categories.alimentario;
  if (categoria === "tradicional") return t.ficha.categories.tradicional;
  if (categoria === "construccion") return t.ficha.categories.construccion;
  return categoria;
}
