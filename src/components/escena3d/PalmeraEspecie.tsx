import { useMemo } from "react";
import { DoubleSide, Quaternion, Vector3 } from "three";
import type { SpecEspecie3d } from "../../data/especies3d";
import { hashTexto, rng } from "../../lib/especies3d";
import { texturaFronda, texturaFrondaSeca } from "../../lib/texturasPalma";

type Props = {
  spec: SpecEspecie3d;
  altura: number;
  vista: boolean;
  id: string;
};

type TalloLayout = { x: number; z: number; escala: number; giro: number };

type FrondaLayout = { yaw: number; pitch: number; roll: number; largo: number; ancho: number; seca?: boolean };

export function PalmeraEspecie({ spec, altura, vista, id }: Props) {
  const tallos = useMemo(() => disponerTallos(spec, id), [spec, id]);
  const colorHoja = mezclar(spec.hojas.color, "#5eb85a", vista ? 0.38 : 0.22);

  return (
    <group>
      {tallos.map((tallo, indice) => (
        <group key={indice} position={[tallo.x, 0, tallo.z]} rotation={[0, tallo.giro, 0]} scale={tallo.escala}>
          <TalloPalmera spec={spec} altura={altura} colorHoja={colorHoja} id={`${id}-${indice}`} />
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

function TalloPalmera({
  spec,
  altura,
  colorHoja,
  id,
}: {
  spec: SpecEspecie3d;
  altura: number;
  colorHoja: string;
  id: string;
}) {
  const semilla = hashTexto(id);
  const yBase = spec.zancos ? spec.zancos.altoRel * altura : 0;
  const altoTronco = spec.tronco.altoRel * altura;
  const radio = Math.max(0.04, spec.tronco.radioRel * altura);
  const yCopa = yBase + altoTronco;
  const yCapitel = spec.tronco.colorCapitel ? spec.tronco.capitelRel! * altura : 0;

  return (
    <group>
      {spec.zancos ? <Zancos spec={spec.zancos} altura={altura} /> : null}
      <Fuste spec={spec} yBase={yBase} alto={Math.max(0.2, altoTronco - yCapitel)} radio={radio} />
      {spec.tronco.colorCapitel ? (
        <mesh position={[0, yCopa - yCapitel / 2, 0]} castShadow>
          <cylinderGeometry args={[radio * 1.08, radio * 1.14, yCapitel, 10]} />
          <meshStandardMaterial color={spec.tronco.colorCapitel} roughness={0.48} />
        </mesh>
      ) : null}
      {spec.tronco.espinas ? (
        <Espinas spec={spec.tronco.espinas} y0={yBase + 0.15} y1={yCopa - 0.25} radio={radio} semilla={semilla} />
      ) : null}
      {spec.tronco.fibras ? <Fibras spec={spec.tronco.fibras} y={yCopa} radio={radio} altura={altura} /> : null}
      <CopaFrondas spec={spec} color={colorHoja} y={yCopa} semilla={semilla} altura={altura} />
      {spec.fruto ? <Frutos spec={spec.fruto} y={yCopa - 0.12} radio={radio} /> : null}
    </group>
  );
}

function Fuste({
  spec,
  yBase,
  alto,
  radio,
}: {
  spec: SpecEspecie3d;
  yBase: number;
  alto: number;
  radio: number;
}) {
  if (spec.tronco.forma === "abultada") {
    const k = spec.tronco.abultamiento ?? 1.6;
    const h = alto / 3;
    return (
      <group>
        <mesh position={[0, yBase + h / 2, 0]} castShadow>
          <cylinderGeometry args={[radio * 1.12, radio, h, 10]} />
          <meshStandardMaterial color={spec.tronco.color} roughness={0.9} />
        </mesh>
        <mesh position={[0, yBase + h * 1.5, 0]} castShadow>
          <cylinderGeometry args={[radio * k, radio * 1.12, h, 10]} />
          <meshStandardMaterial color={spec.tronco.color} roughness={0.9} />
        </mesh>
        <mesh position={[0, yBase + h * 2.5, 0]} castShadow>
          <cylinderGeometry args={[radio * 0.95, radio * k, h, 10]} />
          <meshStandardMaterial color={spec.tronco.color} roughness={0.9} />
        </mesh>
      </group>
    );
  }
  return (
    <group>
      <mesh position={[0, yBase + alto / 2, 0]} castShadow>
        <cylinderGeometry args={[radio * 0.88, radio * 1.12, alto, 10]} />
        <meshStandardMaterial color={spec.tronco.color} roughness={0.9} />
      </mesh>
      {Array.from({ length: 5 }, (_, i) => (
        <mesh key={i} position={[0, yBase + alto * ((i + 1) / 6), 0]}>
          <cylinderGeometry args={[radio * (1.05 - i * 0.02), radio * (1.08 - i * 0.02), 0.035, 10]} />
          <meshStandardMaterial color="#000000" roughness={1} transparent opacity={0.18} />
        </mesh>
      ))}
      {spec.tronco.basesPersistentes ? (
        <mesh position={[0, yBase + alto * 0.22, 0]} castShadow>
          <cylinderGeometry args={[radio * 1.55, radio * 1.2, alto * 0.4, 8]} />
          <meshStandardMaterial color="#4a3c30" roughness={0.96} />
        </mesh>
      ) : null}
    </group>
  );
}

function Zancos({ spec, altura }: { spec: NonNullable<SpecEspecie3d["zancos"]>; altura: number }) {
  const alto = spec.altoRel * altura;
  const radioCono = spec.abierto ? alto * 0.95 : alto * 0.4;
  const radio = Math.max(0.045, spec.radioRel * altura * 1.35);
  const piezas = Array.from({ length: spec.cantidad }, (_, i) => {
    const a = (i / spec.cantidad) * Math.PI * 2;
    const jitter = spec.abierto ? 0.92 + (i % 3) * 0.06 : 0.8 + (i % 3) * 0.08;
    return cilindroEntre(
      new Vector3(Math.cos(a) * radioCono * jitter, 0.02, Math.sin(a) * radioCono * jitter),
      new Vector3(0, alto, 0),
      radio,
    );
  });
  return (
    <group>
      {piezas.map((pieza, i) => (
        <mesh key={i} position={pieza.position} quaternion={pieza.quaternion} castShadow>
          <cylinderGeometry args={[radio * 0.55, radio, pieza.length, 6]} />
          <meshStandardMaterial color={i < 2 && spec.colorJoven ? spec.colorJoven : spec.color} roughness={0.88} />
        </mesh>
      ))}
    </group>
  );
}

function Espinas({
  spec,
  y0,
  y1,
  radio,
  semilla,
}: {
  spec: NonNullable<SpecEspecie3d["tronco"]["espinas"]>;
  y0: number;
  y1: number;
  radio: number;
  semilla: number;
}) {
  const lista = useMemo(() => {
    const alea = rng(semilla ^ 19);
    const out: { y: number; yaw: number; largo: number }[] = [];
    const anillos = Math.min(spec.anillos, 4);
    const porAnillo = Math.min(spec.porAnillo, 6);
    for (let anillo = 0; anillo < anillos; anillo += 1) {
      const t = anillos === 1 ? 0.5 : anillo / (anillos - 1);
      const y = y0 + t * (y1 - y0);
      for (let i = 0; i < porAnillo; i += 1) {
        out.push({
          y,
          yaw: (i / porAnillo) * Math.PI * 2 + alea() * 0.15,
          largo: spec.largoRel * (5.5 + alea() * 2),
        });
      }
    }
    return out;
  }, [spec, y0, y1, semilla]);
  return (
    <group>
      {lista.map((e, i) => (
        <mesh
          key={i}
          position={[Math.cos(e.yaw) * (radio + e.largo / 2), e.y, Math.sin(e.yaw) * (radio + e.largo / 2)]}
          rotation={[0, -e.yaw, Math.PI / 2]}
        >
          <coneGeometry args={[0.012, e.largo, 4]} />
          <meshStandardMaterial color={spec.color} roughness={0.7} />
        </mesh>
      ))}
    </group>
  );
}

function Fibras({
  spec,
  y,
  radio,
  altura,
}: {
  spec: NonNullable<SpecEspecie3d["tronco"]["fibras"]>;
  y: number;
  radio: number;
  altura: number;
}) {
  const largo = spec.largoRel * altura;
  const n = Math.min(spec.mechones, 10);
  return (
    <group>
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * radio * 1.15, y - largo / 2, Math.sin(a) * radio * 1.15]}
            rotation={[0.25, a, 0.12]}
          >
            <planeGeometry args={[0.12, largo]} />
            <meshStandardMaterial color={spec.color} roughness={1} side={DoubleSide} transparent opacity={0.85} />
          </mesh>
        );
      })}
    </group>
  );
}

function CopaFrondas({
  spec,
  color,
  y,
  semilla,
  altura,
}: {
  spec: SpecEspecie3d;
  color: string;
  y: number;
  semilla: number;
  altura: number;
}) {
  const tex = useMemo(
    () => texturaFronda(spec.hojas.tipo, color, spec.hojas.inclinacion > 0.65),
    [spec.hojas.tipo, color, spec.hojas.inclinacion],
  );
  const texSeca = useMemo(() => (spec.hojas.tipo === "abanico" ? texturaFrondaSeca() : null), [spec.hojas.tipo]);
  const piezas = useMemo(() => disponerFrondas(spec, semilla, altura), [spec, semilla, altura]);
  return (
    <group position={[0, y, 0]}>
      {piezas.map((hoja, i) => (
        <group key={i} rotation={[hoja.pitch, hoja.yaw, hoja.roll]}>
          <mesh position={[0, -hoja.largo / 2, 0.01]} rotation={[0, 0.16, 0]} castShadow>
            <planeGeometry args={[hoja.ancho, hoja.largo]} />
            <meshLambertMaterial map={hoja.seca && texSeca ? texSeca : tex} alphaTest={0.38} side={DoubleSide} />
          </mesh>
          <mesh position={[0, -hoja.largo / 2, -0.01]} rotation={[0, -0.16, 0]} castShadow>
            <planeGeometry args={[hoja.ancho, hoja.largo]} />
            <meshLambertMaterial map={hoja.seca && texSeca ? texSeca : tex} alphaTest={0.38} side={DoubleSide} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function disponerFrondas(spec: SpecEspecie3d, semilla: number, altura: number): FrondaLayout[] {
  const alea = rng(semilla ^ 73);
  const n = spec.hojas.cantidad;
  const largo = spec.hojas.largoRel * altura * 1.08;
  const ancho = spec.hojas.anchoRel * altura;
  const fan = spec.hojas.tipo === "abanico";
  const erect = 1 - spec.hojas.inclinacion;
  const centro = fan ? 1.05 : 0.62 + erect * 0.95;
  const pitchMin = centro - (fan ? 0.32 : 0.4);
  const pitchMax = centro + (fan ? 0.28 : 0.38);
  const out: FrondaLayout[] = [];
  const capas = 2;
  for (let capa = 0; capa < capas; capa += 1) {
    const k = capa === 0 ? 1 : 0.72;
    const nCapa = capa === 0 ? n : Math.max(5, Math.round(n * 0.55));
    for (let i = 0; i < nCapa; i += 1) {
      const t = nCapa === 1 ? 0.5 : i / (nCapa - 1);
      out.push({
        yaw: (i / nCapa) * Math.PI * 2 + capa * 0.31 + alea() * 0.1,
        pitch: pitchMin + t * (pitchMax - pitchMin) + (alea() - 0.5) * 0.12,
        roll: (alea() - 0.5) * 0.14,
        largo: largo * k * (0.9 + alea() * 0.16),
        ancho: ancho * k * (0.88 + alea() * 0.16),
      });
    }
  }
  if (fan) {
    for (let i = 0; i < 2; i += 1) {
      out.push({
        yaw: alea() * Math.PI * 2,
        pitch: 0.28 + alea() * 0.22,
        roll: 0.06,
        largo: largo * 0.9,
        ancho: ancho * 0.82,
        seca: true,
      });
    }
  }
  return out;
}

function Frutos({
  spec,
  y,
  radio,
}: {
  spec: NonNullable<SpecEspecie3d["fruto"]>;
  y: number;
  radio: number;
}) {
  if (spec.estilo === "cabeza") {
    return (
      <mesh position={[radio * 1.4, y - 0.28, radio * 0.3]} castShadow>
        <sphereGeometry args={[0.14, 8, 7]} />
        <meshStandardMaterial color={spec.color} roughness={0.7} />
      </mesh>
    );
  }
  const n = spec.estilo === "cortina" ? 8 : 6;
  return (
    <group position={[0, y, 0]}>
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2;
        const r = spec.estilo === "cortina" ? 0.22 : 0.14;
        const caida = spec.estilo === "cortina" ? 0.45 + (i % 3) * 0.08 : 0.2;
        return (
          <mesh key={i} position={[Math.cos(a) * r, -caida, Math.sin(a) * r]}>
            <sphereGeometry args={[spec.estilo === "cortina" ? 0.045 : 0.038, 6, 5]} />
            <meshStandardMaterial color={spec.color} roughness={0.55} />
          </mesh>
        );
      })}
    </group>
  );
}

function cilindroEntre(a: Vector3, b: Vector3, _radio: number) {
  const dir = b.clone().sub(a);
  const length = dir.length();
  const quaternion = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir.clone().normalize());
  const mid = a.clone().add(b).multiplyScalar(0.5);
  return { position: [mid.x, mid.y, mid.z] as [number, number, number], quaternion, length };
}

function mezclar(a: string, b: string, t: number) {
  const pa = hex(a);
  const pb = hex(b);
  const m = (i: number) => Math.round(pa[i] + (pb[i] - pa[i]) * t);
  return `#${[m(0), m(1), m(2)].map((n) => n.toString(16).padStart(2, "0")).join("")}`;
}

function hex(color: string): [number, number, number] {
  const n = color.replace("#", "");
  return [parseInt(n.slice(0, 2), 16), parseInt(n.slice(2, 4), 16), parseInt(n.slice(4, 6), 16)];
}
