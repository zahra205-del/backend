import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment, ContactShadows, Html, useProgress } from '@react-three/drei';
import ReferenceHospitalModel from './ReferenceHospitalModel.jsx';

function Loader() {
  const { progress } = useProgress();

  return (
    <Html center>
      <div className="flex min-w-[200px] flex-col items-center justify-center rounded-2xl bg-white/90 p-6 shadow-xl ring-1 ring-slate-900/5 backdrop-blur-md">
        <div className="relative mb-4 h-12 w-12">
          <div className="absolute inset-0 rounded-full border-4 border-cyan-100" />
          <div className="absolute inset-0 animate-spin rounded-full border-4 border-cyan-600 border-t-transparent" />
        </div>
        <div className="text-sm font-semibold uppercase tracking-wide text-slate-700">Rendu 3D</div>
        <div className="mt-1 text-xs text-slate-500">{progress.toFixed(0)}%</div>
      </div>
    </Html>
  );
}

export default function Hospital3DViewer() {
  return (
    <div className="group relative h-full w-full overflow-hidden rounded-2xl bg-gradient-to-br from-[#e8eff5] via-[#dde7ef] to-[#d6e2eb] shadow-2xl ring-1 ring-slate-900/10">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-900/20 via-transparent to-cyan-100/30 opacity-90" />

      <Canvas shadows dpr={[1, 2]} gl={{ antialias: true }} camera={{ position: [19, 10.5, 21], fov: 36 }}>
        <color attach="background" args={['#e6edf3']} />
        <fog attach="fog" args={['#d7e0e8', 30, 84]} />

        <hemisphereLight intensity={0.5} color="#f5f8fb" groundColor="#bec8d2" />
        <ambientLight intensity={0.14} />

        <directionalLight
          position={[23, 28, 16]}
          intensity={1.06}
          castShadow
          shadow-bias={-0.00008}
          shadow-normalBias={0.02}
          shadow-radius={4}
          shadow-mapSize={[4096, 4096]}
          shadow-camera-left={-32}
          shadow-camera-right={32}
          shadow-camera-top={24}
          shadow-camera-bottom={-24}
        />
        <directionalLight position={[-16, 11, -12]} intensity={0.24} color="#d3e0ec" />
        <spotLight
          position={[0, 8.2, 9.4]}
          angle={0.44}
          penumbra={0.65}
          intensity={0.32}
          distance={26}
          color="#fff3dc"
          castShadow
          shadow-mapSize={[1024, 1024]}
        />

        <Environment preset="city" environmentIntensity={0.62} />

        <Suspense fallback={<Loader />}>
          <ReferenceHospitalModel />
        </Suspense>

        <ContactShadows position={[0, -0.55, 0]} opacity={0.36} scale={66} blur={2.8} far={19} color="#4b5563" />

        <OrbitControls
          enablePan={false}
          target={[0, 3.2, 0]}
          enableDamping
          dampingFactor={0.06}
          rotateSpeed={0.42}
          zoomSpeed={0.68}
          minPolarAngle={Math.PI / 3.3}
          maxPolarAngle={Math.PI / 2.12}
          minAzimuthAngle={-0.9}
          maxAzimuthAngle={0.9}
          minDistance={17}
          maxDistance={33}
        />
      </Canvas>

      <div className="absolute left-4 top-4 flex gap-2">
        <span className="inline-flex items-center rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-medium text-cyan-800 shadow-sm ring-1 ring-cyan-900/10 backdrop-blur-sm">
          <span className="mr-1.5 h-1.5 w-1.5 animate-pulse rounded-full bg-cyan-500" />
          Vue Architecturale
        </span>
        <span className="inline-flex items-center rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-medium text-slate-800 shadow-sm ring-1 ring-slate-900/10 backdrop-blur-sm">
          Interactif
        </span>
      </div>

      <div className="pointer-events-none absolute bottom-4 left-0 right-0 text-center">
        <span className="inline-flex items-center rounded-full bg-slate-900/50 px-3 py-1 text-xs font-medium text-white backdrop-blur-md">
          Glissez pour explorer la maquette premium
        </span>
      </div>
    </div>
  );
}
