import { useEffect, useState } from 'react';
import RoleLayout from '../../components/RoleLayout';
import { directorApi } from '../../api';

const DirectorDashboard = () => {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadDashboard = async () => {
      setLoading(true);
      setError('');

      try {
        const response = await directorApi.getDashboard();
        setDashboard(response?.data?.data || null);
      } catch (requestError) {
        setError(requestError?.response?.data?.message || 'Impossible de charger le dashboard directeur.');
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  const kpis = dashboard?.kpis || {};
  const serviceOverview = dashboard?.service_overview || [];
  const recentAdmissions = dashboard?.recent_admissions || [];
  const criticalStocks = dashboard?.critical_stocks || [];
  const recentOrientations = dashboard?.recent_orientations || [];

  const cards = [
    { label: 'Patients', value: kpis.patients ?? 0, className: 'border-cyan-200 bg-cyan-50' },
    { label: 'Medecins', value: kpis.doctors ?? 0, className: 'border-emerald-200 bg-emerald-50' },
    { label: 'Admissions actives', value: kpis.active_admissions ?? 0, className: 'border-amber-200 bg-amber-50' },
    { label: 'RDV du jour', value: kpis.today_appointments ?? 0, className: 'border-indigo-200 bg-indigo-50' },
    { label: 'Orientations en attente', value: kpis.pending_orientations ?? 0, className: 'border-rose-200 bg-rose-50' },
    { label: 'Stock bas', value: kpis.low_stock_products ?? 0, className: 'border-orange-200 bg-orange-50' },
  ];

  return (
    <RoleLayout role="directeur" title="Portail Directeur" subtitle="Pilotage global, KPI et surveillance transversale.">
      <section className="app-hero rounded-[1.75rem] p-6 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.3em] text-cyan-100/90">Direction / KPI</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">Vue globale de l hopital</h2>
        <p className="mt-2 max-w-2xl text-cyan-50/85">Suivi de l activite, de l occupation, des flux et des alertes critiques.</p>
        {loading ? <p className="mt-3 text-cyan-50">Chargement des indicateurs...</p> : null}
        {error ? <p className="mt-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-700">{error}</p> : null}
      </section>

      <section className="grid gap-4 md:grid-cols-3 xl:grid-cols-6">
        {cards.map((card) => (
          <article key={card.label} className={`app-stat p-5 ${card.className}`}>
            <p className="text-sm font-semibold uppercase tracking-[0.22em] text-slate-500">{card.label}</p>
            <p className="mt-2 text-3xl font-bold text-slate-950">{card.value}</p>
          </article>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.1fr,0.9fr]">
        <article className="app-panel-strong p-5">
          <h3 className="text-xl font-bold text-slate-950">Occupation des services</h3>
          <div className="mt-4 app-table-wrap">
            <table className="app-table text-sm">
              <thead>
                <tr>
                  <th className="px-3 py-2 font-semibold">Service</th>
                  <th className="px-3 py-2 font-semibold">Chambres</th>
                  <th className="px-3 py-2 font-semibold">Lits</th>
                  <th className="px-3 py-2 font-semibold">Occupes</th>
                  <th className="px-3 py-2 font-semibold">Disponibles</th>
                  <th className="px-3 py-2 font-semibold">Taux</th>
                </tr>
              </thead>
              <tbody>
                {serviceOverview.map((service) => (
                  <tr key={service.id}>
                    <td className="px-3 py-2 text-slate-900">{service.name}</td>
                    <td className="px-3 py-2 text-slate-700">{service.rooms_count}</td>
                    <td className="px-3 py-2 text-slate-700">{service.beds_count}</td>
                    <td className="px-3 py-2 text-slate-700">{service.occupied_beds_count}</td>
                    <td className="px-3 py-2 text-slate-700">{service.available_beds_count}</td>
                    <td className="px-3 py-2 text-slate-700">{service.occupancy_rate}%</td>
                  </tr>
                ))}
                {!loading && serviceOverview.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-3 py-3 text-slate-500">Aucun service disponible.</td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </article>

        <article className="app-panel-strong p-5">
          <h3 className="text-xl font-bold text-slate-950">Alertes stock critiques</h3>
          <div className="mt-4 grid gap-3">
            {criticalStocks.map((product) => (
              <div key={product.id} className="rounded-2xl border border-amber-200 bg-amber-50 p-3">
                <p className="font-semibold text-amber-900">{product.name}</p>
                <p className="text-xs text-amber-800">SKU: {product.sku}</p>
                <p className="mt-1 text-sm text-amber-800">
                  Stock {product.current_stock} / Min {product.min_stock} | Manque {product.shortage}
                </p>
              </div>
            ))}
            {!loading && criticalStocks.length === 0 ? <p className="text-sm text-slate-500">Aucune alerte stock.</p> : null}
          </div>
        </article>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <article className="app-panel-strong p-5">
          <h3 className="text-xl font-bold text-slate-950">Admissions recentes</h3>
          <div className="mt-4 app-table-wrap">
            <table className="app-table text-sm">
              <thead>
                <tr>
                  <th className="px-3 py-2 font-semibold">Patient</th>
                  <th className="px-3 py-2 font-semibold">Service</th>
                  <th className="px-3 py-2 font-semibold">Chambre</th>
                  <th className="px-3 py-2 font-semibold">Lit</th>
                  <th className="px-3 py-2 font-semibold">Statut</th>
                </tr>
              </thead>
              <tbody>
                {recentAdmissions.map((admission) => (
                  <tr key={admission.id}>
                    <td className="px-3 py-2 text-slate-900">{admission.patient}</td>
                    <td className="px-3 py-2 text-slate-700">{admission.service || '-'}</td>
                    <td className="px-3 py-2 text-slate-700">{admission.room || '-'}</td>
                    <td className="px-3 py-2 text-slate-700">{admission.bed || '-'}</td>
                    <td className="px-3 py-2 text-slate-700">{admission.status}</td>
                  </tr>
                ))}
                {!loading && recentAdmissions.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-3 py-3 text-slate-500">Aucune admission recente.</td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </article>

        <article className="app-panel-strong p-5">
          <h3 className="text-xl font-bold text-slate-950">Orientations recentes</h3>
          <div className="mt-4 grid gap-3">
            {recentOrientations.map((orientation) => (
              <div key={orientation.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
                <p className="font-semibold text-slate-900">{orientation.patient}</p>
                <p className="text-sm text-slate-600">Service: {orientation.service}</p>
                <p className="text-sm text-slate-600">Medecin: {orientation.doctor || '-'}</p>
                <p className="text-xs text-slate-500">Priorite: {orientation.priority} | Statut: {orientation.status}</p>
              </div>
            ))}
            {!loading && recentOrientations.length === 0 ? <p className="text-sm text-slate-500">Aucune orientation recente.</p> : null}
          </div>
        </article>
      </section>
    </RoleLayout>
  );
};

export default DirectorDashboard;
