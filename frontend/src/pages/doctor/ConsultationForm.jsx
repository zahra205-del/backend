import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DoctorShell from '../../components/DoctorShell';
import doctorApi from '../../utils/doctorApi';

const parseTags = (value) => {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
};

const ConsultationForm = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    patient_id: searchParams.get('patientId') || '',
    consultation_date: '',
    notes: '',
    diagnosis: '',
    treatment: '',
    ai_suggestions: '',
    general_info: '',
    antecedents: '',
    allergies: '',
    treatments: '',
  });

  useEffect(() => {
    const loadPatients = async () => {
      setLoading(true);
      setError('');

      try {
        const response = await doctorApi.getPatients();
        setPatients(response.data.data || []);
      } catch (err) {
        setError(err?.response?.data?.message || 'Impossible de charger les patients.');
      } finally {
        setLoading(false);
      }
    };

    loadPatients();
  }, []);

  const handleChange = (e) => {
    setForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      await doctorApi.createConsultation({
        patient_id: Number(form.patient_id),
        consultation_date: form.consultation_date || undefined,
        notes: form.notes,
        diagnosis: form.diagnosis || undefined,
        treatment: form.treatment || undefined,
        ai_suggestions: form.ai_suggestions || undefined,
        medical_record: {
          general_info: form.general_info || null,
          antecedents: parseTags(form.antecedents),
          allergies: parseTags(form.allergies),
          treatments: parseTags(form.treatments),
        },
      });

      navigate(`/medecin/patients/${form.patient_id}`);
    } catch (err) {
      setError(err?.response?.data?.message || 'Erreur lors de la creation de la consultation.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DoctorShell
      title="Nouvelle consultation"
      subtitle="Saisissez la consultation et mettez a jour le dossier medical du patient."
      activeKey="consultations"
    >
      <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        {loading ? <p className="text-slate-600">Chargement des patients...</p> : null}
        {error ? <p className="rounded-xl bg-rose-100 px-3 py-2 text-rose-700">{error}</p> : null}

        {!loading ? (
          <form onSubmit={handleSubmit} className="grid gap-4">
            <label className="grid gap-1 text-sm font-semibold text-slate-700">
              Patient
              <select
                name="patient_id"
                value={form.patient_id}
                onChange={handleChange}
                required
                className="rounded-xl border border-slate-300 px-3 py-2"
              >
                <option value="">Selectionnez un patient</option>
                {patients.map((patient) => (
                  <option key={patient.id} value={patient.id}>
                    {patient.name} ({patient.email})
                  </option>
                ))}
              </select>
            </label>

            <label className="grid gap-1 text-sm font-semibold text-slate-700">
              Date de consultation
              <input
                type="datetime-local"
                name="consultation_date"
                value={form.consultation_date}
                onChange={handleChange}
                className="rounded-xl border border-slate-300 px-3 py-2"
              />
            </label>

            <label className="grid gap-1 text-sm font-semibold text-slate-700">
              Notes medicales
              <textarea
                name="notes"
                value={form.notes}
                onChange={handleChange}
                rows={4}
                required
                className="rounded-xl border border-slate-300 px-3 py-2"
              />
            </label>

            <label className="grid gap-1 text-sm font-semibold text-slate-700">
              Diagnostic
              <textarea
                name="diagnosis"
                value={form.diagnosis}
                onChange={handleChange}
                rows={3}
                className="rounded-xl border border-slate-300 px-3 py-2"
              />
            </label>

            <label className="grid gap-1 text-sm font-semibold text-slate-700">
              Traitement
              <textarea
                name="treatment"
                value={form.treatment}
                onChange={handleChange}
                rows={3}
                className="rounded-xl border border-slate-300 px-3 py-2"
              />
            </label>

            <label className="grid gap-1 text-sm font-semibold text-slate-700">
              Suggestions IA (simulation)
              <textarea
                name="ai_suggestions"
                value={form.ai_suggestions}
                onChange={handleChange}
                rows={2}
                placeholder="Champ libre pour simulation IA"
                className="rounded-xl border border-slate-300 px-3 py-2"
              />
            </label>

            <h2 className="mt-2 text-lg font-bold text-slate-900">Mise a jour dossier patient</h2>

            <label className="grid gap-1 text-sm font-semibold text-slate-700">
              Informations generales
              <textarea
                name="general_info"
                value={form.general_info}
                onChange={handleChange}
                rows={2}
                className="rounded-xl border border-slate-300 px-3 py-2"
              />
            </label>

            <label className="grid gap-1 text-sm font-semibold text-slate-700">
              Antecedents (separes par virgule)
              <input
                type="text"
                name="antecedents"
                value={form.antecedents}
                onChange={handleChange}
                className="rounded-xl border border-slate-300 px-3 py-2"
              />
            </label>

            <label className="grid gap-1 text-sm font-semibold text-slate-700">
              Allergies (separees par virgule)
              <input
                type="text"
                name="allergies"
                value={form.allergies}
                onChange={handleChange}
                className="rounded-xl border border-slate-300 px-3 py-2"
              />
            </label>

            <label className="grid gap-1 text-sm font-semibold text-slate-700">
              Traitements en cours (separes par virgule)
              <input
                type="text"
                name="treatments"
                value={form.treatments}
                onChange={handleChange}
                className="rounded-xl border border-slate-300 px-3 py-2"
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 rounded-xl bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Enregistrement...' : 'Enregistrer la consultation'}
            </button>
          </form>
        ) : null}
      </article>
    </DoctorShell>
  );
};

export default ConsultationForm;
