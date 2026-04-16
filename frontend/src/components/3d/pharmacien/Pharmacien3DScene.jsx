import { useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { useNavigate } from 'react-router-dom';
import PharmacyRoom from './PharmacyRoom';

const zones = [
  {
    id: 'ordonnances',
    label: 'Bureau ordonnances',
    route: '/pharmacien/ordonnances',
    color: '#0ea5e9',
    position: [0.15, 0.08, 2.75],
    size: [2.8, 0.14, 1.35],
  },
  {
    id: 'stock',
    label: 'Zone stock in/out',
    route: '/pharmacien/stock',
    color: '#22c55e',
    position: [-4.95, 0.08, -1.05],
    size: [1.9, 0.14, 2.6],
  },
  {
    id: 'expired',
    label: 'Produits expires',
    route: '/pharmacien/products/expired',
    color: '#ef4444',
    position: [5.55, 0.08, 4.4],
    size: [2.15, 0.14, 1.2],
  },
];

const defaultCamera = {
  position: [2.7, 2.05, 5.4],
  target: [0.9, 1.28, 1],
};

const Pharmacien3DScene = () => {
  const navigate = useNavigate();
  const controlsRef = useRef(null);
  const [activeZoneId, setActiveZoneId] = useState(null);

  useEffect(() => {
    document.body.style.cursor = activeZoneId ? 'pointer' : 'default';

    return () => {
      document.body.style.cursor = 'default';
    };
  }, [activeZoneId]);

  const handleZoneClick = (zoneId) => {
    const zone = zones.find((item) => item.id === zoneId);

    if (zone?.route) {
      navigate(zone.route);
    }
  };

  return (
    <div className="app-panel-strong p-3 sm:p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-[0.24em] text-cyan-700">Espace 3D pharmacien</p>
        <p className="text-xs text-slate-500">Vue immersive pharmacie: rayons medicaments, comptoir et pharmacien</p>
      </div>

      <div className="mb-3 flex flex-wrap gap-2">
        {zones.map((zone) => (
          <button
            key={`zone-shortcut-${zone.id}`}
            type="button"
            onMouseEnter={() => setActiveZoneId(zone.id)}
            onMouseLeave={() => setActiveZoneId(null)}
            onClick={() => navigate(zone.route)}
            className="app-button-secondary px-3 py-1.5 text-xs"
          >
            {zone.label}
          </button>
        ))}
      </div>

      <div className="h-[320px] overflow-hidden rounded-2xl border border-cyan-100 bg-slate-100 sm:h-[420px] lg:h-[500px]">
        <Canvas shadows dpr={[1, 1.8]} camera={{ position: defaultCamera.position, fov: 48 }}>
          <color attach="background" args={['#dce7f0']} />
          <fog attach="fog" args={['#dce7f0', 9, 25]} />

          <ambientLight intensity={0.34} />
          <hemisphereLight intensity={0.4} skyColor="#f8fafc" groundColor="#d2dde8" />
          <directionalLight
            position={[4.4, 8.4, 5.2]}
            intensity={1.18}
            castShadow
            shadow-mapSize-width={2048}
            shadow-mapSize-height={2048}
            shadow-camera-near={1}
            shadow-camera-far={30}
            shadow-camera-left={-11}
            shadow-camera-right={11}
            shadow-camera-top={11}
            shadow-camera-bottom={-11}
          />
          <pointLight position={[-3.7, 3.05, 0.4]} intensity={0.52} color="#f8fafc" distance={11} decay={1.8} />
          <pointLight position={[0, 3.05, 0.4]} intensity={0.54} color="#f8fafc" distance={11} decay={1.8} />
          <pointLight position={[3.7, 3.05, 0.4]} intensity={0.52} color="#f8fafc" distance={11} decay={1.8} />
          <pointLight position={[1.5, 2.2, 1.8]} intensity={0.3} color="#fef3c7" distance={4.8} decay={2.1} />
          <pointLight position={[5.1, 2.2, 4.2]} intensity={0.24} color="#f87171" distance={5.5} decay={2} />
          <pointLight position={[5.15, 2.35, 1.95]} intensity={0.2} color="#38bdf8" distance={5} decay={2} />

          <PharmacyRoom
            zones={zones}
            activeZoneId={activeZoneId}
            onZoneEnter={setActiveZoneId}
            onZoneLeave={() => setActiveZoneId(null)}
            onZoneClick={handleZoneClick}
          />

          <OrbitControls
            ref={controlsRef}
            enablePan={false}
            enableZoom
            enableRotate
            enableDamping
            dampingFactor={0.08}
            zoomSpeed={0.78}
            rotateSpeed={0.56}
            minDistance={2.3}
            maxDistance={7.8}
            minPolarAngle={0.82}
            maxPolarAngle={1.36}
            maxAzimuthAngle={Math.PI * 0.5}
            minAzimuthAngle={-Math.PI * 0.5}
            target={defaultCamera.target}
          />
        </Canvas>
      </div>
    </div>
  );
};

export default Pharmacien3DScene;
