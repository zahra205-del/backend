import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import RoleLayout from '../../components/RoleLayout';
import { adminApi } from '../../api';

const AdminDashboard = () => {
  const [stats, setStats] = useState({ patients: 0, doctors: 0, admissions: 0, security_alerts: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadStats = async () => {
      setLoading(true);
      setError('');

      try {
        const response = await adminApi.getDashboard();
        setStats(response.data.data || {});
      } catch (err) {
        setError(err?.response?.data?.message || 'Impossible de charger le dashboard admin.');
      } finally {
        setLoading(false);
      }
    };

    loadStats();
  }, []);

  const cards = [
    { label: 'Patients', value: stats.patients, className: 'border-cyan-200 bg-cyan-50' },
    { label: 'Medecins', value: stats.doctors, className: 'border-emerald-200 bg-emerald-50' },
    { label: 'Admissions', value: stats.admissions, className: 'border-amber-200 bg-amber-50' },
    { label: 'Alertes securite', value: stats.security_alerts, className: 'border-rose-200 bg-rose-50' },
  ];

  return (
    <RoleLayout
      role="admin"
      title="Dashboard Admin"
      subtitle="Pilotage global, securite et administration des utilisateurs."
    >
      <section className="app-hero rounded-3xl p-6 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-widest text-cyan-100">Administration centrale</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">Vue d ensemble institutionnelle</h2>
          <p className="mt-2 max-w-2xl text-cyan-50">Indicateurs de gouvernance, controle securite et supervision transverse.</p>
          {loading ? <p className="mt-3 text-slate-500">Chargement...</p> : null}
          {error ? <p className="mt-3 text-rose-600">{error}</p> : null}
        </section>

        <section className="grid gap-4 md:grid-cols-4">
          {cards.map((card) => (
            <article key={card.label} className={[ 'app-stat p-5', card.className ].join(' ')}>
              <p className="text-sm font-semibold uppercase tracking-[0.22em] text-slate-500">{card.label}</p>
              <p className="mt-2 text-3xl font-bold text-slate-950">{card.value ?? 0}</p>
            </article>
          ))}
        </section>

        <section className="app-panel-strong p-5">
          <h2 className="text-xl font-bold text-slate-950">Actions administrateur</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Link to="/admin/users" className="app-panel-soft px-4 py-3 font-semibold text-cyan-800">Utilisateurs</Link>
            <Link to="/admin/roles" className="app-panel-soft px-4 py-3 font-semibold text-emerald-800">Roles</Link>
            <Link to="/admin/logs" className="app-panel-soft px-4 py-3 font-semibold text-amber-800">Audit logs</Link>
            <Link to="/admin/notifications" className="app-panel-soft px-4 py-3 font-semibold text-rose-800">Notifications</Link>
          </div>
        </section>
    </RoleLayout>
  );
};

export default AdminDashboard;
