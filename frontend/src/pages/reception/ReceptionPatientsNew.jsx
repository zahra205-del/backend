import { useEffect, useMemo, useState } from 'react';
import RoleLayout from '../../components/RoleLayout';
import { receptionistApi } from '../../api';

const initialForm = {
  first_name: '',
  last_name: '',
  email: '',
  password: '',
  date_of_birth: '',
  gender: '',
  phone: '',
  address: '',
  emergency_contact: '',
  doctor_id: '',
};

const ReceptionPatientsNew = () => {
  const user = useMemo(() => JSON.parse(localStorage.getItem('user') || 'null'), []);
  const [form, setForm] = useState(initialForm);
  const [availabilityGroups, setAvailabilityGroups] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => {
    const loadAvailabilities = async () => {
      try {
        const response = await receptionistApi.getAvailabilities();
        setAvailabilityGroups(response?.data?.data || []);
      } catch {
        setAvailabilityGroups([]);
      }
    };

    loadAvailabilities();
  }, []);

  const doctors = useMemo(() => {
    return availabilityGroups.flatMap((group) =>
      (group.doctors || []).map((doctor) => ({
        ...doctor,
        service: group.service,
      })),
    );
  }, [availabilityGroups]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');

    try {
      await receptionistApi.createPatient({
        ...form,
        doctor_id: form.doctor_id ? Number(form.doctor_id) : null,
      });

      setToast('Patient enregistre avec succes.');
      setForm(initialForm);
      setTimeout(() => setToast(''), 1700);
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Impossible de creer le patient.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <RoleLayout role="reception" title="Enregistrer un patient" subtitle="Creation rapide d un dossier patient depuis la reception.">
      <section className="app-hero rounded-[1.75rem] p-6 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-cyan-100/90">Reception / patients</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">Enregistrer un patient</h2>
          <p className="mt-2 max-w-2xl text-cyan-50/85">Creation rapide d un dossier patient par la reception.</p>
          <p className="mt-3 text-sm text-cyan-50/85">
            Connecte: <span className="font-semibold text-white">{user?.name || 'Receptionniste'}</span>
          </p>
          {toast ? <p className="mt-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-700">{toast}</p> : null}
          {error ? <p className="mt-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-700">{error}</p> : null}
        </section>

        <section className="app-panel-strong p-6">
          <form onSubmit={handleSubmit} className="grid gap-4 md:grid-cols-2">
            <input name="first_name" value={form.first_name} onChange={handleChange} required placeholder="Prenom" className="app-input" />
            <input name="last_name" value={form.last_name} onChange={handleChange} required placeholder="Nom" className="app-input" />
            <input name="email" type="email" value={form.email} onChange={handleChange} required placeholder="Email" className="app-input" />
            <input name="password" value={form.password} onChange={handleChange} required placeholder="Mot de passe temporaire" className="app-input" />
            <input name="date_of_birth" type="date" value={form.date_of_birth} onChange={handleChange} className="app-input" />
            <select name="gender" value={form.gender} onChange={handleChange} className="app-select">
              <option value="">Genre</option>
              <option value="male">Homme</option>
              <option value="female">Femme</option>
              <option value="other">Autre</option>
            </select>
            <input name="phone" value={form.phone} onChange={handleChange} placeholder="Telephone" className="app-input" />
            <input name="emergency_contact" value={form.emergency_contact} onChange={handleChange} placeholder="Contact urgence" className="app-input" />
            <input name="address" value={form.address} onChange={handleChange} placeholder="Adresse" className="app-input md:col-span-2" />

            <select name="doctor_id" value={form.doctor_id} onChange={handleChange} className="app-select md:col-span-2">
              <option value="">Medecin referent (optionnel)</option>
              {doctors.map((doctor, index) => (
                <option key={`${doctor.name}-${index}`} value={doctor.id || ''}>
                  {doctor.name} ({doctor.service})
                </option>
              ))}
            </select>

            <button type="submit" disabled={saving} className="app-button-primary md:col-span-2 disabled:opacity-60">
              {saving ? 'Creation...' : 'Creer le patient'}
            </button>
          </form>
        </section>
    </RoleLayout>
  );
};

export default ReceptionPatientsNew;
