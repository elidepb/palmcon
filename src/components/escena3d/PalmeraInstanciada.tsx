import { Clone, useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Box3, type Object3D } from "three";
import type { SpecEspecie3d } from "../../data/especies3d";
import modelos from "../../data/modelos.json" with { type: "json" };
import { hashTexto, rng } from "../../lib/especies3d";
import { PalmeraEspecie } from "./PalmeraEspecie";

export type ClaveModelo = "pinnada" | "abanico";

export type FichaModelo = {
  archivo: string;
  autor: string;
  licencia: string;
  origen: string;
};

export const FICHAS_MODELO: Record<ClaveModelo, FichaModelo> = {
  pinnada: modelos.pinnada,
  abanico: modelos.abanico,
};

export function claveModelo(spec: SpecEspecie3d): ClaveModelo {
  return spec.hojas.tipo === "abanico" ? "abanico" : "pinnada";
}

export type MedidasModelo = { alto: number; suelo: number };
export type PiezaModelo = { scene: Object3D; medidas: MedidasModelo };
export type CatalogoModelos = Partial<Record<ClaveModelo, PiezaModelo>>;

type PalmeraProps = {
  spec: SpecEspecie3d;
  vista: boolean;
  altura: number;
  id: string;
  catalogo?: CatalogoModelos;
};

type TalloLayout = { x: number; z: number; escala: number; giro: number };

export function PalmeraInstanciada({ spec, vista, altura, id, catalogo }: PalmeraProps) {
  const pieza = catalogo?.[claveModelo(spec)] ?? catalogo?.pinnada;
  const tallos = useMemo(() => disponerTallos(spec, id), [spec, id]);
  if (!pieza) return <PalmeraEspecie spec={spec} altura={altura} vista={vista} id={id} />;
  const escala = altura / pieza.medidas.alto;
  return (
    <group>
      {tallos.map((tallo, indice) => (
        <group key={indice} position={[tallo.x, 0, tallo.z]} rotation={[0, tallo.giro, 0]} scale={tallo.escala}>
          <group scale={escala} position={[0, -pieza.medidas.suelo * escala, 0]}>
            <Clone object={pieza.scene} castShadow receiveShadow />
          </group>
        </group>
      ))}
    </group>
  );
}

function disponerTallos(spec: SpecEspecie3d, id: string): TalloLayout[] {
  const alea = rng(hashTexto(id + spec.clave));
  const n = spec.habito === "cespitosa" ? Math.min(spec.tallos, 4) : 1;
  return Array.from({ length: n }, (_, i) => {
    if (i === 0) return { x: 0, z: 0, escala: 1, giro: alea() * Math.PI * 2 };
    const ang = (i / n) * Math.PI * 2 + alea() * 0.3;
    const r = 0.32 + alea() * 0.28;
    return {
      x: Math.cos(ang) * r,
      z: Math.sin(ang) * r,
      escala: 0.7 + alea() * 0.2,
      giro: alea() * Math.PI * 2,
    };
  });
}

export function PalmerasConCatalogo({
  alListo,
  children,
}: {
  alListo?: () => void;
  children: (catalogo: CatalogoModelos) => ReactNode;
}) {
  const pinnadaOk = useModeloDisponible(`/modelos/${FICHAS_MODELO.pinnada.archivo}`);
  const abanicoOk = useModeloDisponible(`/modelos/${FICHAS_MODELO.abanico.archivo}`);
  if (pinnadaOk === null || abanicoOk === null) return null;
  const geometria = (
    <>
      {children({})}
      <AvisoPrimerFrame alListo={alListo} />
    </>
  );
  if (!pinnadaOk && !abanicoOk) return geometria;
  return (
    <TopeDeModelo fallback={geometria}>
      <Suspense fallback={geometria}>
        <CargaCatalogo pinnada={pinnadaOk} abanico={abanicoOk}>
          {(catalogo) => (
            <>
              {children(catalogo)}
              <AvisoPrimerFrame alListo={alListo} />
            </>
          )}
        </CargaCatalogo>
      </Suspense>
    </TopeDeModelo>
  );
}

function CargaCatalogo({
  pinnada,
  abanico,
  children,
}: {
  pinnada: boolean;
  abanico: boolean;
  children: (catalogo: CatalogoModelos) => ReactNode;
}) {
  if (pinnada && abanico) return <CargaDos>{children}</CargaDos>;
  const url = `/modelos/${(pinnada ? FICHAS_MODELO.pinnada : FICHAS_MODELO.abanico).archivo}`;
  const clave: ClaveModelo = pinnada ? "pinnada" : "abanico";
  return <CargaUno url={url} clave={clave}>{children}</CargaUno>;
}

function CargaDos({ children }: { children: (catalogo: CatalogoModelos) => ReactNode }) {
  const pinnada = useGLTF(`/modelos/${FICHAS_MODELO.pinnada.archivo}`);
  const abanico = useGLTF(`/modelos/${FICHAS_MODELO.abanico.archivo}`);
  const catalogo = useMemo<CatalogoModelos>(
    () => ({
      pinnada: piezaDe(pinnada.scene),
      abanico: piezaDe(abanico.scene),
    }),
    [pinnada.scene, abanico.scene],
  );
  return <>{children(catalogo)}</>;
}

function CargaUno({
  url,
  clave,
  children,
}: {
  url: string;
  clave: ClaveModelo;
  children: (catalogo: CatalogoModelos) => ReactNode;
}) {
  const { scene } = useGLTF(url);
  const catalogo = useMemo<CatalogoModelos>(() => ({ [clave]: piezaDe(scene) }), [scene, clave]);
  return <>{children(catalogo)}</>;
}

function piezaDe(scene: Object3D): PiezaModelo {
  const caja = new Box3().setFromObject(scene);
  return {
    scene,
    medidas: {
      alto: Math.max(0.2, caja.max.y - caja.min.y),
      suelo: caja.min.y,
    },
  };
}

function AvisoPrimerFrame({ alListo }: { alListo?: () => void }) {
  const hecho = useRef(false);
  useFrame(() => {
    if (hecho.current || !alListo) return;
    hecho.current = true;
    queueMicrotask(alListo);
  });
  return null;
}

function useModeloDisponible(url: string) {
  const [disponible, setDisponible] = useState<boolean | null>(null);
  useEffect(() => {
    let vivo = true;
    fetch(url, { headers: { Range: "bytes=0-3" }, cache: "no-store" })
      .then(async (respuesta) => {
        if (!respuesta.ok) throw new Error("faltante");
        const bytes = new Uint8Array(await respuesta.arrayBuffer());
        const magia = new TextDecoder().decode(bytes.slice(0, 4));
        if (magia !== "glTF") throw new Error("no-gltf");
        if (vivo) setDisponible(true);
      })
      .catch(() => {
        if (vivo) setDisponible(false);
      });
    return () => {
      vivo = false;
    };
  }, [url]);
  return disponible;
}

class TopeDeModelo extends Component<{ fallback: ReactNode; children: ReactNode }, { roto: boolean }> {
  state = { roto: false };
  static getDerivedStateFromError() {
    return { roto: true };
  }
  render() {
    return this.state.roto ? this.props.fallback : this.props.children;
  }
}
