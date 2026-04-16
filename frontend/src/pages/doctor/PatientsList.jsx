import { Link } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import DoctorShell from '../../components/DoctorShell';
import { patientApi } from '../../api';

const PatientsList = () => {
  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const loadPatients = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await patientApi.list({
        search,
        page,
        per_page: 8,
      });

      setPatients(response.data.data || []);
      setLastPage(response.data.last_page || 1);
    } catch (err) {
      setError(err?.response?.data?.message || 'Impossible de charger la liste des patients.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPatients();
  }, [page]);

  const filteredPatients = useMemo(() => {
    return patients;
  }, [patients]);

  const handleSearch = async (event) => {
    event.preventDefault();
    setPage(1);
    await loadPatients();
    setToast('Recherche appliquee.');
    setTimeout(() => setToast(''), 1200);
  };

  return (
    <DoctorShell
      title="Mes Patients"
      subtitle="Suivi des patients et acces rapide aux dossiers."
      activeKey="patients"
      rightContent={
        <form onSubmit={handleSearch} className="flex w-full gap-2 sm:w-auto">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher..."
            className="w-full rounded-xl border border-slate-300 px-4 py-2 sm:w-64"
          />
          <button className="rounded-xl bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700">OK</button>
        </form>
      }
    >
      {toast ? <p className="rounded-xl bg-emerald-100 px-4 py-3 text-emerald-700">{toast}</p> : null}
      {loading ? <p className="rounded-xl bg-white px-4 py-3 text-slate-600">Chargement...</p> : null}
      {error ? <p className="rounded-xl bg-rose-100 px-4 py-3 text-rose-700">{error}</p> : null}

      {!loading && !error ? (
        <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="overflow-hidden rounded-2xl border border-slate-200">
            <table className="min-w-full bg-white text-sm">
              <thead className="bg-slate-100 text-left text-slate-700">
                <tr>
                  <th className="px-4 py-3 font-semibold">Patient</th>
                  <th className="px-4 py-3 font-semibold">Email</th>
                  <th className="px-4 py-3 font-semibold">Telephone</th>
                  <th className="px-4 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredPatients.map((patient) => (
                  <tr key={patient.id} className="border-t border-slate-200">
                    <td className="px-4 py-3 font-semibold text-slate-900">{patient.name}</td>
                    <td className="px-4 py-3 text-slate-700">{patient.email}</td>
                    <td className="px-4 py-3 text-slate-700">{patient.phone || '-'}</td>
                    <td className="px-4 py-3">
                      <Link
                        to={`/medecin/patients/${patient.id}`}
                        className="rounded-lg bg-blue-600 px-3 py-2 font-semibold text-white hover:bg-blue-700"
                      >
                        Voir dossier
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex items-center justify-between">
            <p className="text-sm text-slate-500">Page {page} / {lastPage}</p>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                disabled={page <= 1}
                className="rounded-lg border border-slate-300 px-3 py-1 text-sm disabled:opacity-50"
              >
                Precedent
              </button>
              <button
                onClick={() => setPage((prev) => Math.min(lastPage, prev + 1))}
                disabled={page >= lastPage}
                className="rounded-lg border border-slate-300 px-3 py-1 text-sm disabled:opacity-50"
              >
                Suivant
              </button>
            </div>
          </div>
        </article>
      ) : null}
    </DoctorShell>
  );
};

export default PatientsList;
