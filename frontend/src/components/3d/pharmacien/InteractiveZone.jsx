import { useRef } from 'react';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';

const InteractiveZone = ({
  id,
  label,
  position,
  size,
  color,
  active,
  onEnter,
  onLeave,
  onClick,
}) => {
  const fillRef = useRef(null);
  const frameRef = useRef(null);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    const pulse = 0.5 + Math.sin(t * 2.2) * 0.5;

    if (fillRef.current) {
      fillRef.current.opacity = active ? 0.3 + pulse * 0.1 : 0.12;
      fillRef.current.emissiveIntensity = active ? 0.22 + pulse * 0.2 : 0.08;
    }

    if (frameRef.current) {
      frameRef.current.opacity = active ? 0.44 + pulse * 0.2 : 0.18;
    }
  });

  return (
    <group position={position}>
      <mesh
        onPointerEnter={(event) => {
          event.stopPropagation();
          onEnter(id);
        }}
        onPointerLeave={(event) => {
          event.stopPropagation();
          onLeave(id);
        }}
        onClick={(event) => {
          event.stopPropagation();
          onClick(id);
        }}
      >
        <boxGeometry args={size} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      <mesh position={[0, -size[1] * 0.5 + 0.015, 0]} receiveShadow>
        <boxGeometry args={[size[0], 0.02, size[2]]} />
        <meshStandardMaterial
          ref={fillRef}
          color={color}
          emissive={color}
          transparent
          opacity={0.12}
          roughness={0.5}
          metalness={0.04}
          depthWrite={false}
        />
      </mesh>

      <mesh position={[0, -size[1] * 0.5 + 0.028, 0]}>
        <boxGeometry args={[size[0] + 0.03, 0.012, size[2] + 0.03]} />
        <meshBasicMaterial ref={frameRef} color={color} wireframe transparent opacity={0.18} depthWrite={false} />
      </mesh>

      {active ? (
        <Html position={[0, 0.64, 0]} center distanceFactor={8} transform>
          <div
            style={{
              background: 'rgba(14, 116, 144, 0.92)',
              color: '#f8fafc',
              border: '1px solid rgba(125, 211, 252, 0.55)',
              borderRadius: '10px',
              padding: '4px 10px',
              fontSize: '11px',
              fontWeight: 700,
              letterSpacing: '0.04em',
              whiteSpace: 'nowrap',
              boxShadow: '0 8px 20px rgba(2, 6, 23, 0.26)',
              pointerEvents: 'none',
            }}
          >
            {label}
          </div>
        </Html>
      ) : null}
    </group>
  );
};

export default InteractiveZone;
