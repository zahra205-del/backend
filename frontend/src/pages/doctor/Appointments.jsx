import { useEffect, useMemo, useState } from 'react';
import DoctorShell from '../../components/DoctorShell';
import doctorApi from '../../utils/doctorApi';

const statusStyle = {
  scheduled: 'bg-cyan-100 text-cyan-700',
  confirmed: 'bg-emerald-100 text-emerald-700',
  completed: 'bg-slate-200 text-slate-700',
  cancelled: 'bg-rose-100 text-rose-700',
};

const Appointments = () => {
  const [patients, setPatients] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState({
    patient_id: '',
    appointment_at: '',
    reason: '',
    status: 'scheduled',
  });

  const loadData = async () => {
    setLoading(true);
    setError('');

    try {
      const [patientsRes, appointmentsRes] = await Promise.all([
        doctorApi.getPatients(),
        doctorApi.getAppointments(),
      ]);

      setPatients(patientsRes.data.data || []);
      setAppointments(appointmentsRes.data.data || []);
    } catch (err) {
      setError(err?.response?.data?.message || 'Impossible de charger les rendez-vous.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const resetForm = () => {
    setForm({
      patient_id: '',
      appointment_at: '',
      reason: '',
      status: 'scheduled',
    });
    setEditingId(null);
  };

  const sortedAppointments = useMemo(() => {
    return [...appointments].sort((a, b) => new Date(b.appointment_at) - new Date(a.appointment_at));
  }, [appointments]);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      if (editingId) {
        await doctorApi.updateAppointment(editingId, {
          appointment_at: form.appointment_at,
          reason: form.reason,
          status: form.status,
        });
      } else {
        await doctorApi.createAppointment({
          patient_id: Number(form.patient_id),
          appointment_at: form.appointment_at,
          reason: form.reason,
          status: form.status,
        });
      }

      resetForm();
      await loadData();
    } catch (err) {
      setError(err?.response?.data?.message || 'Erreur pendant l enregistrement du rendez-vous.');
    }
  };

  const startEdit = (appointment) => {
    setEditingId(appointment.id);
    setForm({
      patient_id: String(appointment.patient_id),
      appointment_at: appointment.appointment_at?.slice(0, 16) || '',
      reason: appointment.reason || '',
      status: appointment.status || 'scheduled',
    });
  };

  const handleCancel = async (id) => {
    setError('');

    try {
      await doctorApi.cancelAppointment(id);
      await loadData();
    } catch (err) {
      setError(err?.response?.data?.message || 'Erreur lors de l annulation.');
    }
  };

  return (
    <DoctorShell
      title="Gestion des rendez-vous"
      subtitle="Planification, suivi et mise a jour des rendez-vous patients."
      activeKey="appointments"
    >
      <section className="grid gap-6 lg:grid-cols-[1fr,1.4fr]">
        <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-2xl font-bold text-slate-900">{editingId ? 'Modifier RDV' : 'Nouveau RDV'}</h2>
          {error ? <p className="mt-2 rounded-xl bg-rose-100 px-3 py-2 text-sm text-rose-700">{error}</p> : null}

          <form onSubmit={handleSubmit} className="mt-4 grid gap-3">
            <label className="grid gap-1 text-sm font-semibold text-slate-700">
              Patient
              <select
                name="patient_id"
                value={form.patient_id}
                onChange={handleChange}
                disabled={Boolean(editingId)}
                required
                className="rounded-xl border border-slate-300 px-3 py-2 disabled:bg-slate-100"
              >
                <option value="">Selectionnez</option>
                {patients.map((patient) => (
                  <option key={patient.id} value={patient.id}>
                    {patient.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="grid gap-1 text-sm font-semibold text-slate-700">
              Date et heure
              <input
                type="datetime-local"
                name="appointment_at"
                value={form.appointment_at}
                onChange={handleChange}
                required
                className="rounded-xl border border-slate-300 px-3 py-2"
              />
            </label>

            <label className="grid gap-1 text-sm font-semibold text-slate-700">
              Statut
              <select
                name="status"
                value={form.status}
                onChange={handleChange}
                className="rounded-xl border border-slate-300 px-3 py-2"
              >
                <option value="scheduled">scheduled</option>
                <option value="confirmed">confirmed</option>
                <option value="completed">completed</option>
                <option value="cancelled">cancelled</option>
              </select>
            </label>

            <label className="grid gap-1 text-sm font-semibold text-slate-700">
              Motif
              <textarea
                name="reason"
                value={form.reason}
                onChange={handleChange}
                rows={3}
                className="rounded-xl border border-slate-300 px-3 py-2"
              />
            </label>

            <div className="mt-1 flex gap-2">
              <button type="submit" className="rounded-xl bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700">
                {editingId ? 'Mettre a jour' : 'Creer RDV'}
              </button>
              {editingId ? (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-700"
                >
                  Annuler edition
                </button>
              ) : null}
            </div>
          </form>
        </article>

        <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-2xl font-bold text-slate-900">Liste des rendez-vous</h2>
          {loading ? <p className="mt-3 text-slate-600">Chargement...</p> : null}

          <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-100 text-left text-slate-700">
                <tr>
                  <th className="px-3 py-2 font-semibold">Patient</th>
                  <th className="px-3 py-2 font-semibold">Date</th>
                  <th className="px-3 py-2 font-semibold">Statut</th>
                  <th className="px-3 py-2 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {sortedAppointments.map((appointment) => (
                  <tr key={appointment.id} className="border-t border-slate-200">
                    <td className="px-3 py-2 text-slate-800">{appointment.patient?.name || '-'}</td>
                    <td className="px-3 py-2 text-slate-600">{new Date(appointment.appointment_at).toLocaleString()}</td>
                    <td className="px-3 py-2">
                      <span className={`rounded-full px-2 py-1 text-xs font-semibold ${statusStyle[appointment.status] || 'bg-slate-100 text-slate-700'}`}>
                        {appointment.status}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex gap-2">
                        <button
                          onClick={() => startEdit(appointment)}
                          className="rounded-lg bg-blue-600 px-2 py-1 font-semibold text-white hover:bg-blue-700"
                        >
                          Modifier
                        </button>
                        <button
                          onClick={() => handleCancel(appointment.id)}
                          className="rounded-lg bg-rose-600 px-2 py-1 font-semibold text-white hover:bg-rose-700"
                        >
                          Annuler
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      </section>
    </DoctorShell>
  );
};

export default Appointments;
