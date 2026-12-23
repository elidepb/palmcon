import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { BufferAttribute, BufferGeometry, DoubleSide, Group } from "three";
import type { ParadaEnPlano } from "../../lib/escena3d";
import { hashTexto, rng } from "../../lib/especies3d";

type Props = {
  paradas: ParadaEnPlano[];
  sombras: boolean;
  menosMovimiento: boolean;
};

export function Ambiente({ paradas, sombras, menosMovimiento }: Props) {
  return (
    <group>
      <Nubes menosMovimiento={menosMovimiento} />
      <Aves escritorio={sombras} menosMovimiento={menosMovimiento} />
      <Insectos paradas={paradas} cantidad={sombras ? 6 : 4} menosMovimiento={menosMovimiento} />
    </group>
  );
}

function Nubes({ menosMovimiento }: { menosMovimiento: boolean }) {
  const grupo = useRef<Group>(null);
  const nubes = useMemo(
    () => [
      { x: -18, y: 22, z: -16, s: 1.4 },
      { x: 12, y: 24, z: -20, s: 1.1 },
      { x: -6, y: 23.5, z: 18, s: 1.5 },
      { x: 20, y: 21.5, z: 8, s: 1.2 },
      { x: 4, y: 25, z: -8, s: 0.95 },
    ],
    [],
  );
  useFrame((_, dt) => {
    if (menosMovimiento || !grupo.current) return;
    grupo.current.position.x = (grupo.current.position.x + dt * 0.22) % 8;
  });
  return (
    <group ref={grupo}>
      {nubes.map((nube, i) => (
        <group key={i} position={[nube.x, nube.y, nube.z]} scale={[nube.s * 1.8, nube.s * 0.38, nube.s * 1.15]}>
          <mesh>
            <sphereGeometry args={[2.6, 12, 8]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.58} depthWrite={false} fog={false} />
          </mesh>
          <mesh position={[1.7, 0.05, 0.3]}>
            <sphereGeometry args={[1.9, 12, 8]} />
            <meshBasicMaterial color="#fbfaf6" transparent opacity={0.5} depthWrite={false} fog={false} />
          </mesh>
          <mesh position={[-1.5, -0.08, 0.2]}>
            <sphereGeometry args={[1.7, 12, 8]} />
            <meshBasicMaterial color="#f4f1ea" transparent opacity={0.48} depthWrite={false} fog={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

const FORMACION_5: [number, number, number][] = [
  [0, 0, 0],
  [0.85, 0.12, -0.95],
  [-0.9, 0.1, -1],
  [1.55, 0.22, -1.9],
  [-1.6, 0.18, -1.95],
];
const FORMACION_3: [number, number, number][] = [
  [0, 0, 0],
  [0.8, 0.1, -0.9],
  [-0.85, 0.08, -0.95],
];

function Aves({ escritorio, menosMovimiento }: { escritorio: boolean; menosMovimiento: boolean }) {
  const ala = useMemo(() => geometriaAla(), []);
  return (
    <group>
      <Parvada
        ala={ala}
        menosMovimiento={menosMovimiento}
        formacion={escritorio ? FORMACION_5 : FORMACION_3}
        ruta={{ vel: 0.26, fase: 0.5, rx: 13.2, rz: 9.4, y: 10.4 }}
        tono="#2a2724"
      />
      {escritorio ? (
        <Parvada
          ala={ala}
          menosMovimiento={menosMovimiento}
          formacion={FORMACION_3}
          ruta={{ vel: 0.22, fase: 2.8, rx: 10.5, rz: 12, y: 12.1 }}
          tono="#3d3832"
        />
      ) : null}
    </group>
  );
}

/** Ala corta y barrida hacia atrás: se lee como pájaro, no como ala de avión. */
function geometriaAla() {
  const geo = new BufferGeometry();
  geo.setAttribute(
    "position",
    new BufferAttribute(
      new Float32Array([0, 0.02, 0, 0.38, 0.045, -0.06, 0.07, -0.025, 0.014, 0, 0.02, 0, 0.07, -0.025, 0.014, 0.38, 0.045, -0.06]),
      3,
    ),
  );
  geo.computeVertexNormals();
  return geo;
}

/** Ambas alas: V alta → línea casi horizontal. Nunca en sentido opuesto. */
function elevacionAleteo(p: number) {
  const ve = 0.58;
  const linea = 0.06;
  if (p < 0.08) return ve;
  if (p < 0.5) {
    const u = (p - 0.08) / 0.42;
    return ve + (linea - ve) * u * u * (3 - 2 * u);
  }
  if (p < 0.58) return linea;
  const u = (p - 0.58) / 0.42;
  return linea + (ve - linea) * u * u * (3 - 2 * u);
}

function Parvada({
  ala,
  menosMovimiento,
  formacion,
  ruta,
  tono,
}: {
  ala: BufferGeometry;
  menosMovimiento: boolean;
  formacion: [number, number, number][];
  ruta: { vel: number; fase: number; rx: number; rz: number; y: number };
  tono: string;
}) {
  const grupo = useRef<Group>(null);
  useFrame((estado) => {
    const g = grupo.current;
    if (!g) return;
    const t = menosMovimiento ? ruta.fase : estado.clock.elapsedTime * ruta.vel + ruta.fase;
    const x = Math.sin(t) * ruta.rx;
    const z = Math.cos(t) * ruta.rz;
    const y = ruta.y + Math.sin(t * 0.9) * 0.35;
    const t2 = t + 0.04;
    g.position.set(x, y, z);
    g.rotation.order = "YXZ";
    g.rotation.y = Math.atan2(Math.sin(t2) * ruta.rx - x, Math.cos(t2) * ruta.rz - z);
    g.rotation.x = 0.08;
    g.rotation.z = 0;
  });
  return (
    <group ref={grupo}>
      {formacion.map((offset, i) => (
        <Ave
          key={i}
          offset={offset}
          menosMovimiento={menosMovimiento}
          ala={ala}
          tono={tono}
          faseAleteo={i * 0.07}
          freq={3.55 + i * 0.06}
        />
      ))}
    </group>
  );
}

function Ave({
  offset,
  menosMovimiento,
  ala,
  tono,
  faseAleteo,
  freq,
}: {
  offset: [number, number, number];
  menosMovimiento: boolean;
  ala: BufferGeometry;
  tono: string;
  faseAleteo: number;
  freq: number;
}) {
  const alaIzq = useRef<Group>(null);
  const alaDer = useRef<Group>(null);
  useFrame((estado) => {
    const izq = alaIzq.current;
    const der = alaDer.current;
    if (!izq || !der) return;
    const p = menosMovimiento ? 0.15 : ((estado.clock.elapsedTime * freq + faseAleteo) % 1 + 1) % 1;
    const elev = elevacionAleteo(p);
    izq.rotation.z = elev;
    der.rotation.z = elev;
  });
  return (
    <group position={offset} scale={1.45}>
      <mesh scale={[0.7, 0.65, 1.15]}>
        <sphereGeometry args={[0.042, 7, 5]} />
        <meshBasicMaterial color={tono} />
      </mesh>
      <mesh position={[0.012, 0.002, -0.06]} rotation={[0.9, 0.35, 0.2]}>
        <planeGeometry args={[0.045, 0.03]} />
        <meshBasicMaterial color={tono} side={DoubleSide} />
      </mesh>
      <mesh position={[-0.012, 0.002, -0.06]} rotation={[0.9, -0.35, -0.2]}>
        <planeGeometry args={[0.045, 0.03]} />
        <meshBasicMaterial color={tono} side={DoubleSide} />
      </mesh>
      <group ref={alaIzq} position={[-0.012, 0.008, 0]}>
        <group scale={[-1, 1, 1]}>
          <mesh geometry={ala}>
            <meshBasicMaterial color={tono} side={DoubleSide} />
          </mesh>
        </group>
      </group>
      <group ref={alaDer} position={[0.012, 0.008, 0]}>
        <mesh geometry={ala}>
          <meshBasicMaterial color={tono} side={DoubleSide} />
        </mesh>
      </group>
    </group>
  );
}

function Insectos({
  paradas,
  cantidad,
  menosMovimiento,
}: {
  paradas: ParadaEnPlano[];
  cantidad: number;
  menosMovimiento: boolean;
}) {
  const origenes = useMemo(() => {
    const alea = rng(hashTexto(paradas.map((p) => p.parada.codigo).join("|") || "vacío"));
    return Array.from({ length: cantidad }, (_, i) => {
      const parada = paradas[i % Math.max(1, paradas.length)];
      return {
        x: (parada?.x ?? 0) + (alea() - 0.5) * 0.9,
        y: 1.4 + alea() * 1.2,
        z: (parada?.z ?? 0) + (alea() - 0.5) * 0.9,
        fase: alea() * Math.PI * 2,
      };
    });
  }, [paradas, cantidad]);
  return (
    <group>
      {origenes.map((origen, i) => (
        <Abeja key={i} origen={origen} menosMovimiento={menosMovimiento} />
      ))}
    </group>
  );
}

function Abeja({
  origen,
  menosMovimiento,
}: {
  origen: { x: number; y: number; z: number; fase: number };
  menosMovimiento: boolean;
}) {
  const grupo = useRef<Group>(null);
  useFrame((estado) => {
    if (!grupo.current) return;
    const t = menosMovimiento ? origen.fase : estado.clock.elapsedTime * 1.6 + origen.fase;
    grupo.current.position.set(
      origen.x + Math.sin(t) * 0.22,
      origen.y + Math.sin(t * 2.1) * 0.1,
      origen.z + Math.cos(t * 0.9) * 0.22,
    );
  });
  return (
    <group ref={grupo}>
      <mesh>
        <sphereGeometry args={[0.018, 6, 5]} />
        <meshStandardMaterial color="#d8b02a" roughness={0.45} />
      </mesh>
    </group>
  );
}
