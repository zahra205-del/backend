import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import RoleLayout from '../../components/RoleLayout';
import { receptionistApi } from '../../api';

const initialForm = {
  first_name: '',
  last_name: '',
  email: '',
  date_of_birth: '',
  gender: '',
  phone: '',
  address: '',
  emergency_contact: '',
};

const ReceptionPatientEdit = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const loadPatient = async () => {
      setLoading(true);
      setError('');

      try {
        const response = await receptionistApi.getPatientDetails(id);
        const patient = response?.data?.data;

        if (!patient) {
          setError('Patient introuvable.');
          return;
        }

        setForm({
          first_name: patient.profile?.first_name || '',
          last_name: patient.profile?.last_name || '',
          email: patient.email || '',
          date_of_birth: patient.profile?.date_of_birth || '',
          gender: patient.profile?.gender || '',
          phone: patient.profile?.phone || '',
          address: patient.profile?.address || '',
          emergency_contact: patient.profile?.emergency_contact || '',
        });
      } catch (requestError) {
        setError(requestError?.response?.data?.message || 'Impossible de charger le patient.');
      } finally {
        setLoading(false);
      }
    };

    loadPatient();
  }, [id]);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');

    try {
      await receptionistApi.updatePatient(id, form);
      setSuccess('Patient mis a jour avec succes.');
      setTimeout(() => navigate('/receptionniste/patients/search'), 900);
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Mise a jour impossible.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <RoleLayout
      role="reception"
      title="Modifier un patient"
      subtitle="La reception peut corriger les informations administratives du patient."
    >
      <section className="app-hero rounded-[1.75rem] p-6 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.3em] text-cyan-100/90">Reception / patients</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">Edition patient</h2>
        <p className="mt-2 max-w-2xl text-cyan-50/85">Mettez a jour les donnees d'identite et de contact.</p>
      </section>

      <section className="app-panel-strong p-6">
        {loading ? <p className="text-sm text-slate-500">Chargement...</p> : null}
        {error ? <p className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}
        {success ? <p className="mb-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{success}</p> : null}

        {!loading ? (
          <form onSubmit={handleSubmit} className="grid gap-4 md:grid-cols-2">
            <div className="grid gap-2">
              <label htmlFor="edit-first-name" className="text-sm font-semibold text-slate-800">Prenom</label>
              <input id="edit-first-name" className="app-input" value={form.first_name} onChange={(event) => handleChange('first_name', event.target.value)} required />
            </div>

            <div className="grid gap-2">
              <label htmlFor="edit-last-name" className="text-sm font-semibold text-slate-800">Nom</label>
              <input id="edit-last-name" className="app-input" value={form.last_name} onChange={(event) => handleChange('last_name', event.target.value)} required />
            </div>

            <div className="grid gap-2 md:col-span-2">
              <label htmlFor="edit-email" className="text-sm font-semibold text-slate-800">Email</label>
              <input id="edit-email" type="email" className="app-input" value={form.email} onChange={(event) => handleChange('email', event.target.value)} required />
            </div>

            <div className="grid gap-2">
              <label htmlFor="edit-dob" className="text-sm font-semibold text-slate-800">Date de naissance</label>
              <input id="edit-dob" type="date" className="app-input" value={form.date_of_birth || ''} onChange={(event) => handleChange('date_of_birth', event.target.value)} />
            </div>

            <div className="grid gap-2">
              <label htmlFor="edit-gender" className="text-sm font-semibold text-slate-800">Genre</label>
              <select id="edit-gender" className="app-select" value={form.gender || ''} onChange={(event) => handleChange('gender', event.target.value)}>
                <option value="">Selectionner</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div className="grid gap-2">
              <label htmlFor="edit-phone" className="text-sm font-semibold text-slate-800">Telephone</label>
              <input id="edit-phone" className="app-input" value={form.phone || ''} onChange={(event) => handleChange('phone', event.target.value)} />
            </div>

            <div className="grid gap-2">
              <label htmlFor="edit-emergency" className="text-sm font-semibold text-slate-800">Contact urgence</label>
              <input id="edit-emergency" className="app-input" value={form.emergency_contact || ''} onChange={(event) => handleChange('emergency_contact', event.target.value)} />
            </div>

            <div className="grid gap-2 md:col-span-2">
              <label htmlFor="edit-address" className="text-sm font-semibold text-slate-800">Adresse</label>
              <textarea id="edit-address" className="app-textarea" value={form.address || ''} onChange={(event) => handleChange('address', event.target.value)} />
            </div>

            <div className="md:col-span-2 flex items-center justify-end gap-2">
              <button type="button" className="app-button-secondary px-4" onClick={() => navigate('/receptionniste/patients/search')}>
                Annuler
              </button>
              <button type="submit" disabled={saving} className="app-button-primary px-5">
                {saving ? 'Mise a jour...' : 'Enregistrer'}
              </button>
            </div>
          </form>
        ) : null}
      </section>
    </RoleLayout>
  );
};

export default ReceptionPatientEdit;
