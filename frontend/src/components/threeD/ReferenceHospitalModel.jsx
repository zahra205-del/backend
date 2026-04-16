import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import Tree from './Tree.jsx';

function FacadeWindow({ position, width = 1.2, height = 0.92, depth = 0.14, frameMaterial, glassMaterial }) {
  return (
    <group position={position}>
      <mesh castShadow receiveShadow material={frameMaterial}>
        <boxGeometry args={[width + 0.14, height + 0.14, depth]} />
      </mesh>
      <mesh position={[0, 0, depth * 0.28]} material={glassMaterial}>
        <boxGeometry args={[width, height, depth * 0.45]} />
      </mesh>
      <mesh position={[0, -height * 0.48, -depth * 0.2]} castShadow receiveShadow material={frameMaterial}>
        <boxGeometry args={[width + 0.1, 0.05, depth * 0.65]} />
      </mesh>
    </group>
  );
}

function WindowGrid({
  position,
  rotation = [0, 0, 0],
  rows,
  cols,
  cell = [1.2, 0.92],
  gap = [0.45, 0.6],
  depth = 0.14,
  frameMaterial,
  glassMaterial,
}) {
  const [cellW, cellH] = cell;
  const [gapX, gapY] = gap;
  const startX = -((cols - 1) * (cellW + gapX)) / 2;
  const startY = ((rows - 1) * (cellH + gapY)) / 2;

  return (
    <group position={position} rotation={rotation}>
      {Array.from({ length: rows }).map((_, rowIndex) =>
        Array.from({ length: cols }).map((__, colIndex) => (
          <FacadeWindow
            key={`win-${rowIndex}-${colIndex}`}
            position={[startX + colIndex * (cellW + gapX), startY - rowIndex * (cellH + gapY), 0]}
            width={cellW}
            height={cellH}
            depth={depth}
            frameMaterial={frameMaterial}
            glassMaterial={glassMaterial}
          />
        ))
      )}
    </group>
  );
}

function Staircase({ position, width = 6.2, depth = 2.8, steps = 5, material }) {
  const stepDepth = depth / steps;

  return (
    <group position={position}>
      {Array.from({ length: steps }).map((_, index) => {
        const stepHeight = 0.12 + index * 0.1;
        return (
          <mesh
            // Each step pushes forward to create a soft, realistic entrance elevation.
            key={`step-${index}`}
            position={[0, stepHeight * 0.5, index * stepDepth * 0.62]}
            castShadow
            receiveShadow
            material={material}
          >
            <boxGeometry args={[width - index * 0.24, stepHeight, stepDepth]} />
          </mesh>
        );
      })}
    </group>
  );
}

function LampPost({ position, material, glowMaterial }) {
  return (
    <group position={position}>
      <mesh position={[0, 1.45, 0]} castShadow receiveShadow material={material}>
        <cylinderGeometry args={[0.07, 0.09, 2.9, 14]} />
      </mesh>
      <mesh position={[0, 2.95, 0]} castShadow material={glowMaterial}>
        <sphereGeometry args={[0.13, 12, 12]} />
      </mesh>
      <pointLight position={[0, 2.95, 0]} intensity={0.26} distance={6} color="#fff4d8" />
    </group>
  );
}

function Bench({ position, rotation = [0, 0, 0], material }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow material={material}>
        <boxGeometry args={[1.9, 0.08, 0.52]} />
      </mesh>
      <mesh position={[0, 0.72, -0.2]} castShadow receiveShadow material={material}>
        <boxGeometry args={[1.9, 0.48, 0.08]} />
      </mesh>
      <mesh position={[-0.75, 0.2, 0]} castShadow receiveShadow material={material}>
        <boxGeometry args={[0.09, 0.4, 0.44]} />
      </mesh>
      <mesh position={[0.75, 0.2, 0]} castShadow receiveShadow material={material}>
        <boxGeometry args={[0.09, 0.4, 0.44]} />
      </mesh>
    </group>
  );
}

function DirectionSign({ position, material, textMaterial }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.75, 0]} castShadow receiveShadow material={material}>
        <boxGeometry args={[0.1, 1.5, 0.1]} />
      </mesh>
      <mesh position={[0, 1.42, 0.05]} castShadow receiveShadow material={textMaterial}>
        <boxGeometry args={[1.15, 0.42, 0.08]} />
      </mesh>
    </group>
  );
}

export default function ReferenceHospitalModel() {
  const groupRef = useRef();

  const m = useMemo(
    () => ({
      facadePrimary: new THREE.MeshStandardMaterial({ color: '#dce2e8', roughness: 0.76, metalness: 0.04 }),
      facadeSecondary: new THREE.MeshStandardMaterial({ color: '#c3cdd7', roughness: 0.72, metalness: 0.05 }),
      facadeAccent: new THREE.MeshStandardMaterial({ color: '#a7b4c1', roughness: 0.62, metalness: 0.08 }),
      trim: new THREE.MeshStandardMaterial({ color: '#7f8b97', roughness: 0.5, metalness: 0.24 }),
      windowFrame: new THREE.MeshStandardMaterial({ color: '#38434f', roughness: 0.42, metalness: 0.34 }),
      signageBlue: new THREE.MeshStandardMaterial({ color: '#0b5f8e', roughness: 0.4, metalness: 0.23 }),
      signageWhite: new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.32, metalness: 0.02 }),
      emergencyRed: new THREE.MeshStandardMaterial({
        color: '#c81e3a',
        roughness: 0.34,
        metalness: 0.12,
        emissive: '#7f1d1d',
        emissiveIntensity: 0.1,
      }),
      glass: new THREE.MeshPhysicalMaterial({
        color: '#b8d3e1',
        roughness: 0.03,
        metalness: 0.03,
        transmission: 0.95,
        thickness: 0.45,
        ior: 1.48,
        reflectivity: 0.58,
        clearcoat: 0.72,
        clearcoatRoughness: 0.09,
        attenuationColor: '#a7c8d9',
        attenuationDistance: 1.2,
        transparent: true,
        opacity: 0.9,
      }),
      glassDark: new THREE.MeshPhysicalMaterial({
        color: '#7f97aa',
        roughness: 0.2,
        metalness: 0.09,
        transmission: 0.72,
        thickness: 0.32,
        ior: 1.45,
        transparent: true,
        opacity: 0.84,
      }),
      road: new THREE.MeshStandardMaterial({ color: '#525d68', roughness: 0.96, metalness: 0.03 }),
      roadPatch: new THREE.MeshStandardMaterial({ color: '#4a5562', roughness: 0.99, metalness: 0.02 }),
      roadMark: new THREE.MeshStandardMaterial({ color: '#e7eaee', roughness: 0.66, metalness: 0.04 }),
      concrete: new THREE.MeshStandardMaterial({ color: '#cfd6dd', roughness: 0.9, metalness: 0.04 }),
      concreteJoint: new THREE.MeshStandardMaterial({ color: '#b4bec8', roughness: 0.95, metalness: 0.03 }),
      grass: new THREE.MeshStandardMaterial({ color: '#6b8d5f', roughness: 1, metalness: 0 }),
      grassDry: new THREE.MeshStandardMaterial({ color: '#7d8f67', roughness: 1, metalness: 0 }),
      shrub: new THREE.MeshStandardMaterial({ color: '#4e7348', roughness: 0.95, metalness: 0.02 }),
      curb: new THREE.MeshStandardMaterial({ color: '#bbc3cb', roughness: 0.84, metalness: 0.06 }),
      lamp: new THREE.MeshStandardMaterial({ color: '#5d6873', roughness: 0.45, metalness: 0.46 }),
      lampGlow: new THREE.MeshStandardMaterial({ color: '#fff8dc', emissive: '#fff3c4', emissiveIntensity: 0.75 }),
      metal: new THREE.MeshStandardMaterial({ color: '#6f7a86', roughness: 0.34, metalness: 0.76 }),
    }),
    []
  );

  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.065) * 0.025;
    }
  });

  const parkingX = [-15, -11, -7, 7, 11, 15];
  const treeSet = [
    { pos: [-24, 0, 11], scale: 1.15 },
    { pos: [-26, 0, 5], scale: 0.95 },
    { pos: [-24, 0, -2], scale: 1.05 },
    { pos: [-23, 0, -10], scale: 0.9 },
    { pos: [24, 0, 11], scale: 1.1 },
    { pos: [26, 0, 4], scale: 0.9 },
    { pos: [24, 0, -3], scale: 1.04 },
    { pos: [23, 0, -10], scale: 0.88 },
    { pos: [-8, 0, -17], scale: 1.03 },
    { pos: [8, 0, -17], scale: 1.01 },
  ];

  return (
    <group ref={groupRef} position={[0, -0.56, 0]} scale={[0.92, 0.92, 0.92]}>
      <group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]} receiveShadow material={m.concrete}>
          <planeGeometry args={[70, 46]} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 15]} receiveShadow material={m.road}>
          <planeGeometry args={[44, 12]} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.013, 15]} receiveShadow material={m.roadPatch}>
          <planeGeometry args={[31, 5.2]} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-24, 0.012, 0]} receiveShadow material={m.grass}>
          <planeGeometry args={[18, 40]} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[24, 0.012, 0]} receiveShadow material={m.grass}>
          <planeGeometry args={[18, 40]} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, -17]} receiveShadow material={m.grass}>
          <planeGeometry args={[40, 10]} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[22.5, 0.014, -14]} receiveShadow material={m.grassDry}>
          <planeGeometry args={[12, 6]} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-22.5, 0.014, -14]} receiveShadow material={m.grassDry}>
          <planeGeometry args={[12, 6]} />
        </mesh>

        <mesh position={[0, 0.15, 9.35]} castShadow receiveShadow material={m.concrete}>
          <boxGeometry args={[20, 0.3, 4.8]} />
        </mesh>
        <mesh position={[0, 0.1, 11.58]} castShadow receiveShadow material={m.curb}>
          <boxGeometry args={[21.3, 0.22, 0.32]} />
        </mesh>
        <mesh position={[0, 0.1, 17.6]} castShadow receiveShadow material={m.curb}>
          <boxGeometry args={[21.3, 0.22, 0.32]} />
        </mesh>
        <mesh position={[-10.65, 0.1, 14.6]} castShadow receiveShadow material={m.curb}>
          <boxGeometry args={[0.32, 0.22, 5.7]} />
        </mesh>
        <mesh position={[10.65, 0.1, 14.6]} castShadow receiveShadow material={m.curb}>
          <boxGeometry args={[0.32, 0.22, 5.7]} />
        </mesh>

        {[-8, -4, 0, 4, 8].map((x) => (
          <mesh key={`joint-${x}`} position={[x, 0.151, 9.35]} material={m.concreteJoint}>
            <boxGeometry args={[0.05, 0.02, 4.8]} />
          </mesh>
        ))}
        {[-14, -6, 6, 14].map((x) => (
          <mesh key={`road-patch-${x}`} position={[x, 0.014, 15]} rotation={[-Math.PI / 2, 0, 0]} material={m.roadPatch}>
            <planeGeometry args={[4.2, 2.1]} />
          </mesh>
        ))}

        {parkingX.map((x) => (
          <group key={`parking-${x}`} position={[x, 0.02, 13.2]}>
            <mesh position={[0, 0, -1.15]} material={m.roadMark}>
              <boxGeometry args={[0.14, 0.02, 2.3]} />
            </mesh>
            <mesh position={[0, 0, 1.15]} material={m.roadMark}>
              <boxGeometry args={[0.14, 0.02, 2.3]} />
            </mesh>
          </group>
        ))}

        {[-2.2, -1.3, -0.4, 0.5, 1.4, 2.3].map((x) => (
          <mesh key={`zebra-${x}`} position={[x, 0.021, 11.55]} material={m.roadMark}>
            <boxGeometry args={[0.55, 0.02, 2.2]} />
          </mesh>
        ))}

        {treeSet.map((tree, index) => (
          <Tree key={`tree-${index}`} position={tree.pos} scale={tree.scale} />
        ))}

        <mesh position={[-12.2, 0.38, 4.9]} castShadow receiveShadow material={m.shrub}>
          <boxGeometry args={[7.4, 0.65, 0.8]} />
        </mesh>
        <mesh position={[12.2, 0.38, 4.9]} castShadow receiveShadow material={m.shrub}>
          <boxGeometry args={[7.4, 0.65, 0.8]} />
        </mesh>

        <Bench position={[-4.8, 0, 10.1]} rotation={[0, 0.35, 0]} material={m.metal} />
        <Bench position={[4.8, 0, 10.1]} rotation={[0, -0.35, 0]} material={m.metal} />
        <DirectionSign position={[-13.3, 0, 10.8]} material={m.metal} textMaterial={m.signageBlue} />
      </group>

      <group>
        <mesh position={[0, 1.9, 0]} castShadow receiveShadow material={m.facadePrimary}>
          <boxGeometry args={[18, 3.8, 11]} />
        </mesh>
        <mesh position={[0, 5.15, -0.2]} castShadow receiveShadow material={m.facadeSecondary}>
          <boxGeometry args={[14, 2.7, 9]} />
        </mesh>
        <mesh position={[-14, 2.25, 0.4]} castShadow receiveShadow material={m.facadePrimary}>
          <boxGeometry args={[10.6, 4.5, 8.4]} />
        </mesh>
        <mesh position={[14, 2.25, 0.4]} castShadow receiveShadow material={m.facadePrimary}>
          <boxGeometry args={[10.6, 4.5, 8.4]} />
        </mesh>
        <mesh position={[0, 2.8, -10]} castShadow receiveShadow material={m.facadeSecondary}>
          <boxGeometry args={[38, 5.6, 8.5]} />
        </mesh>

        <mesh position={[0, 0.58, 7.25]} castShadow receiveShadow material={m.concrete}>
          <boxGeometry args={[8.4, 1.15, 2.6]} />
        </mesh>
        <Staircase position={[0, 0.02, 8.02]} material={m.concrete} />

        <mesh position={[0, 2.55, 6.45]} castShadow receiveShadow material={m.trim}>
          <boxGeometry args={[7.6, 0.3, 2]} />
        </mesh>
        <mesh position={[0, 1.5, 6.08]} castShadow receiveShadow material={m.glass}>
          <boxGeometry args={[4.2, 2.2, 0.22]} />
        </mesh>
        <mesh position={[-2.3, 1.75, 6.08]} castShadow receiveShadow material={m.glassDark}>
          <boxGeometry args={[0.95, 1.65, 0.2]} />
        </mesh>
        <mesh position={[2.3, 1.75, 6.08]} castShadow receiveShadow material={m.glassDark}>
          <boxGeometry args={[0.95, 1.65, 0.2]} />
        </mesh>
        <mesh position={[-1.05, 1.35, 6.2]} castShadow receiveShadow material={m.windowFrame}>
          <boxGeometry args={[0.08, 2.15, 0.32]} />
        </mesh>
        <mesh position={[1.05, 1.35, 6.2]} castShadow receiveShadow material={m.windowFrame}>
          <boxGeometry args={[0.08, 2.15, 0.32]} />
        </mesh>
        <mesh position={[0, 2.92, 6.62]} castShadow receiveShadow material={m.facadeAccent}>
          <boxGeometry args={[8.15, 0.18, 0.36]} />
        </mesh>
        <mesh position={[-2.65, 1.7, 6.88]} castShadow receiveShadow material={m.metal}>
          <boxGeometry args={[0.1, 2.3, 0.1]} />
        </mesh>
        <mesh position={[2.65, 1.7, 6.88]} castShadow receiveShadow material={m.metal}>
          <boxGeometry args={[0.1, 2.3, 0.1]} />
        </mesh>
        <mesh position={[-0.3, 1.45, 6.21]} castShadow receiveShadow material={m.metal}>
          <boxGeometry args={[0.04, 0.38, 0.04]} />
        </mesh>
        <mesh position={[0.3, 1.45, 6.21]} castShadow receiveShadow material={m.metal}>
          <boxGeometry args={[0.04, 0.38, 0.04]} />
        </mesh>
        <mesh position={[-3, 0.84, 8.45]} castShadow receiveShadow material={m.metal}>
          <boxGeometry args={[0.06, 1.1, 1.75]} />
        </mesh>
        <mesh position={[3, 0.84, 8.45]} castShadow receiveShadow material={m.metal}>
          <boxGeometry args={[0.06, 1.1, 1.75]} />
        </mesh>
        <mesh position={[-3, 1.37, 8.45]} castShadow receiveShadow material={m.metal}>
          <boxGeometry args={[0.06, 0.06, 1.75]} />
        </mesh>
        <mesh position={[3, 1.37, 8.45]} castShadow receiveShadow material={m.metal}>
          <boxGeometry args={[0.06, 0.06, 1.75]} />
        </mesh>

        <mesh position={[0, 7.12, 5.65]} castShadow receiveShadow material={m.signageBlue}>
          <boxGeometry args={[8.6, 1.5, 0.28]} />
        </mesh>
        <Text position={[0, 7.35, 5.83]} fontSize={0.46} color="#f8fafc" anchorX="center" anchorY="middle" material={m.signageWhite}>
          CENTRE HOSPITALIER
        </Text>
        <Text position={[0, 6.98, 5.83]} fontSize={0.24} color="#e2e8f0" anchorX="center" anchorY="middle" material={m.signageWhite}>
          INTELLIGENT
        </Text>

        <group position={[0, 7.35, 5.84]}>
          <mesh material={m.emergencyRed}>
            <boxGeometry args={[0.24, 0.82, 0.08]} />
          </mesh>
          <mesh material={m.emergencyRed}>
            <boxGeometry args={[0.82, 0.24, 0.08]} />
          </mesh>
        </group>

        <mesh position={[0, 3.65, 5.58]} castShadow receiveShadow material={m.trim}>
          <boxGeometry args={[18.4, 0.22, 0.24]} />
        </mesh>
        <mesh position={[0, 4.98, 4.52]} castShadow receiveShadow material={m.trim}>
          <boxGeometry args={[14.3, 0.2, 0.22]} />
        </mesh>

        <WindowGrid position={[0, 1.85, 5.58]} rows={2} cols={9} frameMaterial={m.windowFrame} glassMaterial={m.glass} />
        <WindowGrid
          position={[0, 5.18, 4.58]}
          rows={2}
          cols={7}
          cell={[1.12, 0.86]}
          gap={[0.44, 0.54]}
          frameMaterial={m.windowFrame}
          glassMaterial={m.glass}
        />

        <WindowGrid
          position={[-14, 2.2, 4.73]}
          rows={2}
          cols={4}
          cell={[1.1, 0.86]}
          gap={[0.55, 0.7]}
          frameMaterial={m.windowFrame}
          glassMaterial={m.glass}
        />
        <WindowGrid
          position={[14, 2.2, 4.73]}
          rows={2}
          cols={4}
          cell={[1.1, 0.86]}
          gap={[0.55, 0.7]}
          frameMaterial={m.windowFrame}
          glassMaterial={m.glass}
        />

        <WindowGrid
          position={[-19.35, 2.3, 0.4]}
          rotation={[0, Math.PI / 2, 0]}
          rows={2}
          cols={3}
          cell={[1.06, 0.84]}
          gap={[0.58, 0.7]}
          frameMaterial={m.windowFrame}
          glassMaterial={m.glass}
        />
        <WindowGrid
          position={[19.35, 2.3, 0.4]}
          rotation={[0, -Math.PI / 2, 0]}
          rows={2}
          cols={3}
          cell={[1.06, 0.84]}
          gap={[0.58, 0.7]}
          frameMaterial={m.windowFrame}
          glassMaterial={m.glass}
        />

        <WindowGrid
          position={[0, 2.6, -5.7]}
          rotation={[0, Math.PI, 0]}
          rows={3}
          cols={13}
          cell={[1.06, 0.8]}
          gap={[0.44, 0.56]}
          frameMaterial={m.windowFrame}
          glassMaterial={m.glass}
        />
      </group>

      <LampPost position={[-7.4, 0, 10.6]} material={m.lamp} glowMaterial={m.lampGlow} />
      <LampPost position={[7.4, 0, 10.6]} material={m.lamp} glowMaterial={m.lampGlow} />
      <LampPost position={[-16.5, 0, 11.4]} material={m.lamp} glowMaterial={m.lampGlow} />
      <LampPost position={[16.5, 0, 11.4]} material={m.lamp} glowMaterial={m.lampGlow} />
    </group>
  );
}
