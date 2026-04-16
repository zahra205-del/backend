export default function Tree({ position, scale = 1 }) {
  return (
    <group position={position} scale={[scale, scale, scale]}>
      <mesh position={[0, 0.7, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.12, 0.2, 1.4, 10]} />
        <meshStandardMaterial color="#5b3c2d" roughness={0.95} />
      </mesh>

      <mesh position={[0, 2.05, 0]} castShadow receiveShadow>
        <sphereGeometry args={[0.95, 18, 18]} />
        <meshStandardMaterial color="#5f8450" roughness={0.88} metalness={0.02} />
      </mesh>
      <mesh position={[0.45, 1.8, 0.25]} castShadow receiveShadow>
        <sphereGeometry args={[0.58, 16, 16]} />
        <meshStandardMaterial color="#6b9358" roughness={0.9} metalness={0.02} />
      </mesh>
      <mesh position={[-0.5, 1.75, -0.2]} castShadow receiveShadow>
        <sphereGeometry args={[0.55, 16, 16]} />
        <meshStandardMaterial color="#5a804a" roughness={0.92} metalness={0.02} />
      </mesh>
      <mesh position={[0, 2.55, -0.12]} castShadow receiveShadow>
        <sphereGeometry args={[0.5, 14, 14]} />
        <meshStandardMaterial color="#547946" roughness={0.94} metalness={0.01} />
      </mesh>
    </group>
  );
}
