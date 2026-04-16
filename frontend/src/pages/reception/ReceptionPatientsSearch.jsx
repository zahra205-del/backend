import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import RoleLayout from '../../components/RoleLayout';
import { receptionistApi } from '../../api';

const ReceptionPatientsSearch = () => {
  const [search, setSearch] = useState('');
  const [patients, setPatients] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadPatients = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await receptionistApi.listPatients({ search, page, per_page: 10 });
      setPatients(response?.data?.data || []);
      setLastPage(response?.data?.last_page || 1);
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Impossible de charger les patients.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPatients();
  }, [page]);

  const handleSearch = async (event) => {
    event.preventDefault();
    setPage(1);
    await loadPatients();
  };

  const showDetails = async (patientId) => {
    setError('');

    try {
      const response = await receptionistApi.getPatientDetails(patientId);
      setSelectedPatient(response?.data?.data || null);
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Impossible de recuperer les details du patient.');
    }
  };

  return (
    <RoleLayout role="reception" title="Rechercher un patient" subtitle="Recherche rapide et consultation de fiche patient depuis l accueil.">
      <section className="app-hero rounded-[1.75rem] p-6 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-cyan-100/90">Reception / recherche</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">Rechercher un patient</h2>
          <p className="mt-2 max-w-2xl text-cyan-50/85">Recherche rapide et consultation de fiche patient depuis l accueil.</p>
          {error ? <p className="mt-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-700">{error}</p> : null}

          <form onSubmit={handleSearch} className="mt-4 flex gap-2">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Nom, email, telephone"
              className="app-input w-full"
            />
            <button className="app-button-primary px-4 py-2">Rechercher</button>
          </form>
        </section>

        <section className="grid gap-6 lg:grid-cols-[1.2fr,1fr]">
          <article className="app-panel-strong p-5">
            {loading ? <p className="text-slate-500">Chargement...</p> : null}

            <div className="app-table-wrap">
              <table className="app-table text-sm">
                <thead>
                  <tr>
                    <th className="px-3 py-2 font-semibold">Patient</th>
                    <th className="px-3 py-2 font-semibold">Email</th>
                    <th className="px-3 py-2 font-semibold">Telephone</th>
                    <th className="px-3 py-2 font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {patients.map((patient) => (
                    <tr key={patient.id}>
                      <td className="px-3 py-2 text-slate-900">{patient.name}</td>
                      <td className="px-3 py-2 text-slate-700">{patient.email}</td>
                      <td className="px-3 py-2 text-slate-700">{patient.phone || '-'}</td>
                      <td className="px-3 py-2">
                        <div className="flex gap-2">
                          <button onClick={() => showDetails(patient.id)} className="app-button-primary px-3 py-1 text-xs">
                            Voir fiche
                          </button>
                          <Link to={`/receptionniste/patients/${patient.id}/edit`} className="app-button-secondary px-3 py-1 text-xs">
                            Modifier
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-3 flex items-center justify-between">
              <p className="text-sm text-slate-500">Page {page} / {lastPage}</p>
              <div className="flex gap-2">
                <button onClick={() => setPage((prev) => Math.max(1, prev - 1))} disabled={page <= 1} className="app-button-secondary px-3 py-1 text-sm disabled:opacity-50">Precedent</button>
                <button onClick={() => setPage((prev) => Math.min(lastPage, prev + 1))} disabled={page >= lastPage} className="app-button-secondary px-3 py-1 text-sm disabled:opacity-50">Suivant</button>
              </div>
            </div>
          </article>

          <article className="app-panel-strong p-5">
            <h2 className="text-xl font-bold text-slate-950">Fiche patient</h2>
            {selectedPatient ? (
              <div className="mt-4 grid gap-2 text-sm text-slate-700">
                <p><span className="font-semibold text-slate-900">Nom:</span> {selectedPatient.name}</p>
                <p><span className="font-semibold text-slate-900">Email:</span> {selectedPatient.email}</p>
                <p><span className="font-semibold text-slate-900">Telephone:</span> {selectedPatient.profile?.phone || '-'}</p>
                <p><span className="font-semibold text-slate-900">Date naissance:</span> {selectedPatient.profile?.date_of_birth || '-'}</p>
                <p><span className="font-semibold text-slate-900">Genre:</span> {selectedPatient.profile?.gender || '-'}</p>
                <p><span className="font-semibold text-slate-900">Adresse:</span> {selectedPatient.profile?.address || '-'}</p>
                <p><span className="font-semibold text-slate-900">Contact urgence:</span> {selectedPatient.profile?.emergency_contact || '-'}</p>
                <p><span className="font-semibold text-slate-900">Admissions:</span> {(selectedPatient.admissions || []).length}</p>
                <p><span className="font-semibold text-slate-900">Rendez-vous:</span> {(selectedPatient.appointments || []).length}</p>
                <div className="pt-2">
                  <Link to={`/receptionniste/patients/${selectedPatient.id}/edit`} className="app-button-primary px-4 py-2 text-xs">
                    Modifier ce patient
                  </Link>
                </div>
              </div>
            ) : (
              <p className="mt-4 text-sm text-slate-500">Selectionnez un patient dans la liste.</p>
            )}
          </article>
        </section>
    </RoleLayout>
  );
};

export default ReceptionPatientsSearch;
