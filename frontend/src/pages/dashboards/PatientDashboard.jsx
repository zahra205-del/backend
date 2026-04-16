import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { messagingApi, userNotificationApi } from '../../api';
import NotificationBell from '../../components/NotificationBell';
import UserFaceBadge from '../../components/UserFaceBadge';
import AuthFaceCapture from '../../components/auth/AuthFaceCapture';
import { useAuth } from '../../context/AuthContext';
import useDataSync from '../../hooks/useDataSync';
import { getPatientMedicalData, verifyPatientMedicalAccess } from '../../services/biometricApi';

const initialPortalData = {
  specialites: [],
  medecins: [],
  dossierMedical: {
    patientId: '',
    age: null,
    groupeSanguin: '-',
    allergies: [],
    maladiesChroniques: [],
    antecedents: [],
    vaccins: [],
  },
  ordonnances: [],
  analyses: [],
  rendezVous: [],
};

const menuItems = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'notifications', label: 'Notifications' },
  { key: 'messages', label: 'Messages' },
  { key: 'map', label: 'Plan hopital' },
  { key: 'profile', label: 'Mon profil' },
  { key: 'appointments', label: 'Mes rendez-vous' },
  { key: 'medical', label: 'Infos medicales' },
];

const statusClass = {
  confirmed: 'bg-emerald-100 text-emerald-700',
  scheduled: 'bg-cyan-100 text-cyan-700',
  completed: 'bg-slate-200 text-slate-700',
  cancelled: 'bg-rose-100 text-rose-700',
};

const PatientDashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [activeView, setActiveView] = useState('dashboard');
  const [loading, setLoading] = useState(true);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const [specialites, setSpecialites] = useState(initialPortalData.specialites);
  const [medecins, setMedecins] = useState(initialPortalData.medecins);
  const [dossierMedical, setDossierMedical] = useState(initialPortalData.dossierMedical);
  const [ordonnances, setOrdonnances] = useState(initialPortalData.ordonnances);
  const [analyses, setAnalyses] = useState(initialPortalData.analyses);
  const [rendezVous, setRendezVous] = useState(initialPortalData.rendezVous);

  const [showBookingForm, setShowBookingForm] = useState(false);
  const [query, setQuery] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [messagesUnread, setMessagesUnread] = useState(0);
  const [medicalAccessToken, setMedicalAccessToken] = useState('');
  const [medicalProbe, setMedicalProbe] = useState(null);
  const [medicalUnlocked, setMedicalUnlocked] = useState(false);
  const [medicalLoading, setMedicalLoading] = useState(false);
  const [medicalUnlockBusy, setMedicalUnlockBusy] = useState(false);
  const [medicalUnlockError, setMedicalUnlockError] = useState('');
  const [medicalUnlockMessage, setMedicalUnlockMessage] = useState('');

  const [form, setForm] = useState({
    specialite: '',
    medecin: '',
    date: '',
    heure: '',
    motif: '',
  });

  const loadPortalData = async () => {
    const isFirstLoad = !hasLoadedOnce;

    try {
      if (isFirstLoad) {
        setLoading(true);
      }

      setError('');
      const { data } = await api.get('/patient/portal-data');

      setSpecialites(data.specialites ?? []);
      setMedecins(data.medecins ?? []);
      setDossierMedical(data.dossierMedical ?? initialPortalData.dossierMedical);
      setOrdonnances(data.ordonnances ?? []);
      setAnalyses(data.analyses ?? []);
      setRendezVous(data.rendezVous ?? []);
    } catch (requestError) {
      const timeoutError = requestError?.code === 'ECONNABORTED';
      setError(
        requestError?.response?.data?.message ||
          (timeoutError ? 'Le serveur ne repond pas a temps. Verifiez que le backend est actif.' : 'Impossible de charger les donnees patient.')
      );
    } finally {
      if (isFirstLoad) {
        setLoading(false);
        setHasLoadedOnce(true);
      }
    }
  };

  const loadNotifications = async () => {
    try {
      const response = await userNotificationApi.listMine({ page: 1, per_page: 50 });
      setNotifications(response?.data?.data || []);
    } catch {
      setNotifications([]);
    }
  };

  const loadMessagingSummary = async () => {
    try {
      const response = await messagingApi.listConversations();
      setMessagesUnread(Number(response?.data?.meta?.unread_total || 0));
    } catch {
      setMessagesUnread(0);
    }
  };

  useDataSync(loadPortalData, { intervalMs: 25000 });
  useDataSync(loadNotifications, { intervalMs: 15000 });
  useDataSync(loadMessagingSummary, { intervalMs: 12000 });

  const loadSensitiveMedicalData = async (unlockToken) => {
    if (!unlockToken) {
      return;
    }

    setMedicalLoading(true);
    setMedicalUnlockError('');

    try {
      const data = await getPatientMedicalData(unlockToken);
      setDossierMedical(data?.dossierMedical ?? initialPortalData.dossierMedical);
      setOrdonnances(data?.ordonnances ?? []);
      setAnalyses(data?.analyses ?? []);
    } catch (requestError) {
      setMedicalUnlocked(false);
      setMedicalAccessToken('');
      setMedicalUnlockError(requestError?.response?.data?.message || 'Acces medical sensible indisponible.');
    } finally {
      setMedicalLoading(false);
    }
  };

  useEffect(() => {
    if (activeView === 'medical' && medicalUnlocked && medicalAccessToken) {
      loadSensitiveMedicalData(medicalAccessToken);
    }
  }, [activeView, medicalUnlocked, medicalAccessToken]);

  const medecinsFiltres = useMemo(() => {
    if (!form.specialite) {
      return [];
    }

    return medecins.filter((item) => item.specialite === form.specialite);
  }, [form.specialite, medecins]);

  const filteredAppointments = useMemo(() => {
    const lower = query.trim().toLowerCase();

    if (!lower) {
      return rendezVous;
    }

    return rendezVous.filter((item) => {
      return (
        String(item.medecin || '').toLowerCase().includes(lower) ||
        String(item.specialite || '').toLowerCase().includes(lower) ||
        String(item.statut || '').toLowerCase().includes(lower)
      );
    });
  }, [query, rendezVous]);

  const unreadCount = notifications.filter((item) => !item.is_read).length;

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => {
      const next = { ...previous, [name]: value };

      if (name === 'specialite') {
        next.medecin = '';
      }

      return next;
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.specialite || !form.medecin || !form.date || !form.heure || !form.motif) {
      return;
    }

    try {
      setError('');
      const { data } = await api.post('/patient/appointments', {
        specialite: form.specialite,
        medecin_id: Number(form.medecin),
        date: form.date,
        heure: form.heure,
        motif: form.motif,
      });

      setRendezVous((previous) => [data.rendezVous, ...previous]);
      setForm({ specialite: '', medecin: '', date: '', heure: '', motif: '' });
      setShowBookingForm(false);
      setToast('Rendez-vous cree avec succes.');
      setTimeout(() => setToast(''), 1400);
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Erreur lors de la creation du rendez-vous.');
    }
  };

  const markAllAsRead = async () => {
    await userNotificationApi.markAllMineRead();
    await loadNotifications();
  };

  const markOneAsRead = async (id) => {
    await userNotificationApi.markMineRead(id);
    setNotifications((previous) => previous.map((item) => {
      if (item.id !== id) {
        return item;
      }

      return {
        ...item,
        is_read: true,
      };
    }));
  };

  const handleUnlockMedical = async () => {
    setMedicalUnlockError('');
    setMedicalUnlockMessage('');

    if (!medicalProbe) {
      setMedicalUnlockError('Capture faciale requise pour ouvrir le dossier medical.');
      return;
    }

    setMedicalUnlockBusy(true);

    try {
      const response = await verifyPatientMedicalAccess(medicalProbe);
      const unlockToken = response?.unlock_token;

      if (!unlockToken) {
        throw new Error('Jeton d acces medical manquant.');
      }

      setMedicalAccessToken(unlockToken);
      setMedicalUnlocked(true);
      setMedicalUnlockMessage('Verification Face ID reussie. Chargement du dossier medical...');
      await loadSensitiveMedicalData(unlockToken);
    } catch (requestError) {
      setMedicalUnlocked(false);
      setMedicalAccessToken('');
      setMedicalUnlockError(requestError?.response?.data?.message || requestError?.message || 'Verification Face ID impossible.');
    } finally {
      setMedicalUnlockBusy(false);
    }
  };

  const logout = async () => {
    await api.post('/logout').catch(() => undefined);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setMedicalAccessToken('');
    setMedicalUnlocked(false);
    navigate('/');
  };

  const kpi = {
    upcoming: rendezVous.filter((item) => ['scheduled', 'confirmed'].includes(String(item.statut || '').toLowerCase())).length,
    records: ordonnances.length + analyses.length,
    healthScore: 85,
    notifications: unreadCount,
    messages: messagesUnread,
  };

  return (
    <div className="app-page">
      <div className="app-dashboard px-3 sm:px-5 lg:px-7">
        <aside className="app-sidebar">
          <div className="app-sidebar-brand">
            <p className="app-sidebar-kicker">Portail Patient</p>
            <p className="app-sidebar-title">Espace Personnel</p>
            <p className="app-sidebar-desc">Acces personnel, suivi et rendez-vous.</p>
          </div>

          <nav className="app-sidebar-nav">
            <ul className="space-y-2">
              {menuItems.map((item) => (
                <li key={item.key}>
                  <button
                    onClick={() => setActiveView(item.key)}
                    className={`app-sidebar-link w-full text-left ${
                      activeView === item.key ? 'is-active' : ''
                    }`}
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          <div className="pt-2">
            <button
              onClick={logout}
              className="app-button-secondary w-full justify-start"
            >
              Deconnexion
            </button>
          </div>
        </aside>

        <main className="app-main-content">
          <header className="app-topbar px-5 py-4 sm:px-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.3em] text-cyan-700">Portail patient</p>
                <h1 className="mt-2 text-4xl font-bold tracking-tight text-slate-950">
                  {activeView === 'dashboard' ? 'Portail Patient' : menuItems.find((item) => item.key === activeView)?.label}
                </h1>
                <p className="mt-2 text-sm text-slate-500">Bienvenue, {user?.name || 'Patient'}</p>
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="text"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Recherche rapide..."
                  className="app-input w-64 py-2"
                />
                <NotificationBell role={user?.role || 'patient'} onOpenNotifications={() => setActiveView('notifications')} />
                <UserFaceBadge user={user} fallbackLetter="P" />
              </div>
            </div>
          </header>

          <section className="app-content-area">
            {toast ? <p className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-700">{toast}</p> : null}
            {loading ? <p className="app-panel-strong px-4 py-3 text-slate-600">Chargement...</p> : null}
            {error ? <p className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-700">{error}</p> : null}

            {!loading && activeView === 'dashboard' ? (
              <>
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                  <article className="app-stat p-5">
                    <p className="text-sm font-semibold uppercase tracking-[0.22em] text-slate-500">Rendez-vous a venir</p>
                    <p className="mt-2 text-5xl font-bold text-slate-950">{kpi.upcoming}</p>
                  </article>
                  <article className="app-stat p-5">
                    <p className="text-sm font-semibold uppercase tracking-[0.22em] text-slate-500">Dossiers medicaux</p>
                    <p className="mt-2 text-5xl font-bold text-slate-950">{kpi.records}</p>
                  </article>
                  <article className="app-stat p-5">
                    <p className="text-sm font-semibold uppercase tracking-[0.22em] text-slate-500">Score sante</p>
                    <p className="mt-2 text-5xl font-bold text-slate-950">{kpi.healthScore}%</p>
                  </article>
                  <article className="app-stat p-5">
                    <p className="text-sm font-semibold uppercase tracking-[0.22em] text-slate-500">Notifications</p>
                    <p className="mt-2 text-5xl font-bold text-slate-950">{kpi.notifications}</p>
                  </article>
                  <article className="app-stat p-5">
                    <p className="text-sm font-semibold uppercase tracking-[0.22em] text-slate-500">Messages non lus</p>
                    <p className="mt-2 text-5xl font-bold text-slate-950">{kpi.messages}</p>
                  </article>
                </div>

                <div className="grid gap-6 xl:grid-cols-[1.8fr,1fr]">
                  <article className="app-panel-strong p-6">
                    <div className="flex items-center justify-between">
                      <h2 className="text-2xl font-bold text-slate-950">Rendez-vous a venir</h2>
                      <button onClick={() => setShowBookingForm((prev) => !prev)} className="app-button-primary px-4 py-2">
                        {showBookingForm ? 'Fermer' : 'Prendre RDV'}
                      </button>
                    </div>

                    {showBookingForm ? (
                      <form onSubmit={handleSubmit} className="mt-4 grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                        <select name="specialite" value={form.specialite} onChange={handleChange} className="app-select" required>
                          <option value="">Selectionnez specialite</option>
                          {specialites.map((item) => (
                            <option key={item} value={item}>{item}</option>
                          ))}
                        </select>
                        <select name="medecin" value={form.medecin} onChange={handleChange} className="app-select" required>
                          <option value="">Selectionnez medecin</option>
                          {medecinsFiltres.map((item) => (
                            <option key={item.id} value={item.id}>{item.nom}</option>
                          ))}
                        </select>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <input type="date" name="date" value={form.date} onChange={handleChange} className="rounded-lg border border-slate-300 px-3 py-2" required />
                          <input type="time" name="heure" value={form.heure} onChange={handleChange} className="rounded-lg border border-slate-300 px-3 py-2" required />
                        </div>
                        <textarea name="motif" value={form.motif} onChange={handleChange} rows={2} className="rounded-lg border border-slate-300 px-3 py-2" placeholder="Motif" required />
                        <button className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700">Confirmer</button>
                      </form>
                    ) : null}

                    <div className="mt-4 space-y-4">
                      {rendezVous.slice(0, 5).map((item) => (
                        <div key={item.id} className="rounded-xl border border-slate-200 p-4">
                          <p className="font-semibold text-slate-900">{item.date} - {String(item.heure || '').slice(0, 5)}</p>
                          <p className="mt-1 text-slate-600">{item.medecin} ({item.specialite})</p>
                          <p className="mt-1 text-sm text-slate-500">{item.motif || '-'}</p>
                        </div>
                      ))}
                    </div>
                  </article>

                  <div className="space-y-6">
                    <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                      <h2 className="text-2xl font-bold text-slate-900">Mon profil</h2>
                      <div className="mt-4 space-y-2 text-sm text-slate-700">
                        <p>ID patient: {dossierMedical.patientId || '-'}</p>
                        <p>Age: {dossierMedical.age ?? '-'}</p>
                        <p>Groupe sanguin: {dossierMedical.groupeSanguin || '-'}</p>
                      </div>
                      <button onClick={() => setActiveView('profile')} className="mt-4 w-full rounded-xl bg-slate-100 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-200">Voir profil</button>
                    </article>

                    <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                      <h2 className="text-2xl font-bold text-slate-900">Notifications recentes</h2>
                      <div className="mt-4 space-y-3">
                        {notifications.slice(0, 3).map((item) => (
                          <div key={item.id} className="rounded-lg border border-slate-200 p-3 text-sm">
                            <p className="font-semibold text-slate-900">{item.title || 'Notification'}</p>
                            <p className="text-slate-600">{item.message || '-'}</p>
                          </div>
                        ))}
                      </div>
                    </article>
                  </div>
                </div>
              </>
            ) : null}

            {!loading && activeView === 'notifications' ? (
              <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                  <p className="text-sm text-slate-500">Vous avez {unreadCount} notifications non lues</p>
                  <button onClick={markAllAsRead} className="font-semibold text-blue-700 hover:text-blue-900">Tout marquer lu</button>
                </div>

                <div className="space-y-4">
                  {notifications.map((item) => {
                    const isRead = item.is_read;
                    let bg = 'bg-blue-50 border-blue-200';
                    if (item.type === 'alert') {
                      bg = 'bg-rose-50 border-rose-200';
                    } else if (item.type === 'system') {
                      bg = 'bg-amber-50 border-amber-200';
                    }

                    return (
                      <div key={item.id} className={`rounded-xl border p-4 ${bg}`}>
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-2xl font-bold text-slate-900">{item.title || 'Notification'}</p>
                            <p className="mt-1 text-slate-700">{item.message || '-'}</p>
                            <p className="mt-1 text-xs text-slate-500">{item.created_at ? new Date(item.created_at).toLocaleString() : ''}</p>
                          </div>
                          <button onClick={() => markOneAsRead(item.id)} className="text-sm font-semibold text-blue-700 hover:text-blue-900">
                            {isRead ? 'Lue' : 'Marquer lu'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </article>
            ) : null}

            {!loading && activeView === 'messages' ? (
              <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900">Messagerie medicale securisee</h2>
                    <p className="mt-2 text-sm text-slate-600">
                      Echanges prives avec reception, infirmier(e) et pharmacie. Messages non lus: {messagesUnread}
                    </p>
                  </div>
                  <span className="rounded-full border border-cyan-200 bg-cyan-50 px-3 py-1 text-xs font-semibold text-cyan-800">
                    {messagesUnread} non lu(s)
                  </span>
                </div>

                <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-sm text-slate-700">Accedez a la vue complete conversation + statut de lecture.</p>
                  <button
                    type="button"
                    onClick={() => navigate('/patient/messages')}
                    className="app-button-primary mt-4"
                  >
                    Ouvrir Messages
                  </button>
                </div>
              </article>
            ) : null}

            {!loading && activeView === 'profile' ? (
              <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-3">
                      <h2 className="text-4xl font-bold text-slate-900">{user?.name || 'Patient'}</h2>
                      <UserFaceBadge user={user} fallbackLetter="P" compact />
                    </div>
                    <p className="text-sm text-slate-500">Patient ID: {dossierMedical.patientId || '-'}</p>
                  </div>
                  <button className="rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-100">Edit profile</button>
                </div>

                <div className="mt-6 grid gap-6 lg:grid-cols-2">
                  <div>
                    <h3 className="text-2xl font-bold text-slate-900">Informations personnelles</h3>
                    <div className="mt-3 space-y-2 text-slate-700">
                      <p>Email: {user?.email || '-'}</p>
                      <p>Age: {dossierMedical.age ?? '-'}</p>
                      <p>Adresse: Non renseignee</p>
                    </div>
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-slate-900">Informations medicales</h3>
                    <div className="mt-3 space-y-2 text-slate-700">
                      <p>Groupe sanguin: {dossierMedical.groupeSanguin || '-'}</p>
                      <p>Allergies: {(dossierMedical.allergies || []).join(', ') || '-'}</p>
                      <p>Contact urgence: Non renseigne</p>
                    </div>
                  </div>
                </div>
              </article>
            ) : null}

            {!loading && activeView === 'appointments' ? (
              <>
                <div className="grid gap-4 md:grid-cols-3">
                  <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <p className="text-sm text-slate-500">RDV du jour</p>
                    <p className="mt-2 text-5xl font-bold text-slate-900">{filteredAppointments.filter((item) => item.date === new Date().toISOString().slice(0, 10)).length}</p>
                  </article>
                  <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <p className="text-sm text-slate-500">En attente</p>
                    <p className="mt-2 text-5xl font-bold text-amber-600">{filteredAppointments.filter((item) => String(item.statut || '').toLowerCase() === 'pending').length}</p>
                  </article>
                  <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <p className="text-sm text-slate-500">Confirmes</p>
                    <p className="mt-2 text-5xl font-bold text-emerald-600">{filteredAppointments.filter((item) => String(item.statut || '').toLowerCase() === 'confirmed').length}</p>
                  </article>
                </div>

                <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-2xl font-bold text-slate-900">Mes rendez-vous</h2>
                    <button onClick={() => setShowBookingForm((prev) => !prev)} className="rounded-xl bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700">New appointment</button>
                  </div>

                  {showBookingForm ? (
                    <form onSubmit={handleSubmit} className="mb-4 grid gap-3 rounded-xl border border-slate-200 p-4">
                      <select name="specialite" value={form.specialite} onChange={handleChange} className="rounded-lg border border-slate-300 px-3 py-2" required>
                        <option value="">Selectionnez specialite</option>
                        {specialites.map((item) => (
                          <option key={item} value={item}>{item}</option>
                        ))}
                      </select>
                      <select name="medecin" value={form.medecin} onChange={handleChange} className="rounded-lg border border-slate-300 px-3 py-2" required>
                        <option value="">Selectionnez medecin</option>
                        {medecinsFiltres.map((item) => (
                          <option key={item.id} value={item.id}>{item.nom}</option>
                        ))}
                      </select>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <input type="date" name="date" value={form.date} onChange={handleChange} className="rounded-lg border border-slate-300 px-3 py-2" required />
                        <input type="time" name="heure" value={form.heure} onChange={handleChange} className="rounded-lg border border-slate-300 px-3 py-2" required />
                      </div>
                      <textarea name="motif" value={form.motif} onChange={handleChange} rows={2} className="rounded-lg border border-slate-300 px-3 py-2" placeholder="Motif" required />
                      <button className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700">Confirmer</button>
                    </form>
                  ) : null}

                  <div className="overflow-x-auto">
                    <table className="min-w-full text-left text-sm">
                      <thead className="border-b border-slate-200 text-slate-500">
                        <tr>
                          <th className="px-3 py-2">Medecin</th>
                          <th className="px-3 py-2">Service</th>
                          <th className="px-3 py-2">Date et heure</th>
                          <th className="px-3 py-2">Statut</th>
                          <th className="px-3 py-2">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredAppointments.map((item) => {
                          const status = String(item.statut || '').toLowerCase();

                          return (
                            <tr key={item.id} className="border-b border-slate-100">
                              <td className="px-3 py-3 font-semibold text-slate-900">{item.medecin || '-'}</td>
                              <td className="px-3 py-3 text-slate-700">{item.specialite || '-'}</td>
                              <td className="px-3 py-3 text-slate-700">{item.date} {String(item.heure || '').slice(0, 5)}</td>
                              <td className="px-3 py-3">
                                <span className={`rounded-full px-2 py-1 text-xs font-semibold ${statusClass[status] || 'bg-slate-100 text-slate-700'}`}>
                                  {item.statut || '-'}
                                </span>
                              </td>
                              <td className="px-3 py-3 text-blue-700">Voir details</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </article>
              </>
            ) : null}

            {!loading && activeView === 'medical' ? (
              !medicalUnlocked ? (
                <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="mb-4">
                    <h2 className="text-2xl font-bold text-slate-900">Acces dossier medical</h2>
                    <p className="mt-2 text-sm text-slate-600">
                      Verification Face ID obligatoire avant affichage de vos donnees medicales sensibles.
                    </p>
                  </div>

                  <div className="max-w-md space-y-3">
                    <AuthFaceCapture onCapture={setMedicalProbe} busy={medicalUnlockBusy} />

                    <button
                      type="button"
                      onClick={handleUnlockMedical}
                      disabled={medicalUnlockBusy}
                      className="app-button-primary w-full disabled:cursor-not-allowed disabled:opacity-70"
                    >
                      {medicalUnlockBusy ? 'Verification...' : 'Verifier Face ID'}
                    </button>

                    {medicalUnlockMessage ? <p className="text-sm text-emerald-700">{medicalUnlockMessage}</p> : null}
                    {medicalUnlockError ? <p className="text-sm text-rose-700">{medicalUnlockError}</p> : null}
                  </div>
                </article>
              ) : (
                <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-2xl font-bold text-slate-900">Informations medicales</h2>
                    <button className="rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-100">Download all</button>
                  </div>

                  {medicalLoading ? <p className="mb-4 text-sm text-slate-600">Chargement du dossier medical...</p> : null}

                  <div className="space-y-4">
                    {ordonnances.map((item) => (
                      <div key={item.id} className="rounded-xl border border-slate-200 p-4">
                        <div className="flex items-center justify-between">
                          <p className="text-2xl font-bold text-slate-900">Consultation</p>
                          <p className="text-sm text-slate-500">{item.date || '-'}</p>
                        </div>
                        <p className="mt-1 text-slate-600">{item.medecin}</p>
                        <p className="mt-2 font-semibold text-slate-900">Details</p>
                        <p className="text-slate-700">{item.details}</p>
                      </div>
                    ))}

                    {analyses.map((item) => (
                      <div key={item.id} className="rounded-xl border border-slate-200 p-4">
                        <div className="flex items-center justify-between">
                          <p className="text-2xl font-bold text-slate-900">Analyse</p>
                          <p className="text-sm text-slate-500">{item.date || '-'}</p>
                        </div>
                        <p className="mt-1 text-slate-600">{item.type}</p>
                        <p className="mt-2 text-slate-700">Statut: {item.statut}</p>
                      </div>
                    ))}

                    {!medicalLoading && ordonnances.length === 0 && analyses.length === 0 ? (
                      <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                        Aucun element medical sensible disponible.
                      </p>
                    ) : null}
                  </div>
                </article>
              )
            ) : null}

            {!loading && activeView === 'map' ? (
              <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-2xl font-bold text-slate-900">Plan hopital</h2>
                <p className="mt-2 text-slate-600">
                  Votre espace 3D patient est isole et limite a votre parcours personnel.
                </p>
                <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-5">
                  <p className="text-sm text-slate-700">
                    Ouvrez votre scene dediee pour consulter uniquement les zones utiles a votre prise en charge.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => navigate('/patient/espace-3d')}
                      className="app-button-primary"
                    >
                      Ouvrir mon espace 3D
                    </button>
                  </div>
                </div>
              </article>
            ) : null}
          </section>
        </main>
      </div>
    </div>
  );
};

export default PatientDashboard;
