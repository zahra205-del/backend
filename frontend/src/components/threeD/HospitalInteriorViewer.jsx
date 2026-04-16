import { Component, Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, OrbitControls, Text as DreiText, useProgress } from '@react-three/drei';
import * as THREE from 'three';

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

function resolveWebGLConfig() {
  if (typeof document === 'undefined') {
    return null;
  }

  const candidates = [
    { antialias: true, powerPreference: 'high-performance' },
    { antialias: false, stencil: false, depth: true, powerPreference: 'high-performance' },
    { antialias: false, stencil: false, depth: true, powerPreference: 'low-power' },
  ];

  try {
    for (const attrs of candidates) {
      let renderer;

      try {
        const canvas = document.createElement('canvas');
        renderer = new THREE.WebGLRenderer({ canvas, ...attrs });
        renderer.dispose();
        return attrs;
      } catch {
        try {
          renderer?.dispose();
        } catch {
          // Ignore renderer disposal failure and continue probing.
        }
      }
    }

    return null;
  } catch {
    return null;
  }
}

function supportsTroikaText() {
  if (typeof document === 'undefined') {
    return false;
  }

  try {
    const canvas = document.createElement('canvas');
    const gl2 = canvas.getContext('webgl2');

    if (gl2) {
      return true;
    }

    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    if (!gl) {
      return false;
    }

    return Boolean(gl.getExtension('ANGLE_instanced_arrays'));
  } catch {
    return false;
  }
}

const TROIKA_TEXT_ENABLED = supportsTroikaText();

function SceneText(props) {
  if (!TROIKA_TEXT_ENABLED) {
    return null;
  }

  return <DreiText {...props} />;
}

class SceneErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    // Keep UI responsive even if Three.js fails at runtime.
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }

    return this.props.children;
  }
}

function InteriorFallbackPanel({ reason }) {
  return (
    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#e7edf3] via-[#dde6ee] to-[#d3dee8] px-4 text-center">
      <div className="max-w-md rounded-2xl border border-slate-200 bg-white/90 px-5 py-4 shadow-sm ring-1 ring-slate-900/5">
        <p className="text-sm font-semibold text-slate-800">Le rendu 3D est momentanement indisponible.</p>
        <p className="mt-2 text-xs text-slate-600">{reason || 'Un mode simplifie est affiche pour eviter l ecran blanc.'}</p>
      </div>
    </div>
  );
}

const zoneColors = {
  accueil: '#22d3ee',
  consultation: '#0ea5e9',
  imagerie: '#2563eb',
  urgences: '#dc2626',
  pharmacie: '#10b981',
  hospitalisation: '#b45309',
};

function Loader() {
  const { progress } = useProgress();

  return (
    <Html center>
      <div className="rounded-xl bg-white/90 px-4 py-3 text-xs font-semibold text-slate-700 shadow-lg ring-1 ring-slate-900/10 backdrop-blur">
        Chargement interieur {progress.toFixed(0)}%
      </div>
    </Html>
  );
}

function FocusCameraRig({ controlsRef, cameraPreset, resetSignal }) {
  const { camera } = useThree();
  const fromPositionRef = useRef(new THREE.Vector3());
  const fromTargetRef = useRef(new THREE.Vector3());
  const targetPositionRef = useRef(new THREE.Vector3(...(cameraPreset?.position || [0, 9, 14])));
  const targetLookAtRef = useRef(new THREE.Vector3(...(cameraPreset?.target || [0, 1.6, -2.3])));
  const progressRef = useRef(1);
  const durationRef = useRef(0.7);

  const startTransition = (immediate = false) => {
    fromPositionRef.current.copy(camera.position);
    if (controlsRef.current) {
      fromTargetRef.current.copy(controlsRef.current.target);
    } else {
      fromTargetRef.current.copy(targetLookAtRef.current);
    }

    if (immediate) {
      camera.position.copy(targetPositionRef.current);
      if (controlsRef.current) {
        controlsRef.current.target.copy(targetLookAtRef.current);
        controlsRef.current.update();
      }
      progressRef.current = 1;
      return;
    }

    progressRef.current = 0;
  };

  useEffect(() => {
    if (!cameraPreset) {
      return;
    }

    targetPositionRef.current.set(...cameraPreset.position);
    targetLookAtRef.current.set(...cameraPreset.target);

    durationRef.current = resetSignal > 0 ? 0.38 : 0.85;
    startTransition(false);
    camera.updateProjectionMatrix();
  }, [camera, cameraPreset, controlsRef, resetSignal]);

  useFrame((_, delta) => {
    if (progressRef.current >= 1) {
      return;
    }

    progressRef.current = Math.min(1, progressRef.current + delta / durationRef.current);
    const t = progressRef.current;
    const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

    camera.position.lerpVectors(fromPositionRef.current, targetPositionRef.current, eased);

    if (controlsRef.current) {
      controlsRef.current.target.lerpVectors(fromTargetRef.current, targetLookAtRef.current, eased);
      controlsRef.current.update();
    }
  });

  return null;
}

function CameraSafetyRig({ controlsRef, cameraBounds }) {
  const { camera } = useThree();

  useFrame(() => {
    if (!cameraBounds) {
      return;
    }

    const minY = cameraBounds.minY ?? 1.02;
    const maxY = cameraBounds.maxY ?? 4.6;
    const minX = cameraBounds.minX ?? -12;
    const maxX = cameraBounds.maxX ?? 12;
    const minZ = cameraBounds.minZ ?? -12;
    const maxZ = cameraBounds.maxZ ?? 12;

    camera.position.set(
      clamp(camera.position.x, minX, maxX),
      clamp(camera.position.y, minY, maxY),
      clamp(camera.position.z, minZ, maxZ)
    );

    if (controlsRef.current) {
      const targetMinY = cameraBounds.targetMinY ?? 0.72;
      const targetMaxY = cameraBounds.targetMaxY ?? 2.55;

      controlsRef.current.target.y = clamp(controlsRef.current.target.y, targetMinY, targetMaxY);
      controlsRef.current.target.x = clamp(controlsRef.current.target.x, minX, maxX);
      controlsRef.current.target.z = clamp(controlsRef.current.target.z, minZ, maxZ);
    }
  });

  return null;
}

function buildRoofCutawaySegments(activeRoom) {
  const roofWidth = 14.8;
  const roofDepth = 16.8;
  const roofCenterZ = -2.6;

  const xMin = -roofWidth / 2;
  const xMax = roofWidth / 2;
  const zMin = roofCenterZ - roofDepth / 2;
  const zMax = roofCenterZ + roofDepth / 2;

  if (!activeRoom) {
    return [{ x: 0, z: roofCenterZ, width: roofWidth, depth: roofDepth }];
  }

  const [roomX, , roomZ] = activeRoom.pos;
  const [roomWidth, , roomDepth] = activeRoom.size;
  const openingPadX = 1;
  const openingPadZ = 1;

  const openingXMin = clamp(roomX - roomWidth * 0.5 - openingPadX, xMin, xMax);
  const openingXMax = clamp(roomX + roomWidth * 0.5 + openingPadX, xMin, xMax);
  const openingZMin = clamp(roomZ - roomDepth * 0.5 - openingPadZ, zMin, zMax);
  const openingZMax = clamp(roomZ + roomDepth * 0.5 + openingPadZ, zMin, zMax);

  if (!(openingXMin < openingXMax && openingZMin < openingZMax)) {
    return [{ x: 0, z: roofCenterZ, width: roofWidth, depth: roofDepth }];
  }

  const segments = [];

  if (openingXMin > xMin + 0.02) {
    segments.push({
      x: (xMin + openingXMin) * 0.5,
      z: roofCenterZ,
      width: openingXMin - xMin,
      depth: roofDepth,
    });
  }

  if (openingXMax < xMax - 0.02) {
    segments.push({
      x: (openingXMax + xMax) * 0.5,
      z: roofCenterZ,
      width: xMax - openingXMax,
      depth: roofDepth,
    });
  }

  const middleXMin = Math.max(xMin, openingXMin);
  const middleXMax = Math.min(xMax, openingXMax);
  const middleWidth = middleXMax - middleXMin;

  if (middleWidth > 0.04 && openingZMin > zMin + 0.02) {
    segments.push({
      x: (middleXMin + middleXMax) * 0.5,
      z: (zMin + openingZMin) * 0.5,
      width: middleWidth,
      depth: openingZMin - zMin,
    });
  }

  if (middleWidth > 0.04 && openingZMax < zMax - 0.02) {
    segments.push({
      x: (middleXMin + middleXMax) * 0.5,
      z: (openingZMax + zMax) * 0.5,
      width: middleWidth,
      depth: zMax - openingZMax,
    });
  }

  return segments.filter((segment) => segment.width > 0.04 && segment.depth > 0.04);
}

function WallSign({ position, text, color = '#334155' }) {
  return (
    <group position={position}>
      <mesh>
        <boxGeometry args={[1.9, 0.42, 0.05]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.48} metalness={0.08} />
      </mesh>
      <SceneText
        position={[0, 0, 0.03]}
        fontSize={0.1}
        color={color}
        anchorX="center"
        anchorY="middle"
        renderOrder={30}
        material-depthTest={false}
      >
        {text}
      </SceneText>
    </group>
  );
}

function InfoKiosk({ position, materialSet }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.66, 0]} castShadow receiveShadow material={materialSet.metal}>
        <boxGeometry args={[0.38, 1.32, 0.26]} />
      </mesh>
      <mesh position={[0, 1.18, 0.14]} castShadow receiveShadow material={materialSet.zoneActive.accueil}>
        <boxGeometry args={[0.28, 0.52, 0.06]} />
      </mesh>
      <mesh position={[0, 0.05, 0]} castShadow receiveShadow material={materialSet.neutralSoft}>
        <boxGeometry args={[0.55, 0.08, 0.4]} />
      </mesh>
    </group>
  );
}

function SlidingDoor({ position, width = 2, materialSet }) {
  return (
    <group position={position}>
      <mesh position={[-width * 0.26, 1.15, 0]} material={materialSet.glass}>
        <boxGeometry args={[width * 0.48, 2.12, 0.04]} />
      </mesh>
      <mesh position={[width * 0.26, 1.15, 0]} material={materialSet.glass}>
        <boxGeometry args={[width * 0.48, 2.12, 0.04]} />
      </mesh>
      <mesh position={[0, 2.28, 0]} castShadow receiveShadow material={materialSet.metal}>
        <boxGeometry args={[width + 0.3, 0.08, 0.08]} />
      </mesh>
    </group>
  );
}

function DoorLeaf({ position, materialSet, label }) {
  return (
    <group position={position}>
      <mesh castShadow receiveShadow material={materialSet.whitePanel}>
        <boxGeometry args={[0.86, 2.06, 0.08]} />
      </mesh>
      <mesh position={[0.24, 0, 0.05]} castShadow receiveShadow material={materialSet.metal}>
        <boxGeometry args={[0.04, 0.2, 0.05]} />
      </mesh>
      <SceneText
        position={[0, 0.65, 0.05]}
        fontSize={0.08}
        color="#475569"
        anchorX="center"
        anchorY="middle"
        renderOrder={30}
        material-depthTest={false}
      >
        {label}
      </SceneText>
    </group>
  );
}

function MonitorScreen({ position, materialSet, tint = 'consultation' }) {
  return (
    <group position={position}>
      <mesh castShadow receiveShadow material={materialSet.metal}>
        <boxGeometry args={[0.7, 0.5, 0.08]} />
      </mesh>
      <mesh position={[0, 0, 0.05]} castShadow receiveShadow material={materialSet.zoneActive[tint] || materialSet.zoneActive.consultation}>
        <boxGeometry args={[0.62, 0.42, 0.02]} />
      </mesh>
      <mesh position={[0, -0.32, 0]} castShadow receiveShadow material={materialSet.metal}>
        <boxGeometry args={[0.08, 0.6, 0.08]} />
      </mesh>
    </group>
  );
}

function IVStand({ position, materialSet }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.75, 0]} castShadow receiveShadow material={materialSet.metal}>
        <cylinderGeometry args={[0.03, 0.03, 1.5, 12]} />
      </mesh>
      <mesh position={[0, 1.55, 0]} castShadow receiveShadow material={materialSet.metal}>
        <boxGeometry args={[0.36, 0.03, 0.03]} />
      </mesh>
      <mesh position={[0.14, 1.36, 0]} castShadow receiveShadow material={materialSet.glass}>
        <boxGeometry args={[0.1, 0.24, 0.04]} />
      </mesh>
      <mesh position={[0, 0.06, 0]} castShadow receiveShadow material={materialSet.neutralSoft}>
        <cylinderGeometry args={[0.18, 0.18, 0.06, 16]} />
      </mesh>
    </group>
  );
}

function CeilingStripLights({ position, length = 3.2, count = 3, material }) {
  const start = -((count - 1) * (length + 0.42)) / 2;
  return (
    <group position={position}>
      {Array.from({ length: count }).map((_, index) => (
        <mesh key={`ceiling-light-${index}`} position={[start + index * (length + 0.42), 0, 0]} material={material}>
          <boxGeometry args={[length, 0.03, 0.2]} />
        </mesh>
      ))}
    </group>
  );
}

function RoomShell({ zoneKey, position, size, materialSet, activeZone }) {
  const [width, height, depth] = size;
  const wallThickness = 0.1;
  const isActive = activeZone === zoneKey;
  const activeMaterial = activeZone === zoneKey ? materialSet.zoneActive[zoneKey] : materialSet.zoneBase[zoneKey];
  const shellWallMaterial = isActive ? materialSet.wallCutaway : materialSet.wallGhost;
  const shellTrimMaterial = isActive ? materialSet.wallTrimFocus : materialSet.wallTrimGhost;
  const frontGlassMaterial = isActive ? materialSet.glassFocus : materialSet.glassGhost;

  return (
    <group position={position}>
      <mesh position={[0, 0.03, 0]} castShadow receiveShadow material={materialSet.roomFloor}>
        <boxGeometry args={[width, 0.06, depth]} />
      </mesh>

      <mesh position={[0, height * 0.5, -depth * 0.5 + wallThickness * 0.5]} castShadow receiveShadow material={shellWallMaterial}>
        <boxGeometry args={[width, height, wallThickness]} />
      </mesh>
      <mesh position={[-width * 0.5 + wallThickness * 0.5, height * 0.5, 0]} castShadow receiveShadow material={shellWallMaterial}>
        <boxGeometry args={[wallThickness, height, depth]} />
      </mesh>
      <mesh position={[width * 0.5 - wallThickness * 0.5, height * 0.5, 0]} castShadow receiveShadow material={shellWallMaterial}>
        <boxGeometry args={[wallThickness, height, depth]} />
      </mesh>
      <mesh position={[0, height + 0.07, 0]} receiveShadow material={shellTrimMaterial}>
        <boxGeometry args={[width + 0.12, 0.14, depth + 0.12]} />
      </mesh>

      <mesh position={[0, height + 0.12, depth * 0.5 - 0.05]} material={activeMaterial}>
        <boxGeometry args={[width * 0.92, 0.07, 0.09]} />
      </mesh>

      <mesh position={[-width * 0.33, 1.25, depth * 0.5 - 0.02]} material={frontGlassMaterial}>
        <boxGeometry args={[width * 0.26, 2.2, 0.07]} />
      </mesh>
      <mesh position={[width * 0.33, 1.25, depth * 0.5 - 0.02]} material={frontGlassMaterial}>
        <boxGeometry args={[width * 0.26, 2.2, 0.07]} />
      </mesh>
    </group>
  );
}

function QueuePost({ position, materialSet }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.45, 0]} castShadow receiveShadow material={materialSet.metal}>
        <cylinderGeometry args={[0.05, 0.05, 0.9, 14]} />
      </mesh>
      <mesh position={[0, 0.92, 0]} castShadow receiveShadow material={materialSet.metal}>
        <cylinderGeometry args={[0.09, 0.09, 0.05, 14]} />
      </mesh>
      <mesh position={[0, 0.9, 0]} castShadow receiveShadow material={materialSet.neutralSoft}>
        <sphereGeometry args={[0.06, 12, 12]} />
      </mesh>
    </group>
  );
}

function DoorPortal({ position, width = 1.2, materialSet, activeMaterial }) {
  return (
    <group position={position}>
      <mesh position={[0, 1.15, 0]} castShadow receiveShadow material={materialSet.metal}>
        <boxGeometry args={[width + 0.22, 2.3, 0.08]} />
      </mesh>
      <mesh position={[0, 1.15, 0.05]} material={materialSet.glassDark}>
        <boxGeometry args={[width, 2.08, 0.04]} />
      </mesh>
      <mesh position={[0, 2.28, 0.05]} material={activeMaterial}>
        <boxGeometry args={[width * 0.85, 0.08, 0.04]} />
      </mesh>
    </group>
  );
}

function SeatRow({ position, materialSet, seats = 3 }) {
  const startX = -((seats - 1) * 0.78) / 2;
  return (
    <group position={position}>
      {Array.from({ length: seats }).map((_, index) => (
        <group key={`seat-${index}`} position={[startX + index * 0.78, 0, 0]}>
          <mesh position={[0, 0.4, 0]} castShadow receiveShadow material={materialSet.seat}>
            <boxGeometry args={[0.62, 0.08, 0.56]} />
          </mesh>
          <mesh position={[0, 0.72, -0.23]} castShadow receiveShadow material={materialSet.seat}>
            <boxGeometry args={[0.62, 0.56, 0.08]} />
          </mesh>
          <mesh position={[-0.24, 0.19, 0]} castShadow receiveShadow material={materialSet.metal}>
            <boxGeometry args={[0.06, 0.38, 0.48]} />
          </mesh>
          <mesh position={[0.24, 0.19, 0]} castShadow receiveShadow material={materialSet.metal}>
            <boxGeometry args={[0.06, 0.38, 0.48]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Stretcher({ position, materialSet }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.53, 0]} castShadow receiveShadow material={materialSet.whitePanel}>
        <boxGeometry args={[1.7, 0.14, 0.78]} />
      </mesh>
      <mesh position={[0, 0.69, 0]} castShadow receiveShadow material={materialSet.accentRed}>
        <boxGeometry args={[1.7, 0.05, 0.78]} />
      </mesh>
      {[-0.65, 0.65].map((x) => (
        <mesh key={`wheel-${x}`} position={[x, 0.2, 0.29]} castShadow receiveShadow material={materialSet.metal}>
          <cylinderGeometry args={[0.08, 0.08, 0.06, 16]} />
        </mesh>
      ))}
      {[-0.65, 0.65].map((x) => (
        <mesh key={`wheel-back-${x}`} position={[x, 0.2, -0.29]} castShadow receiveShadow material={materialSet.metal}>
          <cylinderGeometry args={[0.08, 0.08, 0.06, 16]} />
        </mesh>
      ))}
    </group>
  );
}

function HospitalBed({ position, materialSet, rotation = [0, 0, 0] }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0.32, 0]} castShadow receiveShadow material={materialSet.metal}>
        <boxGeometry args={[1.9, 0.12, 0.86]} />
      </mesh>
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow material={materialSet.whitePanel}>
        <boxGeometry args={[1.78, 0.16, 0.78]} />
      </mesh>
      <mesh position={[0, 0.52, 0.26]} castShadow receiveShadow material={materialSet.neutralSoft}>
        <boxGeometry args={[1.68, 0.08, 0.3]} />
      </mesh>
      <mesh position={[0, 0.6, -0.28]} castShadow receiveShadow material={materialSet.whitePanel}>
        <boxGeometry args={[1.68, 0.06, 0.22]} />
      </mesh>
      {[-0.78, 0.78].map((x) => (
        <mesh key={`bed-leg-${x}`} position={[x, 0.12, 0.32]} castShadow receiveShadow material={materialSet.metal}>
          <cylinderGeometry args={[0.06, 0.06, 0.24, 12]} />
        </mesh>
      ))}
      {[-0.78, 0.78].map((x) => (
        <mesh key={`bed-leg-back-${x}`} position={[x, 0.12, -0.32]} castShadow receiveShadow material={materialSet.metal}>
          <cylinderGeometry args={[0.06, 0.06, 0.24, 12]} />
        </mesh>
      ))}
    </group>
  );
}

function ClinicalCurtain({ position, width = 1.8, materialSet }) {
  return (
    <group position={position}>
      <mesh position={[0, 1.65, 0]} castShadow receiveShadow material={materialSet.metal}>
        <boxGeometry args={[width, 0.06, 0.06]} />
      </mesh>
      <mesh position={[0, 0.95, 0]} material={materialSet.curtain}>
        <boxGeometry args={[width, 1.4, 0.03]} />
      </mesh>
    </group>
  );
}

function ShelfRack({ position, materialSet, columns = 4 }) {
  const startX = -((columns - 1) * 0.62) / 2;
  return (
    <group position={position}>
      <mesh position={[0, 1.1, 0]} castShadow receiveShadow material={materialSet.metal}>
        <boxGeometry args={[columns * 0.62 + 0.4, 2.2, 0.42]} />
      </mesh>
      {Array.from({ length: columns }).map((_, idx) => (
        <group key={`rack-${idx}`} position={[startX + idx * 0.62, 0, 0.24]}>
          <mesh position={[0, 0.72, 0]} castShadow receiveShadow material={materialSet.zoneBase.pharmacie}>
            <boxGeometry args={[0.4, 0.25, 0.14]} />
          </mesh>
          <mesh position={[0, 1.1, 0]} castShadow receiveShadow material={materialSet.zoneBase.consultation}>
            <boxGeometry args={[0.4, 0.25, 0.14]} />
          </mesh>
          <mesh position={[0, 1.48, 0]} castShadow receiveShadow material={materialSet.zoneBase.imagerie}>
            <boxGeometry args={[0.4, 0.25, 0.14]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function HandRail({ position, length = 2.6, materialSet }) {
  return (
    <group position={position}>
      <mesh castShadow receiveShadow material={materialSet.metal}>
        <cylinderGeometry args={[0.035, 0.035, length, 16]} />
      </mesh>
      <mesh position={[-length * 0.5 + 0.12, 0, 0]} castShadow receiveShadow material={materialSet.neutralSoft}>
        <sphereGeometry args={[0.045, 12, 12]} />
      </mesh>
      <mesh position={[length * 0.5 - 0.12, 0, 0]} castShadow receiveShadow material={materialSet.neutralSoft}>
        <sphereGeometry args={[0.045, 12, 12]} />
      </mesh>
    </group>
  );
}

function SanitizerStation({ position, materialSet }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.52, 0]} castShadow receiveShadow material={materialSet.metal}>
        <cylinderGeometry args={[0.03, 0.03, 1.04, 12]} />
      </mesh>
      <mesh position={[0, 1.04, 0.05]} castShadow receiveShadow material={materialSet.whitePanel}>
        <boxGeometry args={[0.18, 0.26, 0.12]} />
      </mesh>
      <mesh position={[0, 0.06, 0]} castShadow receiveShadow material={materialSet.neutralSoft}>
        <cylinderGeometry args={[0.16, 0.16, 0.06, 16]} />
      </mesh>
    </group>
  );
}

function MedicalCart({ position, materialSet, tint = 'consultation' }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.58, 0]} castShadow receiveShadow material={materialSet.whitePanel}>
        <boxGeometry args={[0.88, 1.16, 0.52]} />
      </mesh>
      <mesh position={[0, 1.18, 0]} castShadow receiveShadow material={materialSet.zoneActive[tint] || materialSet.zoneActive.consultation}>
        <boxGeometry args={[0.92, 0.08, 0.56]} />
      </mesh>
      <mesh position={[0, 0.88, 0.27]} castShadow receiveShadow material={materialSet.metal}>
        <boxGeometry args={[0.76, 0.05, 0.04]} />
      </mesh>
      {[-0.32, 0.32].map((x) => (
        <mesh key={`cart-wheel-front-${x}`} position={[x, 0.12, 0.2]} castShadow receiveShadow material={materialSet.metal}>
          <cylinderGeometry args={[0.06, 0.06, 0.05, 16]} />
        </mesh>
      ))}
      {[-0.32, 0.32].map((x) => (
        <mesh key={`cart-wheel-back-${x}`} position={[x, 0.12, -0.2]} castShadow receiveShadow material={materialSet.metal}>
          <cylinderGeometry args={[0.06, 0.06, 0.05, 16]} />
        </mesh>
      ))}
    </group>
  );
}

function WallClock({ position, accent = '#334155' }) {
  return (
    <group position={position}>
      <mesh>
        <cylinderGeometry args={[0.32, 0.32, 0.05, 32]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.45} metalness={0.08} />
      </mesh>
      <mesh position={[0, 0, 0.03]}>
        <boxGeometry args={[0.02, 0.17, 0.01]} />
        <meshStandardMaterial color={accent} roughness={0.5} metalness={0.15} />
      </mesh>
      <mesh position={[0.06, 0, 0.03]} rotation={[0, 0, Math.PI / 2.8]}>
        <boxGeometry args={[0.02, 0.11, 0.01]} />
        <meshStandardMaterial color={accent} roughness={0.5} metalness={0.15} />
      </mesh>
      <mesh position={[0, 0, 0.04]}>
        <sphereGeometry args={[0.02, 12, 12]} />
        <meshStandardMaterial color="#0f172a" roughness={0.45} metalness={0.2} />
      </mesh>
    </group>
  );
}

function WayfindingPanel({ position, materialSet }) {
  return (
    <group position={position}>
      <mesh castShadow receiveShadow material={materialSet.whitePanel}>
        <boxGeometry args={[1.8, 0.62, 0.08]} />
      </mesh>
      <SceneText position={[0, 0.15, 0.05]} fontSize={0.09} color="#334155" anchorX="center" anchorY="middle">
        URGENCES  ←
      </SceneText>
      <SceneText position={[0, -0.04, 0.05]} fontSize={0.09} color="#334155" anchorX="center" anchorY="middle">
        CONSULTATIONS  ↙
      </SceneText>
      <SceneText position={[0, -0.22, 0.05]} fontSize={0.09} color="#334155" anchorX="center" anchorY="middle">
        IMAGERIE / PHARMACIE  ↘
      </SceneText>
    </group>
  );
}

function InteriorModel({ activeZone }) {
  const m = useMemo(
    () => ({
      floor: new THREE.MeshStandardMaterial({ color: '#e9eef3', roughness: 0.86, metalness: 0.02 }),
      roomFloor: new THREE.MeshStandardMaterial({ color: '#e3e9ef', roughness: 0.84, metalness: 0.03 }),
      wall: new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.66, metalness: 0.03 }),
      wallTrim: new THREE.MeshStandardMaterial({ color: '#c7d2de', roughness: 0.55, metalness: 0.08 }),
      wallCutaway: new THREE.MeshPhysicalMaterial({
        color: '#f5f9fc',
        roughness: 0.56,
        metalness: 0.03,
        transmission: 0.34,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      }),
      wallGhost: new THREE.MeshPhysicalMaterial({
        color: '#edf3f8',
        roughness: 0.62,
        metalness: 0.02,
        transmission: 0.25,
        transparent: true,
        opacity: 0.1,
        depthWrite: false,
      }),
      wallTrimFocus: new THREE.MeshStandardMaterial({ color: '#b6c4d1', roughness: 0.54, metalness: 0.09 }),
      wallTrimGhost: new THREE.MeshStandardMaterial({ color: '#d7e0e8', roughness: 0.6, metalness: 0.05, transparent: true, opacity: 0.35 }),
      corridor: new THREE.MeshStandardMaterial({ color: '#d0dae3', roughness: 0.9, metalness: 0.03 }),
      glass: new THREE.MeshPhysicalMaterial({
        color: '#bed9e8',
        roughness: 0.04,
        metalness: 0.04,
        transmission: 0.95,
        thickness: 0.26,
        ior: 1.48,
        transparent: true,
        opacity: 0.86,
      }),
      glassFocus: new THREE.MeshPhysicalMaterial({
        color: '#b8d7e8',
        roughness: 0.05,
        metalness: 0.05,
        transmission: 0.9,
        thickness: 0.24,
        ior: 1.48,
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
      }),
      glassGhost: new THREE.MeshPhysicalMaterial({
        color: '#d4e3ed',
        roughness: 0.08,
        metalness: 0.03,
        transmission: 0.75,
        thickness: 0.2,
        ior: 1.45,
        transparent: true,
        opacity: 0.08,
        depthWrite: false,
      }),
      glassDark: new THREE.MeshPhysicalMaterial({
        color: '#8ca2b5',
        roughness: 0.17,
        metalness: 0.08,
        transmission: 0.76,
        thickness: 0.2,
        transparent: true,
        opacity: 0.82,
      }),
      wood: new THREE.MeshStandardMaterial({ color: '#8a6a4a', roughness: 0.72, metalness: 0.08 }),
      metal: new THREE.MeshStandardMaterial({ color: '#7a8794', roughness: 0.35, metalness: 0.76 }),
      seat: new THREE.MeshStandardMaterial({ color: '#97a6b5', roughness: 0.63, metalness: 0.18 }),
      whitePanel: new THREE.MeshStandardMaterial({ color: '#f3f6f9', roughness: 0.62, metalness: 0.06 }),
      neutralSoft: new THREE.MeshStandardMaterial({ color: '#d7e0e8', roughness: 0.6, metalness: 0.1 }),
      lamp: new THREE.MeshStandardMaterial({ color: '#f8fbff', roughness: 0.25, metalness: 0.05, emissive: '#dbeafe', emissiveIntensity: 0.28 }),
      floorMarkWhite: new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.7, metalness: 0.06 }),
      floorMarkAmber: new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.7, metalness: 0.06 }),
      curtain: new THREE.MeshPhysicalMaterial({
        color: '#e4ebf3',
        roughness: 0.84,
        metalness: 0.02,
        transmission: 0.35,
        transparent: true,
        opacity: 0.62,
      }),
      accentRed: new THREE.MeshStandardMaterial({
        color: '#cf2f42',
        roughness: 0.42,
        metalness: 0.16,
        emissive: '#70131f',
        emissiveIntensity: 0.12,
      }),
      accentBlue: new THREE.MeshStandardMaterial({
        color: '#1f7fb9',
        roughness: 0.48,
        metalness: 0.2,
      }),
      accentGreen: new THREE.MeshStandardMaterial({
        color: '#1b8f5c',
        roughness: 0.48,
        metalness: 0.18,
      }),
      zoneBase: {
        accueil: new THREE.MeshStandardMaterial({ color: '#3aa9bf', roughness: 0.58, metalness: 0.14 }),
        consultation: new THREE.MeshStandardMaterial({ color: '#3c89ac', roughness: 0.58, metalness: 0.14 }),
        imagerie: new THREE.MeshStandardMaterial({ color: '#476fb8', roughness: 0.56, metalness: 0.16 }),
        urgences: new THREE.MeshStandardMaterial({ color: '#b55365', roughness: 0.54, metalness: 0.16 }),
        pharmacie: new THREE.MeshStandardMaterial({ color: '#3e8f74', roughness: 0.56, metalness: 0.14 }),
        hospitalisation: new THREE.MeshStandardMaterial({ color: '#ad7d4a', roughness: 0.56, metalness: 0.14 }),
      },
      zoneActive: {
        accueil: new THREE.MeshStandardMaterial({ color: '#4fb9cd', emissive: '#0f6a7b', emissiveIntensity: 0.34, roughness: 0.44, metalness: 0.18 }),
        consultation: new THREE.MeshStandardMaterial({ color: '#4f9abd', emissive: '#104f67', emissiveIntensity: 0.34, roughness: 0.44, metalness: 0.18 }),
        imagerie: new THREE.MeshStandardMaterial({ color: '#5d84c9', emissive: '#1f3f78', emissiveIntensity: 0.34, roughness: 0.44, metalness: 0.18 }),
        urgences: new THREE.MeshStandardMaterial({ color: '#cf6376', emissive: '#6e1f2d', emissiveIntensity: 0.34, roughness: 0.44, metalness: 0.18 }),
        pharmacie: new THREE.MeshStandardMaterial({ color: '#54a388', emissive: '#165740', emissiveIntensity: 0.34, roughness: 0.44, metalness: 0.18 }),
        hospitalisation: new THREE.MeshStandardMaterial({ color: '#c28b51', emissive: '#7c4a16', emissiveIntensity: 0.34, roughness: 0.44, metalness: 0.18 }),
      },
    }),
    [activeZone]
  );

  const rooms = [
    { key: 'accueil', pos: [0, 0, 5.2], size: [7.2, 3.1, 3.2], title: 'ACCUEIL' },
    { key: 'consultation', pos: [-6.2, 0, -1.3], size: [4.6, 3.1, 6.2], title: 'CONSULTATIONS' },
    { key: 'imagerie', pos: [6.2, 0, -1.3], size: [4.6, 3.1, 6.2], title: 'IMAGERIE' },
    { key: 'urgences', pos: [-6.2, 0, -8], size: [4.6, 3.1, 5.2], title: 'URGENCES' },
    { key: 'pharmacie', pos: [6.2, 0, -8], size: [4.6, 3.1, 5.2], title: 'PHARMACIE' },
    { key: 'hospitalisation', pos: [0, 3.35, -2.6], size: [6.2, 2.6, 7], title: 'ETAGE HOSPITALISATION' },
  ];

  const hospitalRooms = [
    { key: 'hosp-201', label: 'Chambre 201', pos: [-4.1, 0, 5.2], size: [3.6, 2.6, 3.2] },
    { key: 'hosp-202', label: 'Chambre 202', pos: [-4.1, 0, 1.6], size: [3.6, 2.6, 3.2] },
    { key: 'hosp-203', label: 'Chambre 203', pos: [-4.1, 0, -2], size: [3.6, 2.6, 3.2] },
    { key: 'hosp-204', label: 'Chambre 204', pos: [-4.1, 0, -5.6], size: [3.6, 2.6, 3.2] },
    { key: 'hosp-205', label: 'Chambre 205', pos: [4.1, 0, 5.2], size: [3.6, 2.6, 3.2] },
    { key: 'hosp-206', label: 'Chambre 206', pos: [4.1, 0, 1.6], size: [3.6, 2.6, 3.2] },
    { key: 'hosp-207', label: 'Chambre 207', pos: [4.1, 0, -2], size: [3.6, 2.6, 3.2] },
    { key: 'hosp-208', label: 'Chambre 208', pos: [4.1, 0, -5.6], size: [3.6, 2.6, 3.2] },
  ];

  const colorToText = {
    accueil: '#0e7490',
    consultation: '#0369a1',
    imagerie: '#1d4ed8',
    urgences: '#b91c1c',
    pharmacie: '#047857',
    hospitalisation: '#92400e',
  };

  const activeRoom = rooms.find((room) => room.key === activeZone);
  const roofSegments = buildRoofCutawaySegments(activeRoom);

  return (
    <group position={[0, -0.55, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={m.floor}>
        <planeGeometry args={[26, 22]} />
      </mesh>

      {Array.from({ length: 14 }).map((_, index) => (
        <mesh key={`floor-tile-z-${index}`} position={[0, 0.008, -10.7 + index * 1.65]} receiveShadow material={m.wallTrim}>
          <boxGeometry args={[26, 0.003, 0.018]} />
        </mesh>
      ))}
      {Array.from({ length: 17 }).map((_, index) => (
        <mesh key={`floor-tile-x-${index}`} position={[-12 + index * 1.5, 0.008, 0]} receiveShadow material={m.wallTrim}>
          <boxGeometry args={[0.018, 0.003, 22]} />
        </mesh>
      ))}

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, -2.6]} receiveShadow material={m.roomFloor}>
        <planeGeometry args={[12.4, 17.4]} />
      </mesh>

      <mesh position={[0, 0.03, -2.6]} receiveShadow material={m.corridor}>
        <boxGeometry args={[6.4, 0.06, 16.5]} />
      </mesh>
      {[-5.2, -2.4, 0.4, 3.2, 6].map((z) => (
        <mesh key={`corridor-mark-${z}`} position={[0, 0.035, z]} receiveShadow material={m.floorMarkWhite}>
          <boxGeometry args={[0.2, 0.01, 0.92]} />
        </mesh>
      ))}

      <mesh position={[0, 0.034, -0.95]} receiveShadow material={m.floorMarkWhite}>
        <boxGeometry args={[0.92, 0.01, 0.22]} />
      </mesh>
      <mesh position={[0, 0.034, -0.58]} receiveShadow material={m.floorMarkWhite}>
        <boxGeometry args={[0.62, 0.01, 0.2]} />
      </mesh>
      <mesh position={[0, 0.034, -0.2]} receiveShadow material={m.floorMarkWhite}>
        <boxGeometry args={[0.34, 0.01, 0.18]} />
      </mesh>

      <HandRail position={[-2.9, 1.04, -2.5]} length={13.8} materialSet={m} />
      <HandRail position={[2.9, 1.04, -2.5]} length={13.8} materialSet={m} />
      <WayfindingPanel position={[0, 2.14, 0.85]} materialSet={m} />
      <mesh position={[0, 0.034, -2.6]} receiveShadow material={m.wallTrim}>
        <boxGeometry args={[0.22, 0.01, 16.5]} />
      </mesh>
      <mesh position={[0, 0.034, 3.35]} receiveShadow material={m.zoneBase.accueil}>
        <boxGeometry args={[2.8, 0.01, 0.26]} />
      </mesh>
      <mesh position={[-3.05, 0.034, -6.9]} receiveShadow material={m.zoneBase.urgences}>
        <boxGeometry args={[0.24, 0.01, 3.2]} />
      </mesh>
      <mesh position={[3.05, 0.034, -6.9]} receiveShadow material={m.zoneBase.pharmacie}>
        <boxGeometry args={[0.24, 0.01, 3.2]} />
      </mesh>

      {roofSegments.map((segment, index) => (
        <mesh key={`roof-segment-${index}`} position={[segment.x, 3.22, segment.z]} receiveShadow material={m.wallTrim}>
          <boxGeometry args={[segment.width, 0.15, segment.depth]} />
        </mesh>
      ))}

      <CeilingStripLights position={[0, 3.08, -0.6]} material={m.lamp} count={3} length={2.4} />
      <CeilingStripLights position={[0, 3.08, -5.9]} material={m.lamp} count={3} length={2.4} />
      <CeilingStripLights position={[0, 3.08, 4.05]} material={m.lamp} count={2} length={2.1} />

      <mesh position={[0, 2.45, -0.2]} castShadow receiveShadow material={m.whitePanel}>
        <boxGeometry args={[6.1, 0.9, 0.12]} />
      </mesh>
      <SceneText position={[0, 2.62, -0.12]} fontSize={0.22} color="#334155" anchorX="center" anchorY="middle">
        Parcours patient et orientation interne
      </SceneText>

      {rooms.map((room) => (
        <group key={room.key}>
          <RoomShell zoneKey={room.key} position={room.pos} size={room.size} materialSet={m} activeZone={activeZone} />
          <SceneText
            position={[room.pos[0], 3.42, room.pos[2] + room.size[2] * 0.5 - 0.16]}
            fontSize={0.18}
            color={colorToText[room.key]}
            anchorX="center"
            anchorY="middle"
          >
            {room.title}
          </SceneText>
        </group>
      ))}

      <group position={[0, 0, 5.2]}>
        <DoorPortal position={[0, 0, 1.66]} width={1.36} materialSet={m} activeMaterial={m.zoneBase.accueil} />
        <SlidingDoor position={[0, 0, 1.62]} width={1.45} materialSet={m} />

        <mesh position={[0, 0.03, 0.95]} receiveShadow material={m.zoneBase.accueil}>
          <boxGeometry args={[2.1, 0.01, 1.3]} />
        </mesh>

        <mesh position={[0, 0.78, 0.18]} castShadow receiveShadow material={activeZone === 'accueil' ? m.wallCutaway : m.wood}>
          <boxGeometry args={[3.4, 1.06, 0.84]} />
        </mesh>
        <mesh position={[0, 1.08, -0.08]} castShadow receiveShadow material={m.whitePanel}>
          <boxGeometry args={[2.35, 0.42, 0.14]} />
        </mesh>
        <mesh position={[0, 1.34, 0.55]} castShadow receiveShadow material={m.metal}>
          <boxGeometry args={[2.75, 0.08, 0.08]} />
        </mesh>

        <mesh position={[-1.48, 1.34, -0.18]} castShadow receiveShadow material={m.metal}>
          <boxGeometry args={[0.2, 0.72, 0.46]} />
        </mesh>
        <mesh position={[1.48, 1.34, -0.18]} castShadow receiveShadow material={m.metal}>
          <boxGeometry args={[0.2, 0.72, 0.46]} />
        </mesh>

        <SeatRow position={[-1.45, 0, 1.02]} materialSet={m} seats={3} />
        <SeatRow position={[1.45, 0, 1.02]} materialSet={m} seats={3} />

        <mesh position={[0, 0.34, 1.22]} castShadow receiveShadow material={m.neutralSoft}>
          <boxGeometry args={[1.2, 0.16, 0.44]} />
        </mesh>

        <QueuePost position={[-0.9, 0, 0.76]} materialSet={m} />
        <QueuePost position={[0.9, 0, 0.76]} materialSet={m} />
        <QueuePost position={[-0.9, 0, 1.38]} materialSet={m} />
        <QueuePost position={[0.9, 0, 1.38]} materialSet={m} />
        <InfoKiosk position={[-2.35, 0, 1.18]} materialSet={m} />
        <MonitorScreen position={[2.2, 1.35, -0.22]} materialSet={m} tint="accueil" />
        <SanitizerStation position={[2.52, 0, 1.32]} materialSet={m} />
        <WallClock position={[2.55, 2.25, -1.38]} accent="#0e7490" />
        <WallSign position={[-2.05, 1.9, -1.46]} text="Accueil visiteurs" color="#0891b2" />
        <mesh position={[0, 0.92, 1.07]} castShadow receiveShadow material={m.zoneBase.accueil}>
          <boxGeometry args={[1.8, 0.03, 0.03]} />
        </mesh>
        <mesh position={[0, 0.92, 1.07]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow material={m.zoneBase.accueil}>
          <boxGeometry args={[0.62, 0.03, 0.03]} />
        </mesh>

        <mesh position={[0, 1.72, -1.42]} castShadow receiveShadow material={m.zoneBase.accueil}>
          <boxGeometry args={[2.8, 0.72, 0.1]} />
        </mesh>
        <SceneText position={[0, 1.85, -1.35]} fontSize={0.2} color="#e0f2fe" anchorX="center" anchorY="middle">
          Orientation - Admissions
        </SceneText>

        <mesh position={[-2.75, 0.7, 0.72]} castShadow receiveShadow material={m.zoneActive.accueil}>
          <boxGeometry args={[0.26, 1.4, 0.26]} />
        </mesh>
        <mesh position={[2.75, 0.7, 0.72]} castShadow receiveShadow material={m.zoneActive.accueil}>
          <boxGeometry args={[0.26, 1.4, 0.26]} />
        </mesh>
      </group>

      <group position={[-6.2, 0, -1.3]}>
        <DoorPortal position={[0, 0, 3.18]} width={1.14} materialSet={m} activeMaterial={m.zoneBase.consultation} />
        <DoorLeaf position={[-1.55, 1.03, 2.98]} materialSet={m} label="Cabinet 1" />
        <DoorLeaf position={[-0.35, 1.03, 2.98]} materialSet={m} label="Cabinet 2" />
        <DoorLeaf position={[0.85, 1.03, 2.98]} materialSet={m} label="Cabinet 3" />

        <mesh position={[0, 0.03, 2.35]} receiveShadow material={m.zoneBase.consultation}>
          <boxGeometry args={[2.4, 0.01, 0.24]} />
        </mesh>

        <mesh position={[0, 1.45, 0.2]} castShadow receiveShadow material={activeZone === 'consultation' ? m.wallGhost : m.wallTrim}>
          <boxGeometry args={[4.2, 2.9, 0.08]} />
        </mesh>

        <mesh position={[0, 1.35, -0.58]} castShadow receiveShadow material={activeZone === 'consultation' ? m.wallGhost : m.wallTrim}>
          <boxGeometry args={[0.08, 2.7, 4.8]} />
        </mesh>
        <mesh position={[1.2, 1.2, -0.58]} castShadow receiveShadow material={m.glassDark}>
          <boxGeometry args={[2.2, 2.2, 0.06]} />
        </mesh>
        <mesh position={[-1.2, 1.2, -0.58]} castShadow receiveShadow material={m.glassDark}>
          <boxGeometry args={[2.2, 2.2, 0.06]} />
        </mesh>

        <mesh position={[0.44, 1.02, -0.5]} castShadow receiveShadow material={m.metal}>
          <boxGeometry args={[0.08, 2.02, 0.22]} />
        </mesh>
        <mesh position={[-0.44, 1.02, -0.5]} castShadow receiveShadow material={m.metal}>
          <boxGeometry args={[0.08, 2.02, 0.22]} />
        </mesh>

        <mesh position={[-0.9, 0.05, 1.1]} receiveShadow material={m.zoneBase.consultation}>
          <boxGeometry args={[0.56, 0.01, 2.3]} />
        </mesh>

        <mesh position={[1.05, 0.76, 1.42]} castShadow receiveShadow material={m.wood}>
          <boxGeometry args={[1.2, 0.82, 0.58]} />
        </mesh>
        <mesh position={[0.62, 0.42, 1.42]} castShadow receiveShadow material={m.seat}>
          <boxGeometry args={[0.42, 0.72, 0.42]} />
        </mesh>

        <mesh position={[-0.95, 0.54, -1.38]} castShadow receiveShadow material={m.whitePanel}>
          <boxGeometry args={[1.9, 0.22, 0.82]} />
        </mesh>
        <mesh position={[-0.95, 0.72, -1.38]} castShadow receiveShadow material={m.zoneBase.consultation}>
          <boxGeometry args={[1.9, 0.04, 0.82]} />
        </mesh>

        <mesh position={[1.55, 1.2, -2.6]} castShadow receiveShadow material={m.metal}>
          <boxGeometry args={[0.72, 2.2, 0.4]} />
        </mesh>
        <mesh position={[-1.55, 1.2, -2.6]} castShadow receiveShadow material={m.metal}>
          <boxGeometry args={[0.72, 2.2, 0.4]} />
        </mesh>

        <mesh position={[1.05, 0.73, -1.42]} castShadow receiveShadow material={m.whitePanel}>
          <boxGeometry args={[1.4, 0.2, 0.72]} />
        </mesh>
        <mesh position={[-1.05, 0.73, -1.42]} castShadow receiveShadow material={m.whitePanel}>
          <boxGeometry args={[1.4, 0.2, 0.72]} />
        </mesh>
        <MedicalCart position={[-1.95, 0, 1.7]} materialSet={m} tint="consultation" />
        <SanitizerStation position={[2.05, 0, 2.3]} materialSet={m} />
        <WallClock position={[-2.1, 2.22, 2.25]} accent="#0369a1" />
        <MonitorScreen position={[1.05, 1.35, 1.2]} materialSet={m} tint="consultation" />
        <WallSign position={[-1.1, 1.95, 2.48]} text="Parcours consultation" color="#0369a1" />
      </group>

      <group position={[6.2, 0, -1.3]}>
        <DoorPortal position={[0, 0, 3.18]} width={1.14} materialSet={m} activeMaterial={m.zoneBase.imagerie} />
        <DoorLeaf position={[-0.65, 1.03, 2.98]} materialSet={m} label="Controle" />
        <DoorLeaf position={[0.65, 1.03, 2.98]} materialSet={m} label="Scanner" />

        <mesh position={[0, 0.03, 2.35]} receiveShadow material={m.zoneBase.imagerie}>
          <boxGeometry args={[2.4, 0.01, 0.24]} />
        </mesh>

        <mesh position={[0, 0.05, 1.15]} receiveShadow material={m.zoneBase.imagerie}>
          <boxGeometry args={[1.42, 0.01, 2.4]} />
        </mesh>

        <mesh position={[0, 0.04, 2.18]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={m.accentBlue}>
          <ringGeometry args={[0.34, 0.5, 28]} />
        </mesh>
        {[-1.05, -0.72, -0.39, -0.06, 0.27, 0.6, 0.93].map((x) => (
          <mesh key={`imagerie-stripe-${x}`} position={[x, 0.036, 2.06]} receiveShadow material={m.floorMarkAmber}>
            <boxGeometry args={[0.16, 0.008, 0.32]} />
          </mesh>
        ))}

        <mesh position={[0, 1.45, 0.45]} castShadow receiveShadow material={activeZone === 'imagerie' ? m.glassGhost : m.glassDark}>
          <boxGeometry args={[3.9, 2.2, 0.07]} />
        </mesh>

        <mesh position={[0, 1.95, 0.5]} castShadow receiveShadow material={m.zoneActive.imagerie}>
          <boxGeometry args={[3.95, 0.22, 0.1]} />
        </mesh>
        <SceneText position={[0, 2.03, 0.56]} fontSize={0.12} color="#e0ecff" anchorX="center" anchorY="middle">
          Zone imagerie - acces controle
        </SceneText>

        <mesh position={[0, 1.1, -1.55]} castShadow receiveShadow material={m.whitePanel}>
          <boxGeometry args={[2.2, 0.3, 0.78]} />
        </mesh>
        <mesh position={[0, 1.2, -1.55]} castShadow receiveShadow material={m.zoneBase.imagerie}>
          <boxGeometry args={[2.2, 0.08, 0.78]} />
        </mesh>

        <mesh position={[0, 1.18, -1.55]} castShadow receiveShadow material={m.zoneActive.imagerie}>
          <torusGeometry args={[0.72, 0.18, 24, 56]} />
        </mesh>

        <mesh position={[1.45, 1.05, 1.9]} castShadow receiveShadow material={m.metal}>
          <boxGeometry args={[0.72, 1.9, 0.48]} />
        </mesh>
        <mesh position={[-1.45, 1.05, 1.9]} castShadow receiveShadow material={m.metal}>
          <boxGeometry args={[0.72, 1.9, 0.48]} />
        </mesh>
        <MedicalCart position={[-1.9, 0, -1.9]} materialSet={m} tint="imagerie" />
        <SanitizerStation position={[2.05, 0, 2.35]} materialSet={m} />
        <WallClock position={[2.05, 2.22, 2.26]} accent="#1e3a8a" />
        <MonitorScreen position={[1.45, 1.58, 1.9]} materialSet={m} tint="imagerie" />
        <WallSign position={[0, 2.24, 2.35]} text="Acces restreint" color="#1e3a8a" />
      </group>

      <group position={[-6.2, 0, -8]}>
        <DoorPortal position={[0, 0, 2.68]} width={1.32} materialSet={m} activeMaterial={m.zoneBase.urgences} />

        <mesh position={[0, 0.03, 1.95]} receiveShadow material={m.zoneBase.urgences}>
          <boxGeometry args={[3, 0.01, 0.3]} />
        </mesh>

        <mesh position={[0, 0.05, 2.4]} receiveShadow material={m.zoneBase.urgences}>
          <boxGeometry args={[2.6, 0.01, 0.34]} />
        </mesh>

        <mesh position={[0, 0.86, 1.45]} castShadow receiveShadow material={activeZone === 'urgences' ? m.wallCutaway : m.accentRed}>
          <boxGeometry args={[2.1, 1.1, 0.64]} />
        </mesh>
        <SceneText position={[0, 1.16, 1.82]} fontSize={0.14} color="#fee2e2" anchorX="center" anchorY="middle">
          TRIAGE PRIORITAIRE
        </SceneText>

        <ClinicalCurtain position={[-1.3, 0, -1.42]} width={1.8} materialSet={m} />
        <ClinicalCurtain position={[1.3, 0, -1.42]} width={1.8} materialSet={m} />
        <IVStand position={[-1.95, 0, -0.6]} materialSet={m} />
        <IVStand position={[1.95, 0, -0.6]} materialSet={m} />

        <Stretcher position={[-1.02, 0, -0.18]} materialSet={m} />
        <Stretcher position={[1.02, 0, -0.18]} materialSet={m} />
        <MedicalCart position={[0, 0, 2.05]} materialSet={m} tint="urgences" />
        <SanitizerStation position={[-2.05, 0, 2.15]} materialSet={m} />

        <mesh position={[0, 0.55, -2.04]} castShadow receiveShadow material={m.metal}>
          <boxGeometry args={[0.84, 1.1, 0.48]} />
        </mesh>

        <mesh position={[0, 2.02, -2.42]} castShadow receiveShadow material={m.zoneActive.urgences}>
          <boxGeometry args={[2.1, 0.8, 0.12]} />
        </mesh>
        <WallSign position={[0, 2.44, 2.18]} text="Urgences - acces prioritaire" color="#991b1b" />
        <mesh position={[0, 0.03, 2.26]} receiveShadow material={m.floorMarkAmber}>
          <boxGeometry args={[1.3, 0.01, 0.16]} />
        </mesh>
      </group>

      <group position={[6.2, 0, -8]}>
        <DoorPortal position={[0, 0, 2.68]} width={1.24} materialSet={m} activeMaterial={m.zoneBase.pharmacie} />

        <mesh position={[0, 0.03, 1.9]} receiveShadow material={m.zoneBase.pharmacie}>
          <boxGeometry args={[2.8, 0.01, 0.26]} />
        </mesh>

        <mesh position={[0, 0.88, 1.52]} castShadow receiveShadow material={activeZone === 'pharmacie' ? m.wallCutaway : m.wood}>
          <boxGeometry args={[3.5, 1.12, 0.72]} />
        </mesh>
        <mesh position={[-0.82, 1.35, 1.86]} castShadow receiveShadow material={m.glass}>
          <boxGeometry args={[0.82, 0.55, 0.08]} />
        </mesh>
        <mesh position={[0.82, 1.35, 1.86]} castShadow receiveShadow material={m.glass}>
          <boxGeometry args={[0.82, 0.55, 0.08]} />
        </mesh>

        <ShelfRack position={[0, 0, -1.78]} materialSet={m} columns={4} />
        <ShelfRack position={[-1.25, 0, -0.6]} materialSet={m} columns={2} />
        <ShelfRack position={[1.25, 0, -0.6]} materialSet={m} columns={2} />

        <mesh position={[0, 1.92, 2.03]} castShadow receiveShadow material={m.zoneActive.pharmacie}>
          <boxGeometry args={[2.4, 0.26, 0.08]} />
        </mesh>
        <SceneText position={[0, 1.98, 2.1]} fontSize={0.12} color="#dcfce7" anchorX="center" anchorY="middle">
          Comptoir de delivrance
        </SceneText>

        <mesh position={[0, 0.65, 0.95]} castShadow receiveShadow material={m.metal}>
          <boxGeometry args={[0.36, 1.3, 0.32]} />
        </mesh>
        <SanitizerStation position={[-2.1, 0, 2.15]} materialSet={m} />
        <WallClock position={[-2.05, 2.25, 2.22]} accent="#065f46" />
        <MonitorScreen position={[0, 1.52, 0.95]} materialSet={m} tint="pharmacie" />
        <WallSign position={[0, 2.35, 2.2]} text="Retrait ordonnance" color="#065f46" />

        {[-0.85, 0.85].map((x) => (
          <mesh key={`queue-${x}`} position={[x, 0.04, 0.4]} rotation={[-Math.PI / 2, 0, 0]} material={m.zoneBase.pharmacie}>
            <ringGeometry args={[0.18, 0.28, 32]} />
          </mesh>
        ))}
        {[-0.85, 0.85].map((x) => (
          <QueuePost key={`pharma-post-${x}`} position={[x, 0, 0.62]} materialSet={m} />
        ))}
      </group>

      <group position={[0, 3.35, -2.6]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} receiveShadow material={m.roomFloor}>
          <planeGeometry args={[12.4, 17.4]} />
        </mesh>
        <mesh position={[0, 0.03, 0]} receiveShadow material={m.corridor}>
          <boxGeometry args={[2.6, 0.06, 16.5]} />
        </mesh>
        {[-5.2, -2.4, 0.4, 3.2, 6].map((z) => (
          <mesh key={`hosp-corridor-mark-${z}`} position={[0, 0.035, z]} receiveShadow material={m.floorMarkWhite}>
            <boxGeometry args={[0.2, 0.01, 0.92]} />
          </mesh>
        ))}

        <mesh position={[0, 0.03, 7.35]} receiveShadow material={m.zoneBase.hospitalisation}>
          <boxGeometry args={[3.2, 0.01, 0.26]} />
        </mesh>
        <mesh position={[0, 1.92, 7.62]} castShadow receiveShadow material={m.zoneActive.hospitalisation}>
          <boxGeometry args={[3.6, 0.32, 0.1]} />
        </mesh>
        <SceneText position={[0, 2.02, 7.7]} fontSize={0.14} color="#fff7ed" anchorX="center" anchorY="middle">
          Etage hospitalisation
        </SceneText>

        <mesh position={[0, 0.75, 6.25]} castShadow receiveShadow material={m.wood}>
          <boxGeometry args={[2.8, 1.1, 0.72]} />
        </mesh>
        <mesh position={[0, 1.34, 6.55]} castShadow receiveShadow material={m.whitePanel}>
          <boxGeometry args={[2.1, 0.42, 0.1]} />
        </mesh>
        <MonitorScreen position={[1.5, 1.65, 6.55]} materialSet={m} tint="hospitalisation" />
        <MedicalCart position={[-2.15, 0, 6.45]} materialSet={m} tint="hospitalisation" />
        <SanitizerStation position={[2.15, 0, 6.45]} materialSet={m} />
        <WallClock position={[-2.6, 2.24, 6.95]} accent="#92400e" />
        <WallSign position={[0, 2.18, 6.95]} text="Unite de soins continus" color="#92400e" />

        {hospitalRooms.map((room) => (
          <group key={room.key}>
            <RoomShell zoneKey="hospitalisation" position={room.pos} size={room.size} materialSet={m} activeZone={activeZone} />
            <DoorPortal
              position={[room.pos[0], 0, room.pos[2] + room.size[2] * 0.5 - 0.06]}
              width={1.12}
              materialSet={m}
              activeMaterial={m.zoneBase.hospitalisation}
            />
            <DoorLeaf
              position={[room.pos[0] - 0.4, 1.03, room.pos[2] + room.size[2] * 0.5 - 0.24]}
              materialSet={m}
              label={room.label}
            />
            <HospitalBed position={[room.pos[0], 0, room.pos[2] - 0.6]} materialSet={m} />
            <ClinicalCurtain position={[room.pos[0] + 0.9, 0, room.pos[2] - 0.2]} width={1.4} materialSet={m} />
            <IVStand position={[room.pos[0] + 1.2, 0, room.pos[2] + 0.6]} materialSet={m} />
            <WallSign position={[room.pos[0], 2.1, room.pos[2] + room.size[2] * 0.5 - 0.05]} text={room.label} color="#92400e" />
          </group>
        ))}
      </group>

      <pointLight position={[0, 2.4, 5.2]} intensity={activeZone === 'accueil' ? 0.9 : 0.45} color={zoneColors.accueil} distance={7} />
      <pointLight position={[-6.2, 2.4, -1.3]} intensity={activeZone === 'consultation' ? 0.9 : 0.38} color={zoneColors.consultation} distance={7} />
      <pointLight position={[6.2, 2.4, -1.3]} intensity={activeZone === 'imagerie' ? 0.9 : 0.38} color={zoneColors.imagerie} distance={7} />
      <pointLight position={[-6.2, 2.4, -8]} intensity={activeZone === 'urgences' ? 0.95 : 0.42} color={zoneColors.urgences} distance={7} />
      <pointLight position={[6.2, 2.4, -8]} intensity={activeZone === 'pharmacie' ? 0.9 : 0.38} color={zoneColors.pharmacie} distance={7} />
      <pointLight
        position={[0, 5.85, -2.6]}
        intensity={activeZone === 'hospitalisation' ? 0.95 : 0.42}
        color={zoneColors.hospitalisation}
        distance={8}
      />

      <pointLight position={[0, 3.05, -2.8]} intensity={0.35} distance={24} color="#f8fbff" />
    </group>
  );
}

export default function HospitalInteriorViewer({ activeZone, isFullscreen = false, cameraPreset, resetSignal = 0 }) {
  const controlsRef = useRef(null);
  const controlSettings = cameraPreset?.controls || {};
  const cameraBounds = cameraPreset?.bounds || null;
  const unrestrictedOrbit = true;
  const glConfig = useMemo(() => resolveWebGLConfig(), []);
  const force3D = useMemo(() => {
    if (typeof window === 'undefined') {
      return false;
    }

    return new URLSearchParams(window.location.search).get('force3d') === '1';
  }, []);

  if (!glConfig && !force3D) {
    return (
      <InteriorFallbackPanel reason="Le contexte WebGL est indisponible sur ce navigateur. Activez l acceleration materielle et mettez a jour le pilote graphique." />
    );
  }

  return (
    <div
      className={`h-full w-full overflow-hidden bg-gradient-to-br from-[#e7edf3] via-[#dde6ee] to-[#d3dee8] ring-1 ring-slate-900/10 ${
        isFullscreen ? 'rounded-none' : 'rounded-2xl'
      }`}
    >
      <SceneErrorBoundary fallback={<InteriorFallbackPanel />}>
        <Canvas
          shadows
          dpr={[1, 1.5]}
          gl={
            glConfig || {
              antialias: false,
              stencil: false,
              depth: true,
              powerPreference: 'default',
            }
          }
          fallback={
            <InteriorFallbackPanel reason="Le contexte WebGL n a pas pu etre initialise. Activez l acceleration materielle du navigateur et mettez a jour le pilote graphique." />
          }
          camera={{ position: isFullscreen ? [0.2, 7.1, 14.6] : [0.2, 6.6, 13.8], fov: isFullscreen ? 42 : 44 }}
        >
          <color attach="background" args={['#e6edf3']} />
          <fog attach="fog" args={['#d7e2eb', 22, 54]} />

          <FocusCameraRig controlsRef={controlsRef} cameraPreset={cameraPreset} resetSignal={resetSignal} />
          <CameraSafetyRig controlsRef={controlsRef} cameraBounds={cameraBounds} />

          <hemisphereLight intensity={0.55} color="#f7fbff" groundColor="#bcc8d4" />
          <ambientLight intensity={0.24} />
          <directionalLight
            position={[16, 19, 14]}
            intensity={1.16}
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-bias={-0.00008}
            shadow-normalBias={0.02}
            shadow-camera-left={-20}
            shadow-camera-right={20}
            shadow-camera-top={18}
            shadow-camera-bottom={-18}
          />
          <spotLight position={[0, 11, 2]} angle={0.52} penumbra={0.6} intensity={0.42} distance={30} color="#fff9f0" />

          <Suspense fallback={<Loader />}>
            <InteriorModel activeZone={activeZone} />
          </Suspense>

          <OrbitControls
            ref={controlsRef}
            enablePan
            enableZoom
            enableDamping
            dampingFactor={0.11}
            rotateSpeed={controlSettings.rotateSpeed ?? 0.6}
            zoomSpeed={controlSettings.zoomSpeed ?? 0.72}
            panSpeed={controlSettings.panSpeed ?? 0.9}
            target={[cameraPreset?.target?.[0] ?? 0, cameraPreset?.target?.[1] ?? 1.6, cameraPreset?.target?.[2] ?? -2.3]}
            minDistance={controlSettings.minDistance ?? (isFullscreen ? 6.8 : 6.2)}
            maxDistance={controlSettings.maxDistance ?? (isFullscreen ? 28 : 24)}
            minPolarAngle={unrestrictedOrbit ? 0.12 : controlSettings.minPolarAngle ?? 0.62}
            maxPolarAngle={unrestrictedOrbit ? Math.PI - 0.08 : controlSettings.maxPolarAngle ?? 1.32}
            minAzimuthAngle={unrestrictedOrbit ? -Infinity : controlSettings.minAzimuthAngle ?? -Infinity}
            maxAzimuthAngle={unrestrictedOrbit ? Infinity : controlSettings.maxAzimuthAngle ?? Infinity}
          />
        </Canvas>
      </SceneErrorBoundary>
    </div>
  );
}
