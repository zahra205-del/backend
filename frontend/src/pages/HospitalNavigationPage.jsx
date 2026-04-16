import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLocation } from 'react-router-dom';
import Navbar from '../components/Navbar';
import HospitalInteriorViewer from '../components/threeD/HospitalInteriorViewer.jsx';

const zones = [
  {
    key: 'libre',
    title: 'Vue libre',
    detail: 'Navigation generale sans verrouillage de zone.',
    color: 'bg-slate-100 text-slate-800 border-slate-300',
  },
  {
    key: 'accueil',
    title: 'Accueil principal',
    detail: 'Comptoir reception, orientation, assises visiteurs et flux d entree.',
    color: 'bg-cyan-100 text-cyan-800 border-cyan-200',
  },
  {
    key: 'consultation',
    title: 'Consultations',
    detail: 'Cabinets medicaux, circulation patient, bureaux et zones d examen.',
    color: 'bg-sky-100 text-sky-800 border-sky-200',
  },
  {
    key: 'imagerie',
    title: 'Imagerie',
    detail: 'Salle technique de scanner, acces controle et espace equipement.',
    color: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  },
  {
    key: 'urgences',
    title: 'Urgences',
    detail: 'Circuit prioritaire, triage, brancards et prise en charge immediate.',
    color: 'bg-rose-100 text-rose-800 border-rose-200',
  },
  {
    key: 'pharmacie',
    title: 'Pharmacie',
    detail: 'Comptoir de delivrance, rayonnages et file de retrait ordonance.',
    color: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
  {
    key: 'hospitalisation',
    title: 'Etage hospitalisation',
    detail: 'Unite de soins, chambres surveillees, poste infirmier et suivi continu.',
    color: 'bg-amber-100 text-amber-800 border-amber-200',
  },
];

const roleSpacePreset = {
  admin: {
    defaultZone: 'libre',
    roleTitle: 'Administrateur',
    backPath: '/admin',
    backLabel: 'Retour dashboard admin',
  },
  directeur: {
    defaultZone: 'libre',
    roleTitle: 'Directeur',
    backPath: '/directeur',
    backLabel: 'Retour dashboard directeur',
  },
  medecin: {
    defaultZone: 'consultation',
    roleTitle: 'Medecin',
    backPath: '/medecin',
    backLabel: 'Retour portail medecin',
  },
  infirmiere: {
    defaultZone: 'hospitalisation',
    roleTitle: 'Infirmiere',
    backPath: '/infirmiere',
    backLabel: 'Retour portail infirmier',
  },
  receptionniste: {
    defaultZone: 'accueil',
    roleTitle: 'Receptionniste',
    backPath: '/receptionniste',
    backLabel: 'Retour portail reception',
  },
  patient: {
    defaultZone: 'accueil',
    roleTitle: 'Patient',
    backPath: '/patient',
    backLabel: 'Retour portail patient',
  },
  visiteur: {
    defaultZone: 'libre',
    roleTitle: 'Visiteur',
    backPath: '/',
    backLabel: 'Retour accueil',
  },
};

const HospitalNavigationPage = ({ roleHint = null }) => {
  const location = useLocation();
  const [activeZone, setActiveZone] = useState('libre');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const viewerWrapperRef = useRef(null);

  const resolvedRole = useMemo(() => {
    const searchParams = new URLSearchParams(location.search || '');
    const roleFromQuery = (searchParams.get('role') || '').trim().toLowerCase();

    if (roleHint && roleSpacePreset[roleHint]) {
      return roleHint;
    }

    if (roleFromQuery && roleSpacePreset[roleFromQuery]) {
      return roleFromQuery;
    }

    try {
      const user = JSON.parse(localStorage.getItem('user') || 'null');
      const roleFromStorage = (user?.role || '').trim().toLowerCase();
      if (roleFromStorage && roleSpacePreset[roleFromStorage]) {
        return roleFromStorage;
      }
    } catch {
      return 'visiteur';
    }

    return 'visiteur';
  }, [location.search, roleHint]);

  const rolePreset = roleSpacePreset[resolvedRole] || roleSpacePreset.visiteur;

  const activeZoneMeta = useMemo(
    () => zones.find((zone) => zone.key === activeZone) || zones[0],
    [activeZone]
  );
  const cameraPresetByZone = useMemo(
    () => ({
      libre: {
        position: [0.2, 9.4, 18.2],
        target: [0, 1.15, -2.9],
        controls: {
          minDistance: 4.8,
          maxDistance: 36,
          minPolarAngle: 0.42,
          maxPolarAngle: 1.44,
          rotateSpeed: 0.62,
          zoomSpeed: 0.78,
          panSpeed: 1.05,
        },
        bounds: {
          minY: 1.15,
          maxY: 11.2,
          minX: -15.5,
          maxX: 15.5,
          minZ: -17.2,
          maxZ: 13.2,
          targetMinY: 0.6,
          targetMaxY: 4.2,
        },
      },
      accueil: {
        position: [0.3, 4.6, 11.4],
        target: [0, 1.2, 4.9],
        controls: {
          minDistance: 5.2,
          maxDistance: 14,
          minPolarAngle: 0.62,
          maxPolarAngle: 1.34,
          minAzimuthAngle: -0.95,
          maxAzimuthAngle: 0.95,
          rotateSpeed: 0.58,
          zoomSpeed: 0.62,
          panSpeed: 0.88,
        },
        bounds: {
          minY: 1.2,
          maxY: 7.8,
          minX: -3.8,
          maxX: 3.8,
          minZ: 2.8,
          maxZ: 11.9,
          targetMinY: 0.8,
          targetMaxY: 2.7,
        },
      },
      consultation: {
        position: [-8.8, 4.8, 5.4],
        target: [-6.15, 1.2, -1.25],
        controls: {
          minDistance: 5,
          maxDistance: 14,
          minPolarAngle: 0.62,
          maxPolarAngle: 1.36,
          minAzimuthAngle: -1.02,
          maxAzimuthAngle: 1.02,
          rotateSpeed: 0.58,
          zoomSpeed: 0.62,
          panSpeed: 0.88,
        },
        bounds: {
          minY: 1.2,
          maxY: 8,
          minX: -9.1,
          maxX: -3.3,
          minZ: -4.9,
          maxZ: 6.4,
          targetMinY: 0.78,
          targetMaxY: 2.72,
        },
      },
      imagerie: {
        position: [8.8, 4.8, 5.4],
        target: [6.15, 1.25, -1.3],
        controls: {
          minDistance: 5,
          maxDistance: 14,
          minPolarAngle: 0.62,
          maxPolarAngle: 1.36,
          minAzimuthAngle: -1.02,
          maxAzimuthAngle: 1.02,
          rotateSpeed: 0.58,
          zoomSpeed: 0.62,
          panSpeed: 0.88,
        },
        bounds: {
          minY: 1.2,
          maxY: 8,
          minX: 3.3,
          maxX: 9.1,
          minZ: -4.9,
          maxZ: 6.4,
          targetMinY: 0.78,
          targetMaxY: 2.72,
        },
      },
      urgences: {
        position: [-8.8, 4.8, -2.1],
        target: [-6.15, 1.2, -8.1],
        controls: {
          minDistance: 5,
          maxDistance: 14,
          minPolarAngle: 0.62,
          maxPolarAngle: 1.36,
          minAzimuthAngle: -1.04,
          maxAzimuthAngle: 1.04,
          rotateSpeed: 0.58,
          zoomSpeed: 0.62,
          panSpeed: 0.88,
        },
        bounds: {
          minY: 1.2,
          maxY: 8,
          minX: -9.1,
          maxX: -3.3,
          minZ: -11.4,
          maxZ: -1.2,
          targetMinY: 0.78,
          targetMaxY: 2.72,
        },
      },
      pharmacie: {
        position: [8.8, 4.8, -2.1],
        target: [6.15, 1.2, -8.05],
        controls: {
          minDistance: 5,
          maxDistance: 14,
          minPolarAngle: 0.62,
          maxPolarAngle: 1.36,
          minAzimuthAngle: -1.04,
          maxAzimuthAngle: 1.04,
          rotateSpeed: 0.58,
          zoomSpeed: 0.62,
          panSpeed: 0.88,
        },
        bounds: {
          minY: 1.2,
          maxY: 8,
          minX: 3.3,
          maxX: 9.1,
          minZ: -11.4,
          maxZ: -1.2,
          targetMinY: 0.78,
          targetMaxY: 2.72,
        },
      },
      hospitalisation: {
        position: [0.2, 8.4, 4.6],
        target: [0, 4.35, -2.6],
        controls: {
          minDistance: 4.8,
          maxDistance: 15,
          minPolarAngle: 0.5,
          maxPolarAngle: 1.32,
          minAzimuthAngle: -1.12,
          maxAzimuthAngle: 1.12,
          rotateSpeed: 0.56,
          zoomSpeed: 0.62,
          panSpeed: 0.82,
        },
        bounds: {
          minY: 3.2,
          maxY: 10.8,
          minX: -5.4,
          maxX: 5.4,
          minZ: -9.2,
          maxZ: 2.3,
          targetMinY: 3.35,
          targetMaxY: 5.6,
        },
      },
    }),
    []
  );
  const activeCameraPreset = cameraPresetByZone[activeZone] || cameraPresetByZone.libre;

  useEffect(() => {
    const searchParams = new URLSearchParams(location.search || '');
    const requestedZone = (searchParams.get('zone') || '').trim().toLowerCase();

    if (requestedZone && cameraPresetByZone[requestedZone]) {
      setActiveZone(requestedZone);
      return;
    }

    setActiveZone(rolePreset.defaultZone || 'libre');
  }, [cameraPresetByZone, location.search, rolePreset.defaultZone]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === viewerWrapperRef.current);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    if (!viewerWrapperRef.current) {
      return;
    }

    try {
      if (document.fullscreenElement === viewerWrapperRef.current) {
        await document.exitFullscreen();
        return;
      }

      await viewerWrapperRef.current.requestFullscreen();
    } catch {
      // Ignore fullscreen API rejection and keep page usable.
    }
  }, []);

  const resetView = useCallback(() => {
    setResetSignal((value) => value + 1);
  }, []);

  return (
    <div className="app-page pb-10">
      <div className="px-4 pt-6 sm:px-8">
        <div className="app-shell flex flex-col gap-8 sm:gap-10">
          <Navbar />

          <section className="app-panel-strong grid gap-6 p-6 lg:grid-cols-[0.95fr_1.05fr] lg:p-8">
            <div className="space-y-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan-700">Navigation interieure</p>
                <h1 className="mt-2 text-3xl font-bold text-slate-900">Explorer l hopital de l interieur</h1>
                <p className="mt-3 text-sm text-slate-600">
                  Commencez en vue architecturale globale, puis selectionnez une zone pour un focus clinique. Cette vue complete la maquette 3D exterieure sans charger la page d accueil.
                </p>
                <p className="mt-3 inline-flex rounded-full bg-cyan-100 px-3 py-1 text-xs font-semibold text-cyan-800">
                  Espace 3D: {rolePreset.roleTitle}
                </p>
              </div>

              <div className="grid gap-3">
                {zones.map((zone) => {
                  const selected = zone.key === activeZone;
                  return (
                    <button
                      key={zone.key}
                      type="button"
                      onClick={() => setActiveZone(zone.key)}
                      className={`w-full rounded-2xl border px-4 py-3 text-left transition ${
                        selected
                          ? `${zone.color} shadow-sm`
                          : 'border-slate-200 bg-white/80 text-slate-700 hover:border-cyan-200 hover:bg-cyan-50/50'
                      }`}
                    >
                      <p className="text-sm font-semibold">{zone.title}</p>
                      <p className="mt-1 text-xs">{zone.detail}</p>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white/70 p-4 text-sm text-slate-700">
                <p className="font-semibold text-slate-900">Zone active: {activeZoneMeta.title}</p>
                <p className="mt-1 text-xs text-slate-500">{activeZoneMeta.detail}</p>
              </div>

              <div className="flex flex-wrap gap-3">
                <Link to={rolePreset.backPath} className="app-button-secondary">
                  {rolePreset.backLabel}
                </Link>
                <a href="#viewer" className="app-button-primary">
                  Voir la navigation
                </a>
                <button type="button" onClick={toggleFullscreen} className="app-button-secondary">
                  {isFullscreen ? 'Quitter plein ecran' : 'Plein ecran'}
                </button>
                <button type="button" onClick={resetView} className="app-button-secondary">
                  Reinitialiser vue
                </button>
              </div>
            </div>

            <div
              id="viewer"
              ref={viewerWrapperRef}
              className={`relative w-full overflow-hidden bg-slate-900/10 ${isFullscreen ? 'h-screen rounded-none' : 'h-[420px] rounded-2xl sm:h-[500px]'}`}
            >
              <button
                type="button"
                onClick={toggleFullscreen}
                className="absolute right-3 top-3 z-20 rounded-full border border-slate-200 bg-white/90 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm backdrop-blur hover:bg-white"
              >
                {isFullscreen ? 'Fermer plein ecran' : 'Plein ecran'}
              </button>

              <button
                type="button"
                onClick={resetView}
                className="absolute right-3 top-14 z-20 rounded-full border border-slate-200 bg-white/90 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm backdrop-blur hover:bg-white"
              >
                Reinitialiser vue
              </button>

              <HospitalInteriorViewer
                activeZone={activeZone}
                isFullscreen={isFullscreen}
                cameraPreset={activeCameraPreset}
                resetSignal={resetSignal}
              />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default HospitalNavigationPage;
