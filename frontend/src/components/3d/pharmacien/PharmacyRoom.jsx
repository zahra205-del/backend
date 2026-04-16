import InteractiveZone from './InteractiveZone';
import PharmacienActor from './PharmacienActor';

const medicinePalette = ['#0ea5e9', '#22c55e', '#f59e0b', '#ef4444', '#6366f1', '#14b8a6', '#f97316'];

const MedicineBox = ({ position, scale = 1, tone = '#0ea5e9' }) => {
  return (
    <group position={position}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.11 * scale, 0.08 * scale, 0.07 * scale]} />
        <meshStandardMaterial color={tone} roughness={0.4} metalness={0.06} />
      </mesh>
      <mesh position={[0, 0.006 * scale, 0.036 * scale]} castShadow>
        <boxGeometry args={[0.09 * scale, 0.055 * scale, 0.01 * scale]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.28} metalness={0.08} />
      </mesh>
    </group>
  );
};

const MedicineBottle = ({ position, scale = 1, tone = '#22c55e' }) => {
  return (
    <group position={position}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[0.03 * scale, 0.032 * scale, 0.1 * scale, 16]} />
        <meshPhysicalMaterial color="#f8fafc" roughness={0.18} metalness={0.04} transmission={0.24} thickness={0.12} />
      </mesh>
      <mesh position={[0, 0.02 * scale, 0.031 * scale]} castShadow>
        <boxGeometry args={[0.046 * scale, 0.035 * scale, 0.004 * scale]} />
        <meshStandardMaterial color={tone} roughness={0.34} metalness={0.08} />
      </mesh>
      <mesh position={[0, 0.057 * scale, 0]} castShadow>
        <cylinderGeometry args={[0.022 * scale, 0.022 * scale, 0.016 * scale, 14]} />
        <meshStandardMaterial color="#0f172a" roughness={0.56} metalness={0.08} />
      </mesh>
    </group>
  );
};

const MedicineShelf = ({ position }) => {
  const rows = [-0.9, -0.3, 0.3, 0.9];
  const cols = Array.from({ length: 9 }, (_, index) => index);

  return (
    <group position={position}>
      <mesh position={[0, 1.35, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.3, 2.7, 0.42]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.72} metalness={0.08} />
      </mesh>

      {rows.map((rowY) => (
        <mesh key={`board-${rowY}`} position={[0, 1.35 + rowY, 0]} receiveShadow>
          <boxGeometry args={[1.36, 0.05, 0.46]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.68} metalness={0.1} />
        </mesh>
      ))}

      {rows.map((rowY, rowIndex) =>
        cols.map((colIndex) => {
          const x = -0.53 + colIndex * 0.13;
          const z = 0.18 - (colIndex % 2) * 0.04;
          const tone = medicinePalette[(rowIndex * cols.length + colIndex) % medicinePalette.length];

          if ((rowIndex + colIndex) % 3 === 0) {
            return (
              <MedicineBottle
                key={`bottle-${rowIndex}-${colIndex}`}
                position={[x, 1.35 + rowY + 0.09, z]}
                scale={0.9 + ((colIndex % 3) * 0.08)}
                tone={tone}
              />
            );
          }

          return (
            <MedicineBox
              key={`box-${rowIndex}-${colIndex}`}
              position={[x, 1.35 + rowY + 0.07, z]}
              scale={0.88 + ((rowIndex % 2) * 0.1)}
              tone={tone}
            />
          );
        })
      )}
    </group>
  );
};

const FloorTileGrid = () => {
  const xLines = Array.from({ length: 13 }, (_, index) => -6 + index);
  const zLines = Array.from({ length: 9 }, (_, index) => -4 + index);

  return (
    <group>
      {xLines.map((x) => (
        <mesh key={`x-line-${x}`} position={[x, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[0.025, 10]} />
          <meshStandardMaterial color="#c5d0db" roughness={0.94} metalness={0.01} />
        </mesh>
      ))}

      {zLines.map((z) => (
        <mesh key={`z-line-${z}`} position={[0, 0.005, z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[14, 0.025]} />
          <meshStandardMaterial color="#c5d0db" roughness={0.94} metalness={0.01} />
        </mesh>
      ))}
    </group>
  );
};

const CeilingPanels = () => {
  return (
    <group>
      {[-3.8, 0, 3.8].map((x) => (
        <mesh key={`ceiling-panel-${x}`} position={[x, 3.18, 0.4]} receiveShadow>
          <boxGeometry args={[2.45, 0.05, 1.05]} />
          <meshStandardMaterial color="#f8fafc" emissive="#f8fafc" emissiveIntensity={0.34} roughness={0.24} metalness={0.12} />
        </mesh>
      ))}
    </group>
  );
};

const CounterAccessories = () => {
  return (
    <group>
      {[-0.95, -0.62, -0.28, 0.04, 0.34].map((x, index) => (
        <mesh key={`counter-blister-${x}`} position={[x, 1.62 + (index % 2) * 0.006, 3.05]} castShadow>
          <boxGeometry args={[0.22, 0.012, 0.12]} />
          <meshStandardMaterial color={index % 2 === 0 ? '#e2e8f0' : '#dbeafe'} roughness={0.3} metalness={0.08} />
        </mesh>
      ))}

      {[-0.78, -0.18, 0.2].map((x, index) => (
        <MedicineBottle key={`counter-bottle-${x}`} position={[x, 1.68, 2.95]} scale={0.95} tone={medicinePalette[(index + 2) % medicinePalette.length]} />
      ))}
    </group>
  );
};

const WallCabinet = ({ position }) => {
  return (
    <group position={position}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[2.6, 1.35, 0.34]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.58} metalness={0.12} />
      </mesh>

      <mesh position={[0, 0, 0.17]} castShadow>
        <boxGeometry args={[2.54, 1.28, 0.02]} />
        <meshPhysicalMaterial color="#bfdbfe" roughness={0.12} metalness={0.08} transmission={0.36} thickness={0.08} transparent opacity={0.82} />
      </mesh>

      {[-0.44, 0, 0.44].map((x, colIndex) =>
        [-0.32, 0, 0.32].map((y, rowIndex) => {
          const idx = colIndex * 3 + rowIndex;
          return (
            <MedicineBox
              key={`cab-box-${x}-${y}`}
              position={[x, y, 0.02]}
              scale={0.92}
              tone={medicinePalette[idx % medicinePalette.length]}
            />
          );
        })
      )}
    </group>
  );
};

const PharmacyRoom = ({ zones, activeZoneId, onZoneEnter, onZoneLeave, onZoneClick }) => {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[14, 10]} />
        <meshStandardMaterial color="#d7e1eb" roughness={0.8} metalness={0.03} />
      </mesh>

      <FloorTileGrid />

      <mesh position={[0, 1.65, -4.9]} receiveShadow>
        <boxGeometry args={[14, 3.3, 0.2]} />
        <meshStandardMaterial color="#e8eef5" roughness={0.78} metalness={0.04} />
      </mesh>
      <mesh position={[-6.9, 1.65, 0]} receiveShadow>
        <boxGeometry args={[0.2, 3.3, 10]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.8} metalness={0.03} />
      </mesh>
      <mesh position={[6.9, 1.65, 0]} receiveShadow>
        <boxGeometry args={[0.2, 3.3, 10]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.8} metalness={0.03} />
      </mesh>

      <mesh position={[-3.2, 1.18, 4.85]} receiveShadow>
        <boxGeometry args={[7.2, 2.35, 0.14]} />
        <meshPhysicalMaterial color="#dbeafe" roughness={0.1} metalness={0.08} transmission={0.45} thickness={0.1} transparent opacity={0.52} />
      </mesh>
      <mesh position={[4.9, 1.18, 4.85]} receiveShadow>
        <boxGeometry args={[3.8, 2.35, 0.14]} />
        <meshPhysicalMaterial color="#dbeafe" roughness={0.1} metalness={0.08} transmission={0.45} thickness={0.1} transparent opacity={0.52} />
      </mesh>
      <mesh position={[0, 3.28, 0]} receiveShadow>
        <boxGeometry args={[14, 0.12, 10]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.84} metalness={0.02} />
      </mesh>

      <CeilingPanels />

      <MedicineShelf position={[-5.2, 0, -2.2]} />
      <MedicineShelf position={[-5.2, 0, 0.8]} />
      <MedicineShelf position={[-5.2, 0, 3.5]} />

      <mesh position={[0.1, 1, 2.7]} castShadow receiveShadow>
        <boxGeometry args={[4.3, 0.98, 1.1]} />
        <meshStandardMaterial color="#0f766e" roughness={0.42} metalness={0.18} />
      </mesh>
      <mesh position={[0.1, 1.55, 2.82]} receiveShadow>
        <boxGeometry args={[4.35, 0.12, 1.15]} />
        <meshStandardMaterial color="#2dd4bf" roughness={0.4} metalness={0.26} />
      </mesh>

      <CounterAccessories />

      <WallCabinet position={[2.55, 2, -4.66]} />
      <WallCabinet position={[-1.2, 2, -4.66]} />

      <mesh position={[4.5, 0.6, -2.6]} castShadow receiveShadow>
        <boxGeometry args={[2.3, 1.2, 2]} />
        <meshStandardMaterial color="#334155" roughness={0.78} metalness={0.05} />
      </mesh>
      <mesh position={[5.18, 1.41, -2.6]} receiveShadow>
        <boxGeometry args={[0.9, 0.08, 1.8]} />
        <meshStandardMaterial color="#64748b" roughness={0.5} metalness={0.08} />
      </mesh>
      <mesh position={[3.62, 1.41, -2.6]} receiveShadow>
        <boxGeometry args={[0.9, 0.08, 1.8]} />
        <meshStandardMaterial color="#64748b" roughness={0.5} metalness={0.08} />
      </mesh>

      <mesh position={[5.2, 1.8, 1.7]} castShadow receiveShadow>
        <boxGeometry args={[2.3, 1.2, 1.4]} />
        <meshStandardMaterial color="#1e293b" roughness={0.6} metalness={0.08} />
      </mesh>
      <mesh position={[5.2, 2.52, 1.9]} castShadow>
        <boxGeometry args={[0.92, 0.58, 0.08]} />
        <meshStandardMaterial color="#0ea5e9" emissive="#0369a1" emissiveIntensity={0.28} roughness={0.2} metalness={0.35} />
      </mesh>

      <mesh position={[5.6, 1.7, 4.4]} castShadow>
        <boxGeometry args={[2.2, 1.4, 0.14]} />
        <meshStandardMaterial color="#dc2626" emissive="#991b1b" emissiveIntensity={0.34} roughness={0.4} metalness={0.07} />
      </mesh>

      <mesh position={[2.1, 1.1, 2.75]} castShadow receiveShadow>
        <boxGeometry args={[1.55, 0.8, 0.92]} />
        <meshStandardMaterial color="#0b1220" roughness={0.6} metalness={0.2} />
      </mesh>
      <mesh position={[-1.45, 1.06, 2.78]} castShadow receiveShadow>
        <boxGeometry args={[1.05, 0.72, 0.85]} />
        <meshStandardMaterial color="#1e293b" roughness={0.66} metalness={0.14} />
      </mesh>

      <mesh position={[4.48, 2.14, -2.38]} castShadow>
        <boxGeometry args={[0.52, 0.36, 0.5]} />
        <meshStandardMaterial color="#22c55e" roughness={0.5} metalness={0.1} />
      </mesh>
      <mesh position={[4.95, 2.12, -2.95]} castShadow>
        <boxGeometry args={[0.44, 0.33, 0.44]} />
        <meshStandardMaterial color="#38bdf8" roughness={0.48} metalness={0.1} />
      </mesh>

      <PharmacienActor position={[1.22, 0, 1.65]} rotation={[0, Math.PI * 0.08, 0]} />

      {zones.map((zone) => (
        <InteractiveZone
          key={zone.id}
          id={zone.id}
          label={zone.label}
          position={zone.position}
          size={zone.size}
          color={zone.color}
          active={zone.id === activeZoneId}
          onEnter={onZoneEnter}
          onLeave={onZoneLeave}
          onClick={onZoneClick}
        />
      ))}
    </group>
  );
};

export default PharmacyRoom;
