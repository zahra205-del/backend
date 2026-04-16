import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DoctorShell from '../../components/DoctorShell';
import { patientApi } from '../../api';

const asArray = (value) => value.split(',').map((item) => item.trim()).filter(Boolean);

const MedicalRecordForm = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [patientId, setPatientId] = useState(searchParams.get('patientId') || '');
  const [allergies, setAllergies] = useState('');
  const [medicalHistory, setMedicalHistory] = useState('');
  const [currentTreatments, setCurrentTreatments] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      await patientApi.updateMedicalRecord(Number(patientId), {
        allergies: asArray(allergies),
        medical_history: asArray(medicalHistory),
        current_treatments: asArray(currentTreatments),
      });

      setToast('Dossier medical mis a jour.');
      setTimeout(() => navigate(`/medecin/patients/${patientId}`), 900);
    } catch (err) {
      setError(err?.response?.data?.message || 'Erreur lors de la mise a jour du dossier.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <DoctorShell
      title="Modifier dossier medical"
      subtitle="Mise a jour des donnees cliniques patient."
      activeKey="records"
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
            Allergies (virgule)
            <input
              value={allergies}
              onChange={(event) => setAllergies(event.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2"
            />
          </label>

          <label className="grid gap-1 text-sm font-semibold text-slate-700">
            Historique medical (virgule)
            <input
              value={medicalHistory}
              onChange={(event) => setMedicalHistory(event.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2"
            />
          </label>

          <label className="grid gap-1 text-sm font-semibold text-slate-700">
            Traitements en cours (virgule)
            <input
              value={currentTreatments}
              onChange={(event) => setCurrentTreatments(event.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2"
            />
          </label>

          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700 disabled:opacity-70"
          >
            {loading ? 'Enregistrement...' : 'Mettre a jour'}
          </button>
        </form>
      </article>
    </DoctorShell>
  );
};

export default MedicalRecordForm;
