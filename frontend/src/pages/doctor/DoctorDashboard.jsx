import { Link } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import DoctorShell from '../../components/DoctorShell';
import doctorApi from '../../utils/doctorApi';

const DoctorDashboard = () => {
  const [patients, setPatients] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const upcomingAppointments = useMemo(() => {
    return appointments
      .filter((item) => item.status !== 'cancelled')
      .slice(0, 5);
  }, [appointments]);

  useEffect(() => {
    const loadDashboard = async () => {
      setLoading(true);
      setError('');

      try {
        const [patientsRes, appointmentsRes, notificationsRes] = await Promise.all([
          doctorApi.getPatients(),
          doctorApi.getAppointments(),
          doctorApi.getDoctorNotifications(),
        ]);

        setPatients(patientsRes.data.data || []);
        setAppointments(appointmentsRes.data.data || []);
        setNotifications(notificationsRes.data.data || []);
      } catch (err) {
        setError(err?.response?.data?.message || 'Impossible de charger le dashboard medecin.');
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  return (
    <DoctorShell
      title="Dashboard Medecin"
      subtitle="Suivez vos patients, consultations et rendez-vous au meme endroit."
      activeKey="dashboard"
    >
      <section className="grid gap-4 md:grid-cols-3">
        <article className="app-stat p-5">
          <p className="text-sm font-semibold uppercase tracking-[0.22em] text-slate-500">Patients suivis</p>
          <p className="mt-2 text-5xl font-bold text-slate-950">{patients.length}</p>
        </article>
        <article className="app-stat p-5">
          <p className="text-sm font-semibold uppercase tracking-[0.22em] text-slate-500">Rendez-vous</p>
          <p className="mt-2 text-5xl font-bold text-slate-950">{appointments.length}</p>
        </article>
        <article className="app-stat p-5">
          <p className="text-sm font-semibold uppercase tracking-[0.22em] text-slate-500">Notifications</p>
          <p className="mt-2 text-5xl font-bold text-slate-950">{notifications.length}</p>
        </article>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.8fr,1fr]">
        <article className="app-panel-strong p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-2xl font-bold text-slate-950">Rendez-vous a venir</h2>
            <Link to="/medecin/appointments" className="app-button-secondary px-4 py-2 text-sm">
              Gerer
            </Link>
          </div>

          {loading ? <p className="text-slate-500">Chargement...</p> : null}
          {error ? <p className="text-rose-600">{error}</p> : null}

          {!loading && !error && upcomingAppointments.length === 0 ? (
            <p className="text-slate-500">Aucun rendez-vous planifie.</p>
          ) : null}

          <ul className="space-y-3">
            {upcomingAppointments.map((item) => (
              <li key={item.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="font-semibold text-slate-900">{item.patient?.name || 'Patient'}</p>
                <p className="text-sm text-slate-600">{new Date(item.appointment_at).toLocaleString()}</p>
              </li>
            ))}
          </ul>
        </article>

        <article className="app-panel-strong p-6">
          <h2 className="text-2xl font-bold text-slate-950">Actions rapides</h2>
          <div className="mt-4 grid gap-3">
            <Link to="/medecin/patients" className="app-panel-soft px-4 py-3 font-semibold text-cyan-800">
              Voir mes patients
            </Link>
            <Link to="/medecin/consultations/new" className="app-panel-soft px-4 py-3 font-semibold text-emerald-700">
              Ajouter consultation
            </Link>
            <Link to="/medecin/appointments" className="app-panel-soft px-4 py-3 font-semibold text-amber-700">
              Gerer les RDV
            </Link>
          </div>
        </article>
      </section>
    </DoctorShell>
  );
};

export default DoctorDashboard;
