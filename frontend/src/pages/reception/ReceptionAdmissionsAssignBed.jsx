import { useEffect, useState } from 'react';
import RoleLayout from '../../components/RoleLayout';
import ServiceSelector from '../../components/hospitalization/ServiceSelector';
import RoomSelector from '../../components/hospitalization/RoomSelector';
import BedSelector from '../../components/hospitalization/BedSelector';
import { receptionistApi } from '../../api';

const initialForm = {
  patient_id: '',
  service_id: '',
  room_id: '',
  bed_id: '',
  admitted_at: '',
};

const ReceptionAdmissionsAssignBed = () => {
  const [form, setForm] = useState(initialForm);
  const [patients, setPatients] = useState([]);
  const [loadingPatients, setLoadingPatients] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadPatients = async () => {
    setLoadingPatients(true);
    try {
      const response = await receptionistApi.listPatients({ page: 1, per_page: 100 });
      setPatients(response?.data?.data || []);
    } catch {
      setPatients([]);
    } finally {
      setLoadingPatients(false);
    }
  };

  useEffect(() => {
    loadPatients();
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');

    try {
      await receptionistApi.createAdmission({
        patient_id: Number(form.patient_id),
        service_id: Number(form.service_id),
        room_id: Number(form.room_id),
        bed_id: Number(form.bed_id),
        admitted_at: form.admitted_at || undefined,
        status: 'admitted',
      });

      setSuccess('Admission avec affectation de lit enregistree.');
      setForm(initialForm);
      setTimeout(() => setSuccess(''), 1400);
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Creation admission impossible.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <RoleLayout
      role="reception"
      title="Affectation de lit"
      subtitle="Creer une admission en assignant service, chambre et lit."
    >
      <section className="app-hero rounded-[1.75rem] p-6 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.3em] text-cyan-100/90">Reception / hospitalisation</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">Admission avec lit</h2>
        <p className="mt-2 max-w-2xl text-cyan-50/85">Affectation guidee pour eviter les conflits de disponibilite.</p>
      </section>

      <section className="app-panel-strong p-6">
        {error ? <p className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}
        {success ? <p className="mb-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{success}</p> : null}

        <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
          <div className="grid gap-2 md:col-span-2">
            <label htmlFor="assign-patient" className="text-sm font-semibold text-slate-800">Patient</label>
            <select
              id="assign-patient"
              className="app-select"
              required
              value={form.patient_id}
              onChange={(event) => setForm((prev) => ({ ...prev, patient_id: event.target.value }))}
              disabled={loadingPatients}
            >
              <option value="">Selectionner un patient</option>
              {patients.map((patient) => (
                <option key={patient.id} value={patient.id}>
                  {patient.name} - {patient.email}
                </option>
              ))}
            </select>
          </div>

          <ServiceSelector
            value={form.service_id}
            onChange={(serviceId) => setForm((prev) => ({ ...prev, service_id: serviceId, room_id: '', bed_id: '' }))}
          />

          <RoomSelector
            serviceId={form.service_id}
            value={form.room_id}
            onChange={(roomId) => setForm((prev) => ({ ...prev, room_id: roomId, bed_id: '' }))}
          />

          <div className="md:col-span-2">
            <BedSelector
              roomId={form.room_id}
              value={form.bed_id}
              onChange={(bedId) => setForm((prev) => ({ ...prev, bed_id: bedId }))}
            />
          </div>

          <div className="grid gap-2 md:col-span-2">
            <label htmlFor="assign-admitted-at" className="text-sm font-semibold text-slate-800">Date admission (optionnel)</label>
            <input
              id="assign-admitted-at"
              className="app-input"
              type="datetime-local"
              value={form.admitted_at}
              onChange={(event) => setForm((prev) => ({ ...prev, admitted_at: event.target.value }))}
            />
          </div>

          <div className="md:col-span-2 flex justify-end">
            <button className="app-button-primary px-5" type="submit" disabled={saving || !form.bed_id || !form.patient_id}>
              {saving ? 'Enregistrement...' : 'Creer admission'}
            </button>
          </div>
        </form>
      </section>
    </RoleLayout>
  );
};

export default ReceptionAdmissionsAssignBed;
