import { Canvas, useLoader } from "@react-three/fiber";
import { Suspense } from "react";
import {
  BackSide,
  LinearMipmapLinearFilter,
  LinearFilter,
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  type WebGLProgramParametersWithUniforms,
} from "three";
import { MITAD_RECINTO, type ModoCamara, type MovimientoTactil, type ParadaEnPlano } from "../../lib/escena3d";
import { Ambiente } from "./Ambiente";
import { Controles } from "./Controles";
import { Parada3d } from "./Parada3d";
import { PalmerasConCatalogo } from "./PalmeraInstanciada";

/** Verdes del tema: --bg, --green, --sage, --hoja-1. */
const CIELO = "#9ec4e8";
const NIEBLA = "#c5d8ec";
const SUELO = "#4d7a38";
const CERCA = "#5c4a38";
const SOL = "#ffe08a";
const HALO = "#ffd56a";
const LUZ_SOL = "#fff1c2";
const POS_SOL: [number, number, number] = [-6, 10.2, -22];

type Props = {
  modo: ModoCamara;
  movimiento: MovimientoTactil;
  paradas: ParadaEnPlano[];
  sombras: boolean;
  menosMovimiento: boolean;
  alPrimerFrame: () => void;
};

export default function Escena({ modo, movimiento, paradas, sombras, menosMovimiento, alPrimerFrame }: Props) {
  return (
    <Canvas
      camera={{ fov: 55, near: 0.1, far: 120, position: [12, 7.2, 18] }}
      dpr={[1, 1.5]}
      shadows={sombras}
      gl={{ antialias: sombras, alpha: false, powerPreference: sombras ? "high-performance" : "low-power" }}
      style={{ background: NIEBLA, display: "block" }}
    >
      <color attach="background" args={[NIEBLA]} />
      <fogExp2 attach="fog" args={[NIEBLA, 0.016]} />
      <hemisphereLight args={[CIELO, "#3a6a32", 1.05]} />
      <ambientLight color="#e8f0d8" intensity={0.55} />
      <Sol sombras={sombras} />
      <Suspense fallback={<SueloLiso />}>
        <Suelo />
      </Suspense>
      <Cerca />
      <Ambiente paradas={paradas} sombras={sombras} menosMovimiento={menosMovimiento} />
      <PalmerasConCatalogo alListo={alPrimerFrame}>
        {(catalogo) =>
          paradas.map((colocada) => (
            <Parada3d key={colocada.parada.codigo} colocada={colocada} catalogo={catalogo} />
          ))
        }
      </PalmerasConCatalogo>
      <Controles key={modo} modo={modo} movimiento={movimiento} menosMovimiento={menosMovimiento} />
    </Canvas>
  );
}

function Sol({ sombras }: { sombras: boolean }) {
  return (
    <group position={POS_SOL}>
      <directionalLight
        color={LUZ_SOL}
        intensity={2.05}
        castShadow={sombras}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        shadow-camera-near={1}
        shadow-camera-far={80}
        shadow-camera-left={-24}
        shadow-camera-right={24}
        shadow-camera-top={24}
        shadow-camera-bottom={-24}
      />
      <pointLight color={LUZ_SOL} intensity={2.4} distance={70} decay={2} />
      <mesh renderOrder={-1}>
        <sphereGeometry args={[2.6, 28, 28]} />
        <meshBasicMaterial color={SOL} fog={false} />
      </mesh>
      <mesh renderOrder={-2}>
        <sphereGeometry args={[5.4, 28, 28]} />
        <meshBasicMaterial color={HALO} transparent opacity={0.38} fog={false} depthWrite={false} />
      </mesh>
      <mesh renderOrder={-3}>
        <sphereGeometry args={[8.6, 28, 28]} />
        <meshBasicMaterial color="#f3f0e8" transparent opacity={0.16} fog={false} depthWrite={false} />
      </mesh>
    </group>
  );
}

function SueloLiso() {
  const lado = MITAD_RECINTO * 2 + 8;
  return (
    <group>
      <Cielo />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[lado, lado]} />
        <meshStandardMaterial color={SUELO} roughness={0.92} />
      </mesh>
    </group>
  );
}

function Suelo() {
  const lado = MITAD_RECINTO * 2 + 8;
  const [cesped, normal] = useLoader(TextureLoader, ["/texturas/cesped.jpg", "/texturas/cesped-n.jpg"]);
  cesped.wrapS = cesped.wrapT = RepeatWrapping;
  cesped.repeat.set(1, 1);
  cesped.colorSpace = SRGBColorSpace;
  cesped.anisotropy = 16;
  cesped.minFilter = LinearMipmapLinearFilter;
  cesped.magFilter = LinearFilter;
  normal.wrapS = normal.wrapT = RepeatWrapping;
  normal.repeat.set(12, 12);
  normal.colorSpace = NoColorSpace;
  normal.anisotropy = 16;
  return (
    <group>
      <Cielo />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[lado, lado]} />
        <meshStandardMaterial
          map={cesped}
          normalMap={normal}
          normalScale={[0.72, 0.72]}
          roughness={0.95}
          color="#c8d6b4"
          onBeforeCompile={parchearCesped}
          customProgramCacheKey={() => "cesped-dual"}
        />
      </mesh>
    </group>
  );
}

/** Dos escalas de UV + un tinte verde para que el césped no se lea como musgo ni como lima. */
function parchearCesped(shader: WebGLProgramParametersWithUniforms) {
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <map_fragment>",
    `
    #ifdef USE_MAP
      vec2 uvA = vMapUv * 12.5;
      vec2 uvB = vec2(vMapUv.x * 5.8 + vMapUv.y * 7.6, vMapUv.y * 5.8 - vMapUv.x * 7.6);
      vec4 texA = texture2D(map, uvA);
      vec4 texB = texture2D(map, uvB);
      vec4 sampledDiffuseColor = mix(texA, texB, 0.4);
      vec3 g = sampledDiffuseColor.rgb;
      g *= vec3(0.84, 1.02, 0.78);
      float mottled = 0.9 + 0.14 * sin(vMapUv.x * 19.0) * sin(vMapUv.y * 15.5);
      sampledDiffuseColor.rgb = g * mottled;
      diffuseColor *= sampledDiffuseColor;
    #endif
    `,
  );
}

function Cielo() {
  return (
    <mesh>
      <sphereGeometry args={[78, 24, 16]} />
      <meshBasicMaterial color={CIELO} side={BackSide} fog={false} />
    </mesh>
  );
}

function Cerca() {
  const m = MITAD_RECINTO;
  const alto = 1.15;
  const grosor = 0.16;
  const largo = m * 2;
  const y = alto / 2;
  return (
    <group>
      <mesh position={[0, y, -m]}>
        <boxGeometry args={[largo, alto, grosor]} />
        <meshStandardMaterial color={CERCA} roughness={0.9} />
      </mesh>
      <mesh position={[0, y, m]}>
        <boxGeometry args={[largo, alto, grosor]} />
        <meshStandardMaterial color={CERCA} roughness={0.9} />
      </mesh>
      <mesh position={[-m, y, 0]}>
        <boxGeometry args={[grosor, alto, largo]} />
        <meshStandardMaterial color={CERCA} roughness={0.9} />
      </mesh>
      <mesh position={[m, y, 0]}>
        <boxGeometry args={[grosor, alto, largo]} />
        <meshStandardMaterial color={CERCA} roughness={0.9} />
      </mesh>
    </group>
  );
}
