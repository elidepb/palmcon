import { Html } from "@react-three/drei";
import { useNavigate } from "react-router-dom";
import { t } from "../../i18n";
import { type ParadaEnPlano } from "../../lib/escena3d";
import { alturaVisualPalmera, specDeParada } from "../../lib/especies3d";
import { PalmeraInstanciada, type CatalogoModelos } from "./PalmeraInstanciada";

type Props = {
  colocada: ParadaEnPlano;
  catalogo?: CatalogoModelos;
};

export function Parada3d({ colocada, catalogo }: Props) {
  const { parada, x, z, vista } = colocada;
  const navigate = useNavigate();
  const href = `/i/${encodeURIComponent(parada.codigo)}`;
  const etiqueta = `${parada.nombreComun} ${parada.codigo}`;
  const spec = specDeParada(parada);
  const altura = alturaVisualPalmera(parada.individuo?.alturaM, spec);

  function abrir(evento: { stopPropagation: () => void; preventDefault?: () => void }) {
    evento.stopPropagation();
    evento.preventDefault?.();
    navigate(href);
  }

  return (
    <group position={[x, 0, z]}>
      {vista ? (
        <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.55, 0.78, 24]} />
          <meshBasicMaterial color="#1d6b45" />
        </mesh>
      ) : null}
      <group onPointerDown={(evento) => evento.stopPropagation()} onClick={abrir}>
        <PalmeraInstanciada spec={spec} altura={altura} vista={vista} id={parada.codigo} catalogo={catalogo} />
      </group>
      <Html
        position={[0, altura * spec.etiquetaRel, 0]}
        center
        occlude={false}
        zIndexRange={[30, 0]}
        wrapperClass="parada3d-html"
      >
        <a
          className={vista ? "parada3d-etiqueta es-vista" : "parada3d-etiqueta"}
          href={href}
          aria-label={`${etiqueta}. ${vista ? t.map.seen : t.map.pending}`}
          onClick={abrir}
        >
          <span className="parada3d-orden">{parada.orden}</span>
          <span className="parada3d-textos">
            <strong className="nombre">{parada.nombreComun}</strong>
            <span className="stop-code">{parada.codigo}</span>
          </span>
          {vista ? <span className="parada3d-vista">{t.map.seen}</span> : null}
        </a>
      </Html>
    </group>
  );
}
