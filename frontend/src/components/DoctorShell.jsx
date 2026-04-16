/* eslint-disable react/prop-types */
import { Link, useNavigate } from 'react-router-dom';
import NotificationBell from './NotificationBell';
import UserFaceBadge from './UserFaceBadge';
import { useAuth } from '../context/AuthContext';

const menuItems = [
  { key: 'dashboard', label: 'Dashboard', to: '/medecin' },
  { key: 'space3d', label: 'Espace 3D', to: '/medecin/espace-3d' },
  { key: 'notifications', label: 'Notifications', to: '/medecin/notifications' },
  { key: 'patients', label: 'Mes patients', to: '/medecin/patients' },
  { key: 'appointments', label: 'Rendez-vous', to: '/medecin/appointments' },
  { key: 'consultations', label: 'Consultations', to: '/medecin/consultations/new' },
];

const DoctorShell = ({ title, subtitle, activeKey, rightContent, children }) => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const logout = async () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/');
  };

  return (
    <div className="app-page">
      <div className="app-dashboard px-3 sm:px-5 lg:px-7">
        <aside className="app-sidebar">
          <div className="app-sidebar-brand">
            <p className="app-sidebar-kicker">Espace Clinique</p>
            <p className="app-sidebar-title">Portail Medecin</p>
            <p className="app-sidebar-desc">Acces clinique, suivi patient et organisation du service.</p>
          </div>

          <nav className="app-sidebar-nav">
            <ul className="space-y-1">
              {menuItems.map((item) => (
                <li key={item.key}>
                  <Link
                    to={item.to}
                    className={`app-sidebar-link ${
                      activeKey === item.key ? 'is-active' : ''
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="pt-1">
            <button onClick={logout} className="app-button-secondary w-full justify-start">
              Deconnexion
            </button>
          </div>
        </aside>

        <main className="app-main-content">
          <header className="app-topbar px-6 py-5 sm:px-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.3em] text-cyan-700">Espace clinique</p>
                <h1 className="mt-2 text-4xl font-bold tracking-tight text-slate-950">{title}</h1>
                <p className="mt-2 max-w-2xl text-sm text-slate-500">{subtitle || `Bienvenue, ${user?.name || 'Medecin'}`}</p>
              </div>
              <div className="flex items-center gap-3">
                <NotificationBell role={user?.role || 'medecin'} />
                {rightContent || null}
                <UserFaceBadge user={user} fallbackLetter="M" />
              </div>
            </div>
          </header>

          <section className="app-content-area">{children}</section>
        </main>
      </div>
    </div>
  );
};

export default DoctorShell;
