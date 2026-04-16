/* eslint-disable react/prop-types */
import { useEffect, useMemo, useState } from 'react';
import { doctorApi, userNotificationApi } from '../api';
import useDataSync from '../hooks/useDataSync';

const normalizeRole = (role) => String(role || '').toLowerCase();

const getNotificationContent = (notification) => {
  const data = notification?.data && typeof notification.data === 'object' ? notification.data : {};

  return {
    id: notification?.id,
    title: notification?.title || data.title || data.event || 'Notification',
    message: notification?.message || data.message || data.payload?.message || 'Nouvelle notification disponible.',
    createdAt: notification?.created_at || notification?.createdAt || null,
    unread:
      typeof notification?.is_read === 'boolean'
        ? !notification.is_read
        : notification?.read_at == null,
  };
};

const NotificationBell = ({ role, onOpenNotifications }) => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  const resolvedRole = normalizeRole(role);

  const loadNotifications = async () => {
    setLoading(true);

    try {
      if (resolvedRole === 'medecin' || resolvedRole === 'doctor') {
        const response = await doctorApi.getDoctorNotifications();
        const items = response?.data?.data || [];
        setNotifications(items.map(getNotificationContent));
        return;
      }

      const response = await userNotificationApi.listMine({ page: 1, per_page: 10 });
      const items = response?.data?.data || [];
      setNotifications(items.map(getNotificationContent));
    } catch {
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  };

  useDataSync(loadNotifications, {
    intervalMs: 15000,
    deps: [resolvedRole],
  });

  useEffect(() => {
    const onPointerDown = (event) => {
      if (!event.target.closest?.('[data-notification-bell]')) {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  const unreadCount = useMemo(() => {
    return notifications.filter((item) => item.unread).length;
  }, [notifications]);

  const latestNotifications = notifications.slice(0, 5);

  return (
    <div className="relative z-50" data-notification-bell>
      <button
        type="button"
        onClick={() => setOpen((previous) => !previous)}
        className="relative flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:border-cyan-300 hover:text-cyan-700"
        aria-label="Notifications"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M15 17h5l-1.4-1.4A2 2 0 0 1 18 14.2V11a6 6 0 0 0-5-5.9V4a1 1 0 1 0-2 0v1.1A6 6 0 0 0 6 11v3.2c0 .5-.2 1-.6 1.4L4 17h5" />
          <path d="M9 17a3 3 0 0 0 6 0" />
        </svg>

        {unreadCount > 0 ? (
          <span className="absolute -right-1 -top-1 inline-flex min-w-5 items-center justify-center rounded-full bg-rose-600 px-1.5 py-0.5 text-[11px] font-bold leading-none text-white shadow">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute right-0 top-14 z-[999] w-80 rounded-3xl border border-slate-200 bg-white p-4 shadow-[0_18px_60px_rgba(15,23,42,0.16)]">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.24em] text-cyan-700">Notifications</p>
              <p className="text-xs text-slate-500">{unreadCount} non lue{unreadCount > 1 ? 's' : ''}</p>
            </div>
            {loading ? <span className="text-xs text-slate-400">Chargement...</span> : null}
          </div>

          <div className="mt-4 max-h-80 space-y-3 overflow-auto pr-1">
            {latestNotifications.length > 0 ? (
              latestNotifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`rounded-2xl border px-3 py-3 text-sm ${notification.unread ? 'border-cyan-200 bg-cyan-50' : 'border-slate-200 bg-slate-50'}`}
                >
                  <p className="font-semibold text-slate-950">{notification.title}</p>
                  <p className="mt-1 text-slate-600">{notification.message}</p>
                  {notification.createdAt ? (
                    <p className="mt-2 text-[11px] uppercase tracking-[0.18em] text-slate-400">
                      {new Date(notification.createdAt).toLocaleString()}
                    </p>
                  ) : null}
                </div>
              ))
            ) : (
              <p className="rounded-2xl border border-dashed border-slate-200 px-3 py-6 text-center text-sm text-slate-500">
                Aucune notification pour le moment.
              </p>
            )}
          </div>

          {typeof onOpenNotifications === 'function' ? (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onOpenNotifications();
              }}
              className="mt-4 w-full rounded-2xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Ouvrir le centre de notifications
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};

export default NotificationBell;