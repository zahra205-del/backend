import { useState } from 'react';
import { Link } from 'react-router-dom';
import RoleLayout from '../../components/RoleLayout';
import { receptionistApi } from '../../api';
import useDataSync from '../../hooks/useDataSync';

const statusClasses = {
  admitted: 'bg-cyan-100 text-cyan-700',
  observation: 'bg-amber-100 text-amber-700',
  discharged: 'bg-emerald-100 text-emerald-700',
};

const ReceptionAdmissionsNew = () => {
  const [admissions, setAdmissions] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortBy, setSortBy] = useState('admitted_at');
  const [sortDirection, setSortDirection] = useState('desc');
  const [loadingAdmissions, setLoadingAdmissions] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const loadAdmissions = async () => {
    setLoadingAdmissions(true);

    try {
      const response = await receptionistApi.listAdmissions({ page: 1, per_page: 12, status: statusFilter, search });
      const items = response?.data?.data || [];
      const sorted = [...items].sort((a, b) => {
        const aValue = sortBy === 'patient' ? String(a?.patient?.name || '') : String(a?.[sortBy] || '');
        const bValue = sortBy === 'patient' ? String(b?.patient?.name || '') : String(b?.[sortBy] || '');

        if (sortDirection === 'asc') {
          return aValue.localeCompare(bValue);
        }

        return bValue.localeCompare(aValue);
      });

      setAdmissions(sorted);
    } catch (error) {
      if (error) {
        setAdmissions([]);
      }
    } finally {
      setLoadingAdmissions(false);
    }
  };

  useDataSync(loadAdmissions, {
    deps: [statusFilter, sortBy, sortDirection],
    intervalMs: 15000,
  });

  const updateAdmissionStatus = async (admissionId, status) => {
    setError('');

    try {
      await receptionistApi.updateAdmissionStatus(admissionId, { status });
      setToast('Statut admission mis a jour.');
      await loadAdmissions();
      setTimeout(() => setToast(''), 1200);
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Mise a jour du statut impossible.');
    }
  };

  return (
    <RoleLayout role="reception" title="Suivi admissions" subtitle="Suivre les admissions et piloter les statuts sans recrer de dossier.">
      <section className="app-hero rounded-[1.75rem] p-6 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-cyan-100/90">Reception / admissions</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">Suivi des admissions</h2>
          <p className="mt-2 max-w-2xl text-cyan-50/85">La creation d admission se fait uniquement via Affectation lit.</p>
          <div className="mt-4">
            <Link to="/receptionniste/admissions/new" className="app-button-primary inline-flex px-4 py-2">
              Aller vers Affectation lit
            </Link>
          </div>
          {toast ? <p className="mt-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-700">{toast}</p> : null}
          {error ? <p className="mt-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-700">{error}</p> : null}
        </section>

        <section className="app-panel-strong p-6">
          <div className="mb-3 flex gap-2">
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Chercher un patient" className="app-input w-full" />
            <button
              type="button"
              onClick={async () => {
                await loadAdmissions();
              }}
              className="app-button-primary px-4 py-2"
            >
              OK
            </button>
          </div>
        </section>

        <section className="app-panel-strong p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-slate-950">Suivi des admissions</h2>
            <div className="flex items-center gap-2">
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="app-select px-3 py-2 text-sm"
              >
                <option value="">Tous les statuts</option>
                <option value="admitted">admitted</option>
                <option value="observation">observation</option>
                <option value="discharged">discharged</option>
              </select>
              <select
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value)}
                className="app-select px-3 py-2 text-sm"
              >
                <option value="admitted_at">Tri: date admission</option>
                <option value="patient">Tri: patient</option>
                <option value="status">Tri: statut</option>
              </select>
              <select
                value={sortDirection}
                onChange={(event) => setSortDirection(event.target.value)}
                className="app-select px-3 py-2 text-sm"
              >
                <option value="desc">Desc</option>
                <option value="asc">Asc</option>
              </select>
            </div>
          </div>

          {loadingAdmissions ? <p className="text-slate-500">Chargement des admissions...</p> : null}

          <div className="app-table-wrap">
            <table className="app-table text-sm">
              <thead>
                <tr>
                  <th className="px-3 py-2 font-semibold">Patient</th>
                  <th className="px-3 py-2 font-semibold">Date admission</th>
                  <th className="px-3 py-2 font-semibold">Service</th>
                  <th className="px-3 py-2 font-semibold">Chambre</th>
                  <th className="px-3 py-2 font-semibold">Lit</th>
                  <th className="px-3 py-2 font-semibold">Statut</th>
                  <th className="px-3 py-2 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {admissions.map((admission) => (
                  <tr key={admission.id}>
                    <td className="px-3 py-2 text-slate-900">{admission.patient?.name || '-'}</td>
                    <td className="px-3 py-2 text-slate-700">{String(admission.admitted_at || '').replace('T', ' ').slice(0, 16)}</td>
                    <td className="px-3 py-2 text-slate-700">{admission.service?.name || '-'}</td>
                    <td className="px-3 py-2 text-slate-700">{admission.room?.room_number || '-'}</td>
                    <td className="px-3 py-2 text-slate-700">{admission.bed?.bed_letter || '-'}</td>
                    <td className="px-3 py-2">
                      <span className={`app-badge ${statusClasses[admission.status] || 'bg-slate-200 text-slate-700'}`}>
                        {admission.status}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex gap-2">
                        <button onClick={() => updateAdmissionStatus(admission.id, 'observation')} className="app-button-secondary px-3 py-1 text-xs">Observation</button>
                        <button onClick={() => updateAdmissionStatus(admission.id, 'admitted')} className="app-button-primary px-3 py-1 text-xs">Admitted</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!loadingAdmissions && admissions.length === 0 ? (
                  <tr>
                    <td className="px-3 py-3 text-slate-500" colSpan={7}>Aucune admission trouvee.</td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>
    </RoleLayout>
  );
};

export default ReceptionAdmissionsNew;
