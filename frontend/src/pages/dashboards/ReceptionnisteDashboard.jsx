import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import RoleLayout from '../../components/RoleLayout';
import { receptionistApi } from '../../api';

const quickActions = [
  {
    key: 'register',
    title: 'Enregistrer un patient',
    subtitle: 'Creation et dossier administratif.',
    to: '/receptionniste/patients/new',
    className: 'border-cyan-200 bg-cyan-50 text-cyan-800',
  },
  {
    key: 'search',
    title: 'Rechercher un patient',
    subtitle: 'Retrouver rapidement un patient existant.',
    to: '/receptionniste/patients/search',
    className: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  },
  {
    key: 'admission',
    title: 'Nouvelle admission',
    subtitle: 'Initialiser le parcours d admission.',
    to: '/receptionniste/admissions/new',
    className: 'border-amber-200 bg-amber-50 text-amber-800',
  },
  {
    key: 'appointments',
    title: 'Gerer les rendez-vous',
    subtitle: 'Consulter et organiser le planning patient.',
    to: '/receptionniste/appointments',
    className: 'border-indigo-200 bg-indigo-50 text-indigo-800',
  },
  {
    key: 'availability',
    title: 'Consulter les disponibilites',
    subtitle: 'Orientation vers le bon service.',
    to: '/receptionniste/orientations',
    className: 'border-rose-200 bg-rose-50 text-rose-800',
  },
  {
    key: 'messages',
    title: 'Messagerie patients',
    subtitle: 'Echanges securises avec le portail patient.',
    to: '/receptionniste/messages',
    className: 'border-indigo-200 bg-indigo-50 text-indigo-800',
  },
];

const getCurrentAction = (pathname) => {
  if (pathname.includes('/patients/new')) {
    return quickActions[0];
  }

  if (pathname.includes('/patients/search')) {
    return quickActions[1];
  }

  if (pathname.includes('/admissions/new')) {
    return quickActions[2];
  }

  if (pathname.includes('/appointments')) {
    return quickActions[3];
  }

  if (pathname.includes('/availability') || pathname.includes('/orientations')) {
    return quickActions[4];
  }

  if (pathname.includes('/messages')) {
    return quickActions[5];
  }

  return null;
};

const ReceptionnisteDashboard = () => {
  const location = useLocation();
  const user = useMemo(() => JSON.parse(localStorage.getItem('user') || 'null'), []);
  const [stats, setStats] = useState({
    patients: 0,
    todaysAppointments: 0,
    admissionsCount: 0,
    pendingOrientations: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const currentAction = useMemo(() => getCurrentAction(location.pathname), [location.pathname]);

  useEffect(() => {
    const loadStats = async () => {
      setLoading(true);
      setError('');

      try {
        const [patientsResponse, appointmentsResponse, orientationsResponse, admissionsResponse] = await Promise.all([
          receptionistApi.listPatients({ page: 1, per_page: 1 }),
          receptionistApi.listAppointments(),
          receptionistApi.listOrientations({ page: 1, per_page: 1, status: 'pending' }),
          receptionistApi.listAdmissions({ page: 1, per_page: 1 }),
        ]);

        const patientsTotal = Number(patientsResponse?.data?.total || 0);
        const appointments = appointmentsResponse?.data?.data || [];
        const today = new Date().toISOString().slice(0, 10);
        const todaysAppointments = appointments.filter((item) => {
          const value = String(item?.appointment_at || '');
          return value.slice(0, 10) === today;
        }).length;
        const admissionsCount = Number(admissionsResponse?.data?.total || 0);
        const pendingOrientations = Number(orientationsResponse?.data?.total || 0);

        setStats((previous) => ({
          ...previous,
          patients: patientsTotal,
          todaysAppointments,
          admissionsCount,
          pendingOrientations,
        }));
      } catch (requestError) {
        setError(requestError?.response?.data?.message || 'Impossible de charger les indicateurs reception.');
      } finally {
        setLoading(false);
      }
    };

    loadStats();
  }, []);

  const cards = [
    { label: 'Patients en base', value: stats.patients, className: 'border-cyan-200 bg-cyan-50' },
    { label: 'Rendez-vous du jour', value: stats.todaysAppointments, className: 'border-emerald-200 bg-emerald-50' },
    { label: 'Admissions initiees', value: stats.admissionsCount, className: 'border-amber-200 bg-amber-50' },
    { label: 'Orientations en attente', value: stats.pendingOrientations, className: 'border-rose-200 bg-rose-50' },
  ];

  return (
    <RoleLayout role="reception" title="Espace Receptionniste" subtitle="Accueil, orientation et fluidification du parcours patient.">
      <section className="app-hero rounded-[1.75rem] p-6 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-cyan-100/90">Accueil reception</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">Centre operationnel reception</h2>
          <p className="mt-2 max-w-2xl text-cyan-50/85">Vision complete sur admissions, orientations et rendez-vous.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <p className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-sm text-cyan-50 backdrop-blur">
              Utilisateur connecte: <span className="font-semibold text-slate-900">{user?.name || 'Non defini'}</span>
            </p>
            <p className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-sm text-cyan-50 backdrop-blur">
              Role: <span className="font-semibold text-slate-900">{user?.role || 'Non defini'}</span>
            </p>
          </div>
          {loading ? <p className="mt-3 text-slate-500">Chargement des KPI...</p> : null}
          {error ? <p className="mt-3 text-rose-600">{error}</p> : null}
        </section>

        <section className="grid gap-4 md:grid-cols-4">
          {cards.map((card) => (
            <article key={card.label} className={`app-stat p-5 ${card.className}`}>
              <p className="text-sm font-semibold uppercase tracking-[0.22em] text-slate-500">{card.label}</p>
              <p className="mt-2 text-3xl font-bold text-slate-950">{card.value ?? 0}</p>
            </article>
          ))}
        </section>

        <section className="app-panel-strong p-5">
          <h2 className="text-xl font-bold text-slate-950">Actions rapides</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {quickActions.map((action) => (
              <Link key={action.key} to={action.to} className={`rounded-[1.25rem] border px-4 py-4 shadow-sm transition hover:-translate-y-0.5 ${action.className}`}>
                <p className="font-semibold">{action.title}</p>
                <p className="mt-1 text-sm opacity-90">{action.subtitle}</p>
              </Link>
            ))}
          </div>
        </section>

        <section className="app-panel-strong p-5">
          <h2 className="text-xl font-bold text-slate-950">Zone de travail</h2>
          {currentAction ? (
            <div className="mt-3 rounded-2xl border border-cyan-100 bg-cyan-50 px-4 py-4 text-slate-700">
              <p className="font-semibold text-slate-950">{currentAction.title}</p>
              <p className="mt-1 text-sm">{currentAction.subtitle}</p>
              <p className="mt-3 text-sm text-slate-600">
                Module operationnel: utilisez cette action rapide pour ouvrir l ecran metier correspondant.
              </p>
            </div>
          ) : (
            <p className="mt-3 text-slate-600">Selectionnez une action rapide pour commencer.</p>
          )}
        </section>
    </RoleLayout>
  );
};

export default ReceptionnisteDashboard;
