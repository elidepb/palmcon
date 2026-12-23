import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { Vector3 } from "three";
import {
  ALTURA_CAMARA,
  VELOCIDAD_CAMINAR,
  limitarAlRecinto,
  type ModoCamara,
  type MovimientoTactil,
} from "../../lib/escena3d";

const ADELANTE = new Vector3();
const DERECHA = new Vector3();

type Props = {
  modo: ModoCamara;
  movimiento: MovimientoTactil;
  menosMovimiento: boolean;
};

export function Controles({ modo, movimiento, menosMovimiento }: Props) {
  if (modo === "orbita") {
    return (
      <OrbitControls
        makeDefault
        enablePan={false}
        enableDamping={!menosMovimiento}
        dampingFactor={0.08}
        autoRotate={false}
        minDistance={5}
        maxDistance={34}
        minPolarAngle={0.22}
        maxPolarAngle={Math.PI / 2 - 0.08}
        target={[0, 1.1, 0]}
      />
    );
  }
  return <Caminar movimiento={movimiento} />;
}

function Caminar({ movimiento }: { movimiento: MovimientoTactil }) {
  const { camera, gl } = useThree();
  const teclas = useRef({ w: false, a: false, s: false, d: false });
  const yaw = useRef(0);
  const pitch = useRef(0);
  const arrastre = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    camera.position.set(0, ALTURA_CAMARA, 12);
    camera.rotation.order = "YXZ";
    yaw.current = 0;
    pitch.current = 0;
    camera.rotation.set(0, 0, 0);
  }, [camera]);

  useEffect(() => {
    const lienzo = gl.domElement;

    function bajar(evento: PointerEvent) {
      if (evento.pointerType === "mouse" && evento.button !== 0) return;
      arrastre.current = { x: evento.clientX, y: evento.clientY };
      lienzo.setPointerCapture(evento.pointerId);
    }
    function mover(evento: PointerEvent) {
      if (!arrastre.current) return;
      const dx = evento.clientX - arrastre.current.x;
      const dy = evento.clientY - arrastre.current.y;
      arrastre.current = { x: evento.clientX, y: evento.clientY };
      yaw.current -= dx * 0.005;
      pitch.current = Math.min(0.6, Math.max(-0.55, pitch.current - dy * 0.004));
    }
    function soltar(evento: PointerEvent) {
      arrastre.current = null;
      if (lienzo.hasPointerCapture(evento.pointerId)) lienzo.releasePointerCapture(evento.pointerId);
    }
    function tecla(evento: KeyboardEvent, abajo: boolean) {
      const codigo = evento.code;
      if (codigo === "KeyW" || codigo === "ArrowUp") teclas.current.w = abajo;
      else if (codigo === "KeyS" || codigo === "ArrowDown") teclas.current.s = abajo;
      else if (codigo === "KeyA" || codigo === "ArrowLeft") teclas.current.a = abajo;
      else if (codigo === "KeyD" || codigo === "ArrowRight") teclas.current.d = abajo;
      else return;
      evento.preventDefault();
    }
    const bajarTecla = (evento: KeyboardEvent) => tecla(evento, true);
    const soltarTecla = (evento: KeyboardEvent) => tecla(evento, false);

    lienzo.addEventListener("pointerdown", bajar);
    lienzo.addEventListener("pointermove", mover);
    lienzo.addEventListener("pointerup", soltar);
    lienzo.addEventListener("pointercancel", soltar);
    window.addEventListener("keydown", bajarTecla);
    window.addEventListener("keyup", soltarTecla);
    return () => {
      lienzo.removeEventListener("pointerdown", bajar);
      lienzo.removeEventListener("pointermove", mover);
      lienzo.removeEventListener("pointerup", soltar);
      lienzo.removeEventListener("pointercancel", soltar);
      window.removeEventListener("keydown", bajarTecla);
      window.removeEventListener("keyup", soltarTecla);
    };
  }, [gl]);

  useFrame((_, dt) => {
    camera.rotation.set(pitch.current, yaw.current, 0);
    const paso = VELOCIDAD_CAMINAR * Math.min(dt, 0.05);
    camera.getWorldDirection(ADELANTE);
    ADELANTE.y = 0;
    if (ADELANTE.lengthSq() < 0.0001) ADELANTE.set(0, 0, -1);
    else ADELANTE.normalize();
    DERECHA.crossVectors(ADELANTE, camera.up).normalize();

    let x = camera.position.x;
    let z = camera.position.z;
    const adelante = teclas.current.w || movimiento.adelante;
    const atras = teclas.current.s || movimiento.atras;
    const izquierda = teclas.current.a || movimiento.izquierda;
    const derecha = teclas.current.d || movimiento.derecha;
    if (adelante) {
      x += ADELANTE.x * paso;
      z += ADELANTE.z * paso;
    }
    if (atras) {
      x -= ADELANTE.x * paso;
      z -= ADELANTE.z * paso;
    }
    if (derecha) {
      x += DERECHA.x * paso;
      z += DERECHA.z * paso;
    }
    if (izquierda) {
      x -= DERECHA.x * paso;
      z -= DERECHA.z * paso;
    }
    const limitado = limitarAlRecinto(x, z);
    camera.position.set(limitado.x, ALTURA_CAMARA, limitado.z);
  });

  return null;
}
