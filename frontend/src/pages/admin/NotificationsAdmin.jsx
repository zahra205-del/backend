import { useState } from 'react';
import RoleLayout from '../../components/RoleLayout';
import { adminApi } from '../../api';
import useDataSync from '../../hooks/useDataSync';

const NotificationsAdmin = () => {
  const [notifications, setNotifications] = useState([]);
  const [form, setForm] = useState({
    type: 'system',
    title: '',
    message: '',
    target: 'all',
    role: 'patient',
  });
  const [type, setType] = useState('');
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await adminApi.listNotifications({ page, per_page: 20, type });
      setNotifications(response.data.data || []);
      setLastPage(response.data.last_page || 1);
    } catch (err) {
      setError(err?.response?.data?.message || 'Erreur chargement notifications.');
    } finally {
      setLoading(false);
    }
  };

  useDataSync(loadData, { deps: [page], intervalMs: 15000 });

  const markRead = async (id) => {
    try {
      await adminApi.markNotificationRead(id);
      setToast('Notification marquee comme lue.');
      setTimeout(() => setToast(''), 1200);
      await loadData();
    } catch (err) {
      setError(err?.response?.data?.message || 'Marquage impossible.');
    }
  };

  const sendNotification = async (event) => {
    event.preventDefault();
    setError('');

    try {
      await adminApi.createNotification(form);
      setToast('Notification envoyee avec succes.');
      setTimeout(() => setToast(''), 1200);
      setForm({
        type: 'system',
        title: '',
        message: '',
        target: 'all',
        role: 'patient',
      });
      await loadData();
    } catch (err) {
      setError(err?.response?.data?.message || 'Envoi notification impossible.');
    }
  };

  return (
    <RoleLayout role="admin" title="Notifications systeme" subtitle="Suivi des alertes et traitement centralise des notifications.">
      <section className="app-panel-strong p-5">
          <h2 className="text-xl font-bold text-slate-950">Diffuser une notification</h2>
          <form onSubmit={sendNotification} className="mt-4 grid gap-3 lg:grid-cols-2">
            <select
              className="app-select"
              value={form.type}
              onChange={(event) => setForm((previous) => ({ ...previous, type: event.target.value }))}
              required
            >
              <option value="system">Systeme</option>
              <option value="appointment">Rendez-vous</option>
              <option value="alert">Alerte</option>
              <option value="medical">Medical</option>
            </select>

            <select
              className="app-select"
              value={form.target}
              onChange={(event) => setForm((previous) => ({ ...previous, target: event.target.value }))}
              required
            >
              <option value="all">Tous les utilisateurs</option>
              <option value="role">Par role</option>
            </select>

            {form.target === 'role' ? (
              <select
                className="app-select lg:col-span-2"
                value={form.role}
                onChange={(event) => setForm((previous) => ({ ...previous, role: event.target.value }))}
              >
                <option value="patient">Patients</option>
                <option value="medecin">Medecins</option>
                <option value="receptionniste">Receptionnistes</option>
                <option value="infirmiere">Infirmieres</option>
                <option value="directeur">Directeur</option>
                <option value="admin">Admins</option>
              </select>
            ) : null}

            <input
              className="app-input lg:col-span-2"
              placeholder="Titre"
              value={form.title}
              onChange={(event) => setForm((previous) => ({ ...previous, title: event.target.value }))}
              required
            />

            <textarea
              className="app-textarea lg:col-span-2"
              placeholder="Message"
              value={form.message}
              onChange={(event) => setForm((previous) => ({ ...previous, message: event.target.value }))}
              required
            />

            <div className="lg:col-span-2 flex justify-end">
              <button className="app-button-primary px-4 py-2 text-sm">Envoyer notification</button>
            </div>
          </form>

          <hr className="app-divider my-5" />

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h1 className="text-2xl font-bold tracking-tight text-slate-950">Notifications systeme</h1>
            <form onSubmit={(event) => { event.preventDefault(); setPage(1); loadData(); }} className="flex gap-2">
              <input value={type} onChange={(event) => setType(event.target.value)} placeholder="Filtrer par type" className="app-input py-2 text-sm" />
              <button className="app-button-primary px-4 py-2 text-sm">Filtrer</button>
            </form>
          </div>

          {toast ? <p className="mt-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-700">{toast}</p> : null}
          {loading ? <p className="mt-3 text-slate-500">Chargement...</p> : null}
          {error ? <p className="mt-3 text-rose-600">{error}</p> : null}

          <div className="app-table-wrap mt-4">
            <table className="app-table text-sm">
              <thead>
                <tr>
                  <th className="px-3 py-2 font-semibold">Date</th>
                  <th className="px-3 py-2 font-semibold">Type</th>
                  <th className="px-3 py-2 font-semibold">Message</th>
                  <th className="px-3 py-2 font-semibold">Lu</th>
                  <th className="px-3 py-2 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {notifications.map((notification) => (
                  <tr key={notification.id}>
                    <td className="px-3 py-2">{new Date(notification.created_at).toLocaleString()}</td>
                    <td className="px-3 py-2">{notification.type}</td>
                    <td className="px-3 py-2">{notification.data?.message || '-'}</td>
                    <td className="px-3 py-2">
                      <span className={`app-badge ${notification.read_at ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                        {notification.read_at ? 'Oui' : 'Non'}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <button onClick={() => markRead(notification.id)} className="app-button-primary px-3 py-1 text-xs">Marquer lue</button>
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
      </section>
    </RoleLayout>
  );
};

export default NotificationsAdmin;
