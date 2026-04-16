/* eslint-disable react/prop-types */
import { useState } from 'react';
import { doctorApi, userNotificationApi } from '../../api';
import DoctorShell from '../../components/DoctorShell';
import RoleLayout from '../../components/RoleLayout';
import useDataSync from '../../hooks/useDataSync';

const ModuleNotificationsPage = ({ role, title, subtitle }) => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);

  const loadNotifications = async () => {
    setLoading(true);
    setError('');

    try {
      if (role === 'medecin') {
        const response = await doctorApi.getDoctorNotifications();
        setNotifications(response?.data?.data || []);
        return;
      }

      const response = await userNotificationApi.listMine({ page, per_page: 20 });
      setNotifications(response?.data?.data || []);
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Impossible de charger les notifications.');
    } finally {
      setLoading(false);
    }
  };

  useDataSync(loadNotifications, { deps: [role, page], intervalMs: 15000 });

  const markOneAsRead = async (id) => {
    if (role === 'medecin') {
      await doctorApi.markDoctorNotificationRead(id);
    } else {
      await userNotificationApi.markMineRead(id);
    }

    await loadNotifications();
  };

  const markAllAsRead = async () => {
    if (role === 'medecin') {
      await doctorApi.markAllDoctorNotificationsRead();
    } else {
      await userNotificationApi.markAllMineRead();
    }

    await loadNotifications();
  };

  const shellProps = {
    title,
    subtitle,
  };

  const content = (
    <section className="app-panel-strong p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-950">Centre de notifications</h2>
          <p className="mt-1 text-sm text-slate-500">Consultez vos alertes et marquez-les comme lues.</p>
        </div>
        <button onClick={markAllAsRead} className="app-button-primary px-4 py-2 text-sm">
          Tout marquer lu
        </button>
      </div>

      {loading ? <p className="mt-4 text-slate-500">Chargement...</p> : null}
      {error ? <p className="mt-4 text-rose-600">{error}</p> : null}

      <div className="mt-4 space-y-3">
        {notifications.length === 0 && !loading ? (
          <p className="rounded-2xl border border-dashed border-slate-200 px-4 py-6 text-center text-sm text-slate-500">
            Aucune notification.
          </p>
        ) : null}

        {notifications.map((notification) => {
          const isRead = notification.read_at || notification.is_read;
          const createdAt = notification.created_at || notification.createdAt;
          const titleValue = notification.title || notification.data?.title || 'Notification';
          const messageValue = notification.message || notification.data?.message || notification.data?.payload?.message || '-';

          return (
            <article
              key={notification.id}
              className={`rounded-2xl border p-4 ${isRead ? 'border-slate-200 bg-slate-50' : 'border-cyan-200 bg-cyan-50'}`}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-lg font-semibold text-slate-950">{titleValue}</p>
                  <p className="mt-1 text-slate-700">{messageValue}</p>
                  {createdAt ? <p className="mt-2 text-xs uppercase tracking-[0.18em] text-slate-400">{new Date(createdAt).toLocaleString()}</p> : null}
                </div>
                <button onClick={() => markOneAsRead(notification.id)} className="text-sm font-semibold text-cyan-700 hover:text-cyan-900">
                  {isRead ? 'Lue' : 'Marquer lu'}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {!loading && role !== 'medecin' ? (
        <div className="mt-4 flex items-center justify-between">
          <p className="text-sm text-slate-500">Page {page}</p>
          <div className="flex gap-2">
            <button onClick={() => setPage((previous) => Math.max(1, previous - 1))} className="app-button-secondary px-3 py-1 text-sm">
              Precedent
            </button>
            <button onClick={() => setPage((previous) => previous + 1)} className="app-button-secondary px-3 py-1 text-sm">
              Suivant
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );

  if (role === 'medecin') {
    return (
      <DoctorShell {...shellProps} activeKey="notifications">
        {content}
      </DoctorShell>
    );
  }

  let layoutRole = 'reception';
  if (role === 'directeur') {
    layoutRole = 'directeur';
  } else if (role === 'infirmiere') {
    layoutRole = 'infirmiere';
  }

  return (
    <RoleLayout role={layoutRole} {...shellProps}>
      {content}
    </RoleLayout>
  );
};

export default ModuleNotificationsPage;