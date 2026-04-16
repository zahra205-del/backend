import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DoctorShell from '../../components/DoctorShell';
import { patientApi } from '../../api';

const AdmissionForm = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [patientId, setPatientId] = useState(searchParams.get('patientId') || '');
  const [bedId, setBedId] = useState('');
  const [admittedAt, setAdmittedAt] = useState('');
  const [status, setStatus] = useState('admitted');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      await patientApi.createAdmission({
        patient_id: Number(patientId),
        bed_id: bedId ? Number(bedId) : null,
        admitted_at: admittedAt || undefined,
        status,
      });

      setToast('Admission enregistree avec succes.');
      setTimeout(() => navigate(`/medecin/patients/${patientId}`), 900);
    } catch (err) {
      setError(err?.response?.data?.message || 'Erreur lors de la creation de l admission.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <DoctorShell
      title="Nouvelle admission"
      subtitle="Admission et suivi d'hospitalisation du patient."
      activeKey="admissions"
    >
      <article className="mx-auto w-full max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        {toast ? <p className="mb-3 rounded-lg bg-emerald-100 px-3 py-2 text-emerald-700">{toast}</p> : null}
        {error ? <p className="mb-3 rounded-lg bg-rose-100 px-3 py-2 text-rose-700">{error}</p> : null}

        <form onSubmit={handleSubmit} className="grid gap-4">
          <label className="grid gap-1 text-sm font-semibold text-slate-700">
            Patient ID
            <input
              value={patientId}
              onChange={(event) => setPatientId(event.target.value)}
              required
              className="rounded-xl border border-slate-300 px-3 py-2"
            />
          </label>

          <label className="grid gap-1 text-sm font-semibold text-slate-700">
            Lit (optionnel)
            <input
              value={bedId}
              onChange={(event) => setBedId(event.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2"
            />
          </label>

          <label className="grid gap-1 text-sm font-semibold text-slate-700">
            Date admission
            <input
              type="datetime-local"
              value={admittedAt}
              onChange={(event) => setAdmittedAt(event.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2"
            />
          </label>

          <label className="grid gap-1 text-sm font-semibold text-slate-700">
            Statut
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2"
            >
              <option value="admitted">admitted</option>
              <option value="observation">observation</option>
              <option value="discharged">discharged</option>
            </select>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700 disabled:opacity-70"
          >
            {loading ? 'Enregistrement...' : 'Creer admission'}
          </button>
        </form>
      </article>
    </DoctorShell>
  );
};

export default AdmissionForm;
