import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const normalizeAngle = (angle) => {
  let next = angle;

  while (next > Math.PI) {
    next -= Math.PI * 2;
  }

  while (next < -Math.PI) {
    next += Math.PI * 2;
  }

  return next;
};

const PharmacienActor = ({ position = [0, 0, 0], rotation = [0, 0, 0] }) => {
  const actorRef = useRef(null);
  const bodyRef = useRef(null);
  const leftArmRef = useRef(null);
  const rightArmRef = useRef(null);
  const headRef = useRef(null);
  const leftLidRef = useRef(null);
  const rightLidRef = useRef(null);
  const leftPalmRef = useRef(null);
  const rightPalmRef = useRef(null);

  const worldPositionRef = useRef(new THREE.Vector3());
  const baseYawRef = useRef(rotation[1] || 0);
  const currentYawRef = useRef(rotation[1] || 0);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();

    if (actorRef.current) {
      actorRef.current.getWorldPosition(worldPositionRef.current);

      const dx = state.camera.position.x - worldPositionRef.current.x;
      const dz = state.camera.position.z - worldPositionRef.current.z;
      const distanceToCamera = Math.hypot(dx, dz);

      const idleTarget = baseYawRef.current + Math.sin(t * 0.35) * 0.08;

      let targetYaw = idleTarget;
      if (distanceToCamera < 7) {
        const cameraYaw = Math.atan2(dx, dz);
        const relativeYaw = normalizeAngle(cameraYaw - baseYawRef.current);
        const clampedRelativeYaw = Math.max(-1, Math.min(1, relativeYaw));
        const proximityBlend = Math.min(1, Math.max(0, (7 - distanceToCamera) / 3.2));

        targetYaw = baseYawRef.current + clampedRelativeYaw * proximityBlend + Math.sin(t * 0.45) * 0.04;
      }

      const lerpFactor = 1 - Math.exp(-5.2 * delta);
      const deltaYaw = normalizeAngle(targetYaw - currentYawRef.current);

      currentYawRef.current = normalizeAngle(currentYawRef.current + deltaYaw * lerpFactor);
      actorRef.current.rotation.y = currentYawRef.current;
    }

    if (bodyRef.current) {
      bodyRef.current.position.y = 1.08 + Math.sin(t * 1.9) * 0.017;
      bodyRef.current.rotation.z = Math.sin(t * 0.7) * 0.02;
    }

    if (headRef.current) {
      headRef.current.rotation.y = Math.sin(t * 0.45) * 0.18;
      headRef.current.rotation.x = Math.sin(t * 0.8) * 0.04;
    }

    if (leftArmRef.current) {
      leftArmRef.current.rotation.x = -0.2 + Math.sin(t * 1.1) * 0.09;
      leftArmRef.current.rotation.z = -0.06 + Math.sin(t * 0.9) * 0.03;
    }

    if (rightArmRef.current) {
      rightArmRef.current.rotation.x = -0.24 + Math.sin(t * 1.25 + 0.9) * 0.09;
      rightArmRef.current.rotation.z = 0.06 + Math.sin(t * 1.04 + 0.5) * 0.03;
    }

    if (leftPalmRef.current) {
      leftPalmRef.current.rotation.y = Math.sin(t * 1.6) * 0.12;
    }

    if (rightPalmRef.current) {
      rightPalmRef.current.rotation.y = Math.sin(t * 1.52 + 1.1) * 0.12;
    }

    const blinkPhaseA = (t * 0.37) % 1;
    const blinkPhaseB = (t * 0.53 + 0.36) % 1;
    const blinkA = blinkPhaseA > 0.94 ? Math.sin(((blinkPhaseA - 0.94) / 0.06) * Math.PI) : 0;
    const blinkB = blinkPhaseB > 0.965 ? Math.sin(((blinkPhaseB - 0.965) / 0.035) * Math.PI) : 0;
    const blink = Math.max(blinkA, blinkB);

    if (leftLidRef.current) {
      leftLidRef.current.scale.y = 1 - blink * 0.96;
      leftLidRef.current.position.y = 0.05 - blink * 0.028;
    }

    if (rightLidRef.current) {
      rightLidRef.current.scale.y = 1 - blink * 0.96;
      rightLidRef.current.position.y = 0.05 - blink * 0.028;
    }
  });

  return (
    <group ref={actorRef} position={position} rotation={[rotation[0] || 0, baseYawRef.current, rotation[2] || 0]}>
      <mesh position={[0, 0.53, 0]} castShadow receiveShadow>
        <capsuleGeometry args={[0.24, 0.86, 8, 16]} />
        <meshStandardMaterial color="#1e293b" roughness={0.66} metalness={0.05} />
      </mesh>

      <group ref={bodyRef}>
        <mesh position={[0, 1.2, 0]} castShadow receiveShadow>
          <capsuleGeometry args={[0.29, 0.86, 8, 18]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.36} metalness={0.03} />
        </mesh>

        <mesh position={[0, 1.23, 0.255]} castShadow>
          <boxGeometry args={[0.5, 0.88, 0.02]} />
          <meshStandardMaterial color="#ffffff" roughness={0.32} metalness={0.02} />
        </mesh>
        <mesh position={[0, 1.59, 0.255]} castShadow>
          <boxGeometry args={[0.16, 0.3, 0.024]} />
          <meshStandardMaterial color="#dbeafe" roughness={0.26} metalness={0.04} />
        </mesh>
        <mesh position={[0, 1.1, 0.256]} castShadow>
          <boxGeometry args={[0.38, 0.03, 0.02]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.4} metalness={0.12} />
        </mesh>

        <mesh position={[0.01, 1.27, 0.28]} castShadow>
          <boxGeometry args={[0.16, 0.2, 0.02]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.35} metalness={0.06} />
        </mesh>
        <mesh position={[0.01, 1.27, 0.3]} castShadow>
          <boxGeometry args={[0.08, 0.12, 0.01]} />
          <meshStandardMaterial color="#0284c7" emissive="#0369a1" emissiveIntensity={0.22} roughness={0.2} metalness={0.16} />
        </mesh>

        <group ref={leftArmRef} position={[-0.35, 1.34, 0]}>
          <mesh castShadow receiveShadow>
            <capsuleGeometry args={[0.08, 0.58, 8, 14]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.36} metalness={0.03} />
          </mesh>
          <group ref={leftPalmRef} position={[0, -0.35, 0.02]}>
            <mesh castShadow>
              <sphereGeometry args={[0.08, 16, 16]} />
              <meshStandardMaterial color="#f1c8a8" roughness={0.62} metalness={0.02} />
            </mesh>
          </group>
        </group>

        <group ref={rightArmRef} position={[0.35, 1.34, 0]}>
          <mesh castShadow receiveShadow>
            <capsuleGeometry args={[0.08, 0.58, 8, 14]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.36} metalness={0.03} />
          </mesh>
          <group ref={rightPalmRef} position={[0, -0.35, 0.02]}>
            <mesh castShadow>
              <sphereGeometry args={[0.08, 16, 16]} />
              <meshStandardMaterial color="#f1c8a8" roughness={0.62} metalness={0.02} />
            </mesh>
          </group>
        </group>

        <group ref={headRef} position={[0, 1.9, 0.03]}>
          <mesh castShadow>
            <sphereGeometry args={[0.21, 20, 20]} />
            <meshStandardMaterial color="#f1c8a8" roughness={0.62} metalness={0.02} />
          </mesh>
          <mesh position={[0, 0.12, -0.02]} castShadow>
            <sphereGeometry args={[0.22, 20, 20, 0, Math.PI * 2, 0, Math.PI * 0.54]} />
            <meshStandardMaterial color="#111827" roughness={0.72} metalness={0.04} />
          </mesh>
          <mesh position={[-0.07, 0.02, 0.18]}>
            <sphereGeometry args={[0.018, 12, 12]} />
            <meshStandardMaterial color="#111827" roughness={0.4} metalness={0.12} />
          </mesh>
          <mesh position={[0.07, 0.02, 0.18]}>
            <sphereGeometry args={[0.018, 12, 12]} />
            <meshStandardMaterial color="#111827" roughness={0.4} metalness={0.12} />
          </mesh>

          <mesh position={[-0.07, 0.05, 0.193]} ref={leftLidRef}>
            <boxGeometry args={[0.06, 0.018, 0.01]} />
            <meshStandardMaterial color="#f1c8a8" roughness={0.62} metalness={0.02} />
          </mesh>
          <mesh position={[0.07, 0.05, 0.193]} ref={rightLidRef}>
            <boxGeometry args={[0.06, 0.018, 0.01]} />
            <meshStandardMaterial color="#f1c8a8" roughness={0.62} metalness={0.02} />
          </mesh>

          <mesh position={[0, 0.02, 0.192]}>
            <torusGeometry args={[0.073, 0.0055, 12, 36]} />
            <meshStandardMaterial color="#0f172a" roughness={0.35} metalness={0.46} />
          </mesh>
          <mesh position={[-0.075, 0.02, 0.192]}>
            <torusGeometry args={[0.04, 0.0048, 12, 36]} />
            <meshStandardMaterial color="#0f172a" roughness={0.35} metalness={0.46} />
          </mesh>
          <mesh position={[0.075, 0.02, 0.192]}>
            <torusGeometry args={[0.04, 0.0048, 12, 36]} />
            <meshStandardMaterial color="#0f172a" roughness={0.35} metalness={0.46} />
          </mesh>
        </group>
      </group>
    </group>
  );
};

export default PharmacienActor;
