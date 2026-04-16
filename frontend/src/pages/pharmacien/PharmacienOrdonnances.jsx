import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import RoleLayout from '../../components/RoleLayout';
import { ordonnanceApi } from '../../api';

const getListFromResponse = (response) => {
  const payload = response?.data;

  if (Array.isArray(payload)) {
    return payload;
  }

  if (Array.isArray(payload?.data)) {
    return payload.data;
  }

  return [];
};

const PharmacienOrdonnances = () => {
  const [ordonnances, setOrdonnances] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOrdonnances = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await ordonnanceApi.list({
        per_page: 100,
        ...(statusFilter ? { status: statusFilter } : {}),
      });

      setOrdonnances(getListFromResponse(response));
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Impossible de charger les ordonnances.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrdonnances();
  }, [statusFilter]);

  const metrics = useMemo(() => {
    return ordonnances.reduce(
      (acc, item) => {
        const key = item.status || 'pending';
        acc.total += 1;
        acc[key] = (acc[key] || 0) + 1;
        return acc;
      },
      { total: 0, pending: 0, partially_dispensed: 0, dispensed: 0 }
    );
  }, [ordonnances]);

  return (
    <RoleLayout
      role="pharmacien"
      title="Ordonnances"
      subtitle="Selectionnez une ordonnance pour consulter ses lignes et lancer la dispensation"
    >
      <section className="app-hero rounded-3xl p-6 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-widest text-cyan-100">Workflow pharmacie</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">File de dispensation</h2>
        <p className="mt-2 max-w-2xl text-cyan-50">
          Les statuts et lignes sont synchronises avec les nouveaux endpoints ordonnances.
        </p>
      </section>

      {error ? <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p> : null}

      <section className="grid gap-4 md:grid-cols-4">
        <article className="app-stat border-cyan-200 bg-cyan-50 p-4">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">Total</p>
          <p className="mt-2 text-2xl font-bold text-slate-950">{metrics.total}</p>
        </article>
        <article className="app-stat border-amber-200 bg-amber-50 p-4">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">En attente</p>
          <p className="mt-2 text-2xl font-bold text-slate-950">{metrics.pending || 0}</p>
        </article>
        <article className="app-stat border-orange-200 bg-orange-50 p-4">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">Partielles</p>
          <p className="mt-2 text-2xl font-bold text-slate-950">{metrics.partially_dispensed || 0}</p>
        </article>
        <article className="app-stat border-emerald-200 bg-emerald-50 p-4">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">Dispensees</p>
          <p className="mt-2 text-2xl font-bold text-slate-950">{metrics.dispensed || 0}</p>
        </article>
      </section>

      <section className="app-panel p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-bold text-slate-900">Liste ordonnances</h3>
          <div className="flex flex-wrap items-center gap-2">
            <select
              className="app-input max-w-[220px]"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="">Tous les statuts</option>
              <option value="pending">pending</option>
              <option value="partially_dispensed">partially_dispensed</option>
              <option value="dispensed">dispensed</option>
            </select>
            <button className="app-button-secondary px-3 py-2 text-sm" onClick={loadOrdonnances}>Actualiser</button>
          </div>
        </div>

        <div className="mt-4 app-table-wrap">
          <table className="app-table text-sm">
            <thead>
              <tr>
                <th>ID</th>
                <th>Patient</th>
                <th>Date</th>
                <th>Statut</th>
                <th>Nb lignes</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {ordonnances.map((ordonnance) => (
                <tr key={ordonnance.id}>
                  <td>#{ordonnance.id}</td>
                  <td>{ordonnance?.patient?.name || '-'}</td>
                  <td>{ordonnance.date || '-'}</td>
                  <td>{ordonnance.status || '-'}</td>
                  <td>{Array.isArray(ordonnance.lignes) ? ordonnance.lignes.length : 0}</td>
                  <td>
                    <Link className="app-button-secondary px-3 py-1.5 text-xs" to={`/pharmacien/ordonnances/${ordonnance.id}`}>
                      Ouvrir
                    </Link>
                  </td>
                </tr>
              ))}
              {!loading && ordonnances.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-slate-500">Aucune ordonnance a traiter.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </RoleLayout>
  );
};

export default PharmacienOrdonnances;
