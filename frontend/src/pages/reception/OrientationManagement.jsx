import { useMemo, useState } from 'react';
import RoleLayout from '../../components/RoleLayout';
import { receptionistApi } from '../../api';
import useDataSync from '../../hooks/useDataSync';

const serviceOptions = [
  'Urgences',
  'Cardiologie',
  'Dermatologie',
  'Pediatrie',
  'Medecine generale',
  'Neurologie',
  'Imagerie',
  'Laboratoire',
  'Hospitalisation',
];

const emptyForm = {
  patient_id: '',
  target_service: 'Urgences',
  doctor_id: '',
  priority: 'normal',
  orientation_notes: '',
};

const statusClasses = {
  pending: 'bg-amber-100 text-amber-800',
  in_progress: 'bg-cyan-100 text-cyan-800',
  completed: 'bg-emerald-100 text-emerald-800',
  cancelled: 'bg-rose-100 text-rose-800',
};

const OrientationManagement = () => {
  const user = useMemo(() => JSON.parse(localStorage.getItem('user') || 'null'), []);
  const [form, setForm] = useState(emptyForm);
  const [patients, setPatients] = useState([]);
  const [patientSearch, setPatientSearch] = useState('');
  const [availabilityGroups, setAvailabilityGroups] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const doctors = useMemo(() => {
    return availabilityGroups.flatMap((group) =>
      (group.doctors || []).map((doctor) => ({
        ...doctor,
        value: doctor.id || doctor.user_id || doctor.doctor_id || '',
        service: group.service,
      })),
    );
  }, [availabilityGroups]);

  const selectedDoctor = useMemo(() => {
    if (!form.doctor_id) {
      return null;
    }

    return doctors.find((doctor) => String(doctor.id) === String(form.doctor_id)) || null;
  }, [doctors, form.doctor_id]);

  const loadData = async () => {
    setLoading(true);
    setError('');

    try {
      const [patientsResponse, availabilityResponse, orientationsResponse] = await Promise.all([
        receptionistApi.listPatients({ page: 1, per_page: 30, search: patientSearch }),
        receptionistApi.getAvailabilities(),
        receptionistApi.listOrientations({ page: 1, per_page: 12 }),
      ]);

      setPatients(patientsResponse?.data?.data || []);
      setAvailabilityGroups(availabilityResponse?.data?.data || []);
      setHistory(orientationsResponse?.data?.data || []);
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Impossible de charger les donnees orientation.');
    } finally {
      setLoading(false);
    }
  };

  useDataSync(loadData, { intervalMs: 20000 });

  const showToast = (message) => {
    setToast(message);
    setTimeout(() => setToast(''), 1600);
  };

  const submitOrientation = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');

    try {
      const snapshot = selectedDoctor
        ? {
            doctor_name: selectedDoctor.name,
            service: selectedDoctor.service,
            slots: selectedDoctor.slots || [],
          }
        : null;

      await receptionistApi.createOrientation({
        patient_id: Number(form.patient_id),
        target_service: form.target_service,
        doctor_id: form.doctor_id ? Number(form.doctor_id) : null,
        priority: form.priority,
        orientation_notes: form.orientation_notes,
        availability_snapshot: snapshot,
      });

      setForm(emptyForm);
      showToast('Orientation enregistree avec succes.');
      await loadData();
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Impossible d enregistrer l orientation.');
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (orientationId, status) => {
    setError('');

    try {
      await receptionistApi.updateOrientationStatus(orientationId, { status });
      showToast('Statut orientation mis a jour.');
      await loadData();
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Impossible de mettre a jour le statut.');
    }
  };

  return (
    <RoleLayout role="reception" title="Orientation patient" subtitle="Orientation rapide vers le bon service avec visibilite des disponibilites.">
      <section className="app-hero rounded-[1.75rem] p-6 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-cyan-100/90">Reception / orientation</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">Orientation Patient - Reception</h2>
          <p className="mt-2 max-w-2xl text-cyan-50/85">Orientez rapidement un patient vers le bon service avec visibilite sur les disponibilites.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <p className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-sm text-cyan-50 backdrop-blur">
              Utilisateur connecte: <span className="font-semibold text-slate-900">{user?.name || 'Non defini'}</span>
            </p>
            <p className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-sm text-cyan-50 backdrop-blur">
              Role: <span className="font-semibold text-slate-900">{user?.role || 'Non defini'}</span>
            </p>
          </div>
          {toast ? <p className="mt-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-700">{toast}</p> : null}
          {error ? <p className="mt-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-700">{error}</p> : null}
        </section>

        <section className="grid gap-6 lg:grid-cols-[1fr,1fr]">
          <article className="app-panel-strong p-5">
            <h2 className="text-xl font-bold text-slate-950">Nouvelle orientation</h2>

            <form onSubmit={submitOrientation} className="mt-4 grid gap-3">
              <div className="grid gap-2">
                <label htmlFor="patient-search" className="text-sm font-medium text-slate-700">Recherche patient</label>
                <div className="flex gap-2">
                  <input
                    id="patient-search"
                    className="app-input w-full"
                    placeholder="Nom ou email patient"
                    value={patientSearch}
                    onChange={(event) => setPatientSearch(event.target.value)}
                  />
                  <button
                    type="button"
                    className="app-button-secondary px-3 py-2 text-sm"
                    onClick={loadData}
                  >
                    Chercher
                  </button>
                </div>
              </div>

              <select
                className="app-select"
                value={form.patient_id}
                onChange={(event) => setForm((previous) => ({ ...previous, patient_id: event.target.value }))}
                required
              >
                <option value="">Selectionner un patient</option>
                {patients.map((patient) => (
                  <option key={patient.id} value={patient.id}>
                    {patient.name} - {patient.email}
                  </option>
                ))}
              </select>

              <select
                className="app-select"
                value={form.target_service}
                onChange={(event) => setForm((previous) => ({ ...previous, target_service: event.target.value }))}
                required
              >
                {serviceOptions.map((service) => (
                  <option key={service} value={service}>
                    {service}
                  </option>
                ))}
              </select>

              <select
                className="app-select"
                value={form.doctor_id}
                onChange={(event) => setForm((previous) => ({ ...previous, doctor_id: event.target.value }))}
              >
                <option value="">Aucun medecin specifique</option>
                {doctors.map((doctor, index) => (
                  <option key={`${doctor.name}-${index}`} value={doctor.value}>
                    {doctor.name} ({doctor.service})
                  </option>
                ))}
              </select>

                {!doctors.length ? (
                  <p className="text-sm text-amber-700">
                    Aucun medecin disponible pour le moment. Verifie le seed des comptes medecins.
                  </p>
                ) : null}

              <select
                className="app-select"
                value={form.priority}
                onChange={(event) => setForm((previous) => ({ ...previous, priority: event.target.value }))}
              >
                <option value="low">Basse</option>
                <option value="normal">Normale</option>
                <option value="high">Haute</option>
                <option value="urgent">Urgente</option>
              </select>

              <textarea
                className="app-textarea min-h-28"
                placeholder="Notes d orientation"
                value={form.orientation_notes}
                onChange={(event) => setForm((previous) => ({ ...previous, orientation_notes: event.target.value }))}
              />

              <button
                type="submit"
                disabled={saving}
                className="app-button-primary disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? 'Enregistrement...' : 'Valider orientation'}
              </button>
            </form>
          </article>

          <article className="app-panel-strong p-5">
            <h2 className="text-xl font-bold text-slate-950">Disponibilites par service</h2>
            {loading ? <p className="mt-3 text-slate-500">Chargement...</p> : null}

            <div className="mt-4 grid gap-3">
              {availabilityGroups.map((group) => (
                <div key={group.service} className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
                  <p className="font-semibold text-slate-900">{group.service}</p>
                  <div className="mt-2 grid gap-2">
                    {(group.doctors || []).map((doctor) => (
                      <div key={`${group.service}-${doctor.name}`} className="rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-700">
                        <p className="font-medium text-slate-900">{doctor.name}</p>
                        <p className="mt-1">{(doctor.slots || []).join(' | ') || 'Aucune plage disponible'}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </article>
        </section>

        <section className="app-panel-strong p-5">
          <h2 className="text-xl font-bold text-slate-950">Historique des orientations</h2>

          <div className="app-table-wrap mt-4">
            <table className="app-table text-sm">
              <thead>
                <tr>
                  <th className="px-3 py-2 font-semibold">Patient</th>
                  <th className="px-3 py-2 font-semibold">Service</th>
                  <th className="px-3 py-2 font-semibold">Priorite</th>
                  <th className="px-3 py-2 font-semibold">Statut</th>
                  <th className="px-3 py-2 font-semibold">Date</th>
                  <th className="px-3 py-2 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {history.map((item) => (
                  <tr key={item.id}>
                    <td className="px-3 py-2 text-slate-900">{item.patient?.name || 'Patient'}</td>
                    <td className="px-3 py-2 text-slate-700">{item.target_service}</td>
                    <td className="px-3 py-2 text-slate-700">{item.priority}</td>
                    <td className="px-3 py-2">
                      <span className={`app-badge ${statusClasses[item.status] || 'bg-slate-200 text-slate-700'}`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-slate-700">{String(item.oriented_at || '').slice(0, 16).replace('T', ' ')}</td>
                    <td className="px-3 py-2">
                      <div className="flex gap-2">
                        <button onClick={() => updateStatus(item.id, 'in_progress')} className="app-button-primary px-3 py-1 text-xs">En cours</button>
                        <button onClick={() => updateStatus(item.id, 'completed')} className="app-button-secondary px-3 py-1 text-xs">Terminer</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {history.length === 0 ? (
                  <tr>
                    <td className="px-3 py-3 text-slate-500" colSpan={6}>Aucune orientation enregistree.</td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>
    </RoleLayout>
  );
};

export default OrientationManagement;
