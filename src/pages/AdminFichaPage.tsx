import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { FichaPublica } from "../components/FichaPublica";
import { IcoAtras } from "../components/Iconos";
import { ARBORETUM } from "../data/circuitoPiloto";
import { t } from "../i18n";
import {
  aCuerpo,
  aFormulario,
  aParadaPublica,
  borrarParada,
  cambiarEstado,
  CATEGORIAS_DE_USO,
  crearParada,
  formularioVacio,
  guardarParada,
  leerNumero,
  listarParadasAdmin,
  subirFoto,
  type EstadoFicha,
  type Formulario,
  type ParadaAdmin,
} from "../lib/fichas";
import { useSesion } from "../lib/equipo";
import { usePageTitle } from "../lib/usePageTitle";

// El mapa pesa bastante: solo se descarga cuando alguien edita una ficha.
const MapaUbicacion = lazy(() => import("../components/MapaUbicacion"));

type Aviso = { tipo: "ok" | "error"; texto: string } | null;

function Texto({
  etiqueta,
  valor,
  onCambio,
  ayuda,
  tipo = "text",
  modo,
  maximo,
  deshabilitado,
}: {
  etiqueta: string;
  valor: string;
  onCambio: (valor: string) => void;
  ayuda?: string;
  tipo?: "text" | "date";
  modo?: "decimal" | "text";
  maximo?: number;
  deshabilitado?: boolean;
}) {
  return (
    <label className="field">
      <span>{etiqueta}</span>
      <input
        type={tipo}
        inputMode={modo}
        maxLength={maximo}
        value={valor}
        disabled={deshabilitado}
        onChange={(e) => onCambio(e.target.value)}
      />
      {ayuda ? <small className="hint">{ayuda}</small> : null}
    </label>
  );
}

function Area({
  etiqueta,
  valor,
  onCambio,
  ayuda,
  filas = 4,
  maximo = 1500,
}: {
  etiqueta: string;
  valor: string;
  onCambio: (valor: string) => void;
  ayuda?: string;
  filas?: number;
  maximo?: number;
}) {
  return (
    <label className="field">
      <span>{etiqueta}</span>
      <textarea rows={filas} maxLength={maximo} value={valor} onChange={(e) => onCambio(e.target.value)} />
      {ayuda ? <small className="hint">{ayuda}</small> : null}
    </label>
  );
}

function Seccion({ titulo, ayuda, children }: { titulo: string; ayuda?: string; children: ReactNode }) {
  return (
    <section className="editor-seccion">
      <h2>{titulo}</h2>
      {ayuda ? <p className="hint">{ayuda}</p> : null}
      {children}
    </section>
  );
}

export function AdminFichaPage() {
  const e = t.admin.edit;
  const { codigo } = useParams();
  const navegar = useNavigate();
  const sesion = useSesion();
  const esAdministrador = sesion?.rol === "administrador";

  const [todas, setTodas] = useState<ParadaAdmin[] | null>(null);
  const [parada, setParada] = useState<ParadaAdmin | null>(null);
  const [form, setForm] = useState<Formulario>(formularioVacio);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState<Aviso>(null);
  const [ocupado, setOcupado] = useState<"" | "guardar" | "estado" | "foto" | "gps" | "borrar">("");
  const [previa, setPrevia] = useState(false);
  const entradaFoto = useRef<HTMLInputElement>(null);
  usePageTitle(parada?.nombreComun ?? e.newTitle);

  useEffect(() => {
    let activa = true;
    listarParadasAdmin()
      .then((lista) => {
        if (!activa) return;
        setTodas(lista);
        if (codigo) {
          const encontrada = lista.find((p) => p.codigo === codigo);
          if (!encontrada) {
            setError(e.notFound);
            return;
          }
          setParada(encontrada);
          setForm(aFormulario(encontrada));
        }
      })
      .catch((fallo: unknown) => {
        if (activa) setError(fallo instanceof Error ? fallo.message : e.loadError);
      });
    return () => {
      activa = false;
    };
  }, [codigo, e.notFound, e.loadError]);

  const otras = useMemo(() => (todas ?? []).filter((p) => p.codigo !== codigo), [todas, codigo]);
  const soloLectura = parada?.estado === "publicada" && !esAdministrador;

  const poner = <K extends keyof Formulario>(clave: K) => (valor: Formulario[K]) => {
    setAviso(null);
    setForm((actual) => ({ ...actual, [clave]: valor }));
  };

  function fijarPosicion(lat: number, lon: number) {
    setAviso(null);
    setForm((actual) => ({ ...actual, lat: String(lat), lon: String(lon), referencia: false }));
  }

  function usarGps() {
    if (!("geolocation" in navigator)) {
      setAviso({ tipo: "error", texto: e.gpsUnavailable });
      return;
    }
    setOcupado("gps");
    navigator.geolocation.getCurrentPosition(
      (posicion) => {
        setForm((actual) => ({
          ...actual,
          lat: posicion.coords.latitude.toFixed(7),
          lon: posicion.coords.longitude.toFixed(7),
          precisionM: String(Math.max(1, Math.round(posicion.coords.accuracy))),
          referencia: false,
        }));
        setAviso({ tipo: "ok", texto: `${e.gpsDone} ${Math.round(posicion.coords.accuracy)} m.` });
        setOcupado("");
      },
      () => {
        setAviso({ tipo: "error", texto: e.gpsDenied });
        setOcupado("");
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 },
    );
  }

  function problemaLocal(): string {
    if (!form.nombreComun.trim() || !form.nombreCientifico.trim()) return e.needNames;
    const lat = leerNumero(form.lat);
    const lon = leerNumero(form.lon);
    if ((lat === undefined) !== (lon === undefined)) return e.needBoth;
    if ((lat !== undefined && (Number.isNaN(lat) || Math.abs(lat) > 90)) || (lon !== undefined && (Number.isNaN(lon) || Math.abs(lon) > 180))) {
      return e.badCoords;
    }
    for (const campo of [form.alturaM, form.precisionM]) {
      if (campo.trim() && Number.isNaN(leerNumero(campo))) return e.badNumber;
    }
    return "";
  }

  /** Guarda (o crea) la ficha y devuelve cómo quedó, o null si algo falló. */
  async function guardar(): Promise<ParadaAdmin | null> {
    const problema = problemaLocal();
    if (problema) {
      setAviso({ tipo: "error", texto: problema });
      return null;
    }
    try {
      const resultado = parada ? await guardarParada(parada.codigo, aCuerpo(form)) : await crearParada(aCuerpo(form));
      setParada(resultado);
      setForm(aFormulario(resultado));
      if (!parada) navegar(`/admin/fichas/${resultado.codigo}`, { replace: true });
      return resultado;
    } catch (fallo) {
      setAviso({ tipo: "error", texto: fallo instanceof Error ? fallo.message : e.saveError });
      return null;
    }
  }

  async function alGuardar() {
    setOcupado("guardar");
    setAviso(null);
    const resultado = await guardar();
    if (resultado) setAviso({ tipo: "ok", texto: e.saved });
    setOcupado("");
  }

  async function pasarA(estado: EstadoFicha) {
    setOcupado("estado");
    setAviso(null);
    const guardada = soloLectura ? parada : await guardar();
    if (guardada) {
      try {
        const resultado = await cambiarEstado(guardada.codigo, estado);
        setParada(resultado);
        setAviso({ tipo: "ok", texto: e.moved[estado] });
      } catch (fallo) {
        setAviso({ tipo: "error", texto: fallo instanceof Error ? fallo.message : e.saveError });
      }
    }
    setOcupado("");
  }

  async function alElegirFoto(evento: ChangeEvent<HTMLInputElement>) {
    const archivo = evento.target.files?.[0];
    evento.target.value = "";
    if (!archivo || !parada) return;
    setOcupado("foto");
    setAviso(null);
    try {
      const subida = await subirFoto(parada.codigo, archivo);
      setForm((actual) => ({
        ...actual,
        foto: {
          src: subida.src,
          srcPequena: subida.srcPequena,
          alt: actual.nombreComun,
          autor: e.photoOwnAuthor,
          licencia: e.photoOwnLicense,
        },
      }));
      setAviso({ tipo: "ok", texto: e.photoUploaded });
    } catch (fallo) {
      setAviso({ tipo: "error", texto: fallo instanceof Error ? fallo.message : e.photoError });
    }
    setOcupado("");
  }

  async function alBorrar() {
    if (!parada || !window.confirm(`${e.confirmDelete} ${parada.nombreComun} (${parada.codigo})`)) return;
    setOcupado("borrar");
    try {
      await borrarParada(parada.codigo);
      navegar("/admin/fichas", { replace: true });
    } catch (fallo) {
      setAviso({ tipo: "error", texto: fallo instanceof Error ? fallo.message : e.saveError });
      setOcupado("");
    }
  }

  function cambiarUso(indice: number, campo: "categoria" | "descripcion" | "parte" | "fuente", valor: string) {
    setAviso(null);
    setForm((actual) => ({
      ...actual,
      usos: actual.usos.map((uso, i) => (i === indice ? { ...uso, [campo]: valor } : uso)),
    }));
  }

  if (error) {
    return (
      <div className="page admin">
        <Link className="admin-salir" to="/admin/fichas">
          <IcoAtras />
          {e.back}
        </Link>
        <p className="error" role="alert">
          {error}
        </p>
      </div>
    );
  }
  if (!todas) return <p className="page-msg">{e.loading}</p>;

  const lat = leerNumero(form.lat);
  const lon = leerNumero(form.lon);
  const estado = parada?.estado ?? "borrador";
  const lecturaDeEstado = parada ? e.statusName[estado] : e.statusName.borrador;

  return (
    <div className="page admin editor">
      <Link className="admin-salir" to="/admin/fichas">
        <IcoAtras />
        {e.back}
      </Link>
      <header className="admin-head">
        <h1>{form.nombreComun || e.newTitle}</h1>
        {parada ? <span className={`estado-ficha ${estado}`}>{lecturaDeEstado}</span> : null}
      </header>
      {parada ? (
        <p className="stop-code">
          {parada.codigo} · {e.position} {parada.orden}
          {parada.editadaPor ? ` · ${e.editedBy} ${parada.editadaPor}` : ""}
        </p>
      ) : (
        <p className="page-lead">{e.newLead}</p>
      )}
      {soloLectura ? <p className="notice">{e.readOnly}</p> : null}

      <form
        onSubmit={(evento) => {
          evento.preventDefault();
          void alGuardar();
        }}
      >
        <fieldset className="editor-campos" disabled={soloLectura || ocupado !== ""}>
          <Seccion titulo={e.sections.identity}>
            <Texto etiqueta={e.f.commonName} valor={form.nombreComun} onCambio={poner("nombreComun")} maximo={80} />
            <Texto etiqueta={e.f.otherNames} valor={form.otrosNombres} onCambio={poner("otrosNombres")} ayuda={e.h.commaList} />
            <Texto etiqueta={e.f.scientificName} valor={form.nombreCientifico} onCambio={poner("nombreCientifico")} maximo={120} />
            <Texto etiqueta={e.f.authority} valor={form.autoridad} onCambio={poner("autoridad")} maximo={120} />
            <Texto etiqueta={e.f.family} valor={form.familia} onCambio={poner("familia")} maximo={80} />
          </Seccion>

          <Seccion titulo={e.sections.description} ayuda={e.h.empty}>
            <Area etiqueta={e.f.summary} valor={form.resumen} onCambio={poner("resumen")} filas={4} />
            <Area etiqueta={e.f.morphology} valor={form.morfologia} onCambio={poner("morfologia")} />
            <Area etiqueta={e.f.habitat} valor={form.habitat} onCambio={poner("habitat")} />
            <Area etiqueta={e.f.conservation} valor={form.conservacion} onCambio={poner("conservacion")} filas={2} maximo={600} />
            <Area etiqueta={e.f.cultivation} valor={form.cultivo} onCambio={poner("cultivo")} />
            <Area etiqueta={e.f.curiosities} valor={form.curiosidades} onCambio={poner("curiosidades")} />
          </Seccion>

          <Seccion titulo={e.sections.uses}>
            {form.usos.map((uso, indice) => (
              <div className="uso-edicion" key={indice}>
                <label className="field">
                  <span>{e.f.useCategory}</span>
                  <select value={uso.categoria} onChange={(ev) => cambiarUso(indice, "categoria", ev.target.value)}>
                    {!(CATEGORIAS_DE_USO as readonly string[]).includes(uso.categoria) && uso.categoria ? (
                      <option value={uso.categoria}>{uso.categoria}</option>
                    ) : null}
                    {CATEGORIAS_DE_USO.map((categoria) => (
                      <option key={categoria} value={categoria}>
                        {t.ficha.categories[categoria]}
                      </option>
                    ))}
                  </select>
                </label>
                <Area etiqueta={e.f.useText} valor={uso.descripcion} onCambio={(v) => cambiarUso(indice, "descripcion", v)} filas={2} maximo={500} />
                <Texto etiqueta={e.f.usePart} valor={uso.parte} onCambio={(v) => cambiarUso(indice, "parte", v)} maximo={80} />
                <Texto etiqueta={e.f.useSource} valor={uso.fuente} onCambio={(v) => cambiarUso(indice, "fuente", v)} maximo={300} />
                <button
                  type="button"
                  className="enlace-boton peligro"
                  onClick={() => setForm((a) => ({ ...a, usos: a.usos.filter((_, i) => i !== indice) }))}
                >
                  {e.removeUse}
                </button>
              </div>
            ))}
            <button
              type="button"
              className="button pill secondary peque"
              onClick={() => setForm((a) => ({ ...a, usos: [...a.usos, { categoria: "alimentario", descripcion: "", parte: "", fuente: "" }] }))}
            >
              {e.addUse}
            </button>
          </Seccion>

          <Seccion titulo={e.sections.distribution}>
            <Area etiqueta={e.f.countries} valor={form.paises} onCambio={poner("paises")} filas={3} maximo={1200} ayuda={e.h.commaList} />
            <Texto etiqueta={e.f.distributionSource} valor={form.distribucionFuente} onCambio={poner("distribucionFuente")} maximo={300} />
          </Seccion>

          <Seccion titulo={e.sections.photo} ayuda={parada ? e.h.photoHow : e.h.photoSaveFirst}>
            {form.foto ? (
              <img className="foto-edicion" src={form.foto.srcPequena || form.foto.src} alt={form.foto.alt || form.nombreComun} />
            ) : (
              <p className="hint">{e.noPhoto}</p>
            )}
            <input ref={entradaFoto} type="file" accept="image/*" hidden onChange={(ev) => void alElegirFoto(ev)} />
            <div className="fila-acciones">
              <button
                type="button"
                className="button pill secondary peque"
                disabled={!parada || soloLectura}
                onClick={() => entradaFoto.current?.click()}
              >
                {form.foto ? e.changePhoto : e.addPhoto}
              </button>
              {form.foto ? (
                <button type="button" className="enlace-boton peligro" onClick={() => setForm((a) => ({ ...a, foto: null }))}>
                  {e.removePhoto}
                </button>
              ) : null}
            </div>
            {ocupado === "foto" ? <p className="hint">{e.photoWorking}</p> : null}
            {form.foto ? (
              <>
                <Texto
                  etiqueta={e.f.photoAuthor}
                  valor={form.foto.autor}
                  onCambio={(v) => setForm((a) => (a.foto ? { ...a, foto: { ...a.foto, autor: v } } : a))}
                  maximo={200}
                />
                <Texto
                  etiqueta={e.f.photoLicense}
                  valor={form.foto.licencia}
                  onCambio={(v) => setForm((a) => (a.foto ? { ...a, foto: { ...a.foto, licencia: v } } : a))}
                  maximo={120}
                />
                <Texto
                  etiqueta={e.f.photoOrigin}
                  valor={form.foto.origen ?? ""}
                  onCambio={(v) => setForm((a) => (a.foto ? { ...a, foto: { ...a.foto, origen: v || undefined } } : a))}
                  ayuda={e.h.photoOrigin}
                  maximo={500}
                />
                <Texto
                  etiqueta={e.f.photoAlt}
                  valor={form.foto.alt}
                  onCambio={(v) => setForm((a) => (a.foto ? { ...a, foto: { ...a.foto, alt: v } } : a))}
                  maximo={200}
                />
              </>
            ) : null}
          </Seccion>

          <Seccion titulo={e.sections.specimen} ayuda={e.h.specimen}>
            <Texto etiqueta={e.f.stage} valor={form.estadoEjemplar} onCambio={poner("estadoEjemplar")} maximo={80} ayuda={e.h.stage} />
            <Texto etiqueta={e.f.height} valor={form.alturaM} onCambio={poner("alturaM")} modo="decimal" ayuda={e.h.height} />
            <Texto etiqueta={e.f.registered} valor={form.fechaRegistro} onCambio={poner("fechaRegistro")} tipo="date" />
            <Area etiqueta={e.f.notes} valor={form.observaciones} onCambio={poner("observaciones")} filas={3} maximo={600} />
            <Texto etiqueta={e.f.identifiedBy} valor={form.identificadoPor} onCambio={poner("identificadoPor")} maximo={120} />
            <Texto etiqueta={e.f.identifiedOn} valor={form.fechaIdentificacion} onCambio={poner("fechaIdentificacion")} tipo="date" />
            <Texto etiqueta={e.f.taxonomySource} valor={form.fuenteTaxonomica} onCambio={poner("fuenteTaxonomica")} maximo={200} ayuda={e.h.taxonomy} />
            <label className="casilla">
              <input
                type="checkbox"
                checked={form.verificada}
                disabled={!esAdministrador}
                onChange={(ev) => poner("verificada")(ev.target.checked)}
              />
              <span>
                {e.f.verified}
                {!esAdministrador ? <small className="hint"> {e.h.adminOnly}</small> : null}
              </span>
            </label>
            {form.verificada ? (
              <Texto etiqueta={e.f.verifiedBy} valor={form.verificadoPor} onCambio={poner("verificadoPor")} maximo={120} deshabilitado={!esAdministrador} />
            ) : null}
          </Seccion>

          <Seccion titulo={e.sections.location} ayuda={e.h.location}>
            <Area etiqueta={e.f.howToReach} valor={form.indicacion} onCambio={poner("indicacion")} filas={2} maximo={400} />
            <div className="coordenadas">
              <Texto etiqueta={e.f.lat} valor={form.lat} onCambio={poner("lat")} modo="decimal" />
              <Texto etiqueta={e.f.lon} valor={form.lon} onCambio={poner("lon")} modo="decimal" />
              <Texto etiqueta={e.f.precision} valor={form.precisionM} onCambio={poner("precisionM")} modo="decimal" />
            </div>
            <p className="hint">{e.h.precision}</p>
            <label className="casilla">
              <input type="checkbox" checked={form.referencia} onChange={(ev) => poner("referencia")(ev.target.checked)} />
              <span>{e.f.reference}</span>
            </label>
            <div className="fila-acciones">
              <button type="button" className="button pill secondary peque" onClick={usarGps} disabled={ocupado === "gps"}>
                {ocupado === "gps" ? e.gpsWorking : e.useGps}
              </button>
            </div>
            <Suspense fallback={<p className="hint">{e.mapLoading}</p>}>
              <MapaUbicacion
                lat={lat !== undefined && !Number.isNaN(lat) ? lat : undefined}
                lon={lon !== undefined && !Number.isNaN(lon) ? lon : undefined}
                centro={ARBORETUM}
                otras={otras}
                onCambio={fijarPosicion}
                deshabilitado={soloLectura}
              />
            </Suspense>
            <p className="hint">{e.h.map}</p>
          </Seccion>

        </fieldset>

        {aviso ? (
          <p className={aviso.tipo === "ok" ? "aviso-ok" : "error"} role={aviso.tipo === "ok" ? "status" : "alert"}>
            {aviso.texto}
          </p>
        ) : null}

        <div className="editor-acciones">
          {!soloLectura ? (
            <button type="submit" className="button pill" disabled={ocupado !== ""}>
              {ocupado === "guardar" ? e.saving : e.save}
            </button>
          ) : null}
          {parada && estado === "borrador" && !soloLectura ? (
            <button type="button" className="button pill secondary" disabled={ocupado !== ""} onClick={() => void pasarA("revision")}>
              {e.toReview}
            </button>
          ) : null}
          {parada && estado === "revision" && !soloLectura ? (
            <button type="button" className="button pill secondary" disabled={ocupado !== ""} onClick={() => void pasarA("borrador")}>
              {e.toDraft}
            </button>
          ) : null}
          {parada && esAdministrador && estado !== "publicada" ? (
            <button type="button" className="button pill" disabled={ocupado !== ""} onClick={() => void pasarA("publicada")}>
              {e.publish}
            </button>
          ) : null}
          {parada && esAdministrador && estado === "publicada" ? (
            <button type="button" className="button pill secondary" disabled={ocupado !== ""} onClick={() => void pasarA("borrador")}>
              {e.unpublish}
            </button>
          ) : null}
          {parada && estado === "publicada" ? (
            <Link className="button pill secondary" to={`/i/${parada.codigo}`}>
              {e.viewPublic}
            </Link>
          ) : null}
          {parada && esAdministrador && estado !== "publicada" ? (
            <button type="button" className="enlace-boton peligro" disabled={ocupado !== ""} onClick={() => void alBorrar()}>
              {e.delete}
            </button>
          ) : null}
        </div>
      </form>

      <details className="editor-previa" onToggle={(ev) => setPrevia((ev.currentTarget as HTMLDetailsElement).open)}>
        <summary>{e.preview}</summary>
        {previa ? (
          <div className="vista-previa" inert>
            <FichaPublica parada={aParadaPublica(form, parada?.codigo ?? "PC-???", parada?.orden ?? (todas.length + 1))} />
          </div>
        ) : null}
      </details>
    </div>
  );
}
