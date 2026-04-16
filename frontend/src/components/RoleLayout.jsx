/* eslint-disable react/prop-types */
import { Link, useLocation, useNavigate } from 'react-router-dom';
import NotificationBell from './NotificationBell';
import UserFaceBadge from './UserFaceBadge';
import { useAuth } from '../context/AuthContext';

const roleConfig = {
  admin: {
    scope: 'Administration',
    portal: 'Portail Admin',
    description: 'Pilotage global, securite et gouvernance applicative.',
    prefix: '/admin',
    links: [
      { to: '/admin', label: 'Dashboard' },
      { to: '/admin/espace-3d', label: 'Espace 3D' },
      { to: '/admin/hospitalization', label: 'Hospitalisation' },
      { to: '/admin/pharmacy', label: 'Pharmacie / Stock' },
      { to: '/admin/ordonnances', label: 'Ordonnances' },
      { to: '/admin/users', label: 'Utilisateurs' },
      { to: '/admin/roles', label: 'Roles' },
      { to: '/admin/logs', label: 'Audit Logs' },
      { to: '/admin/notifications', label: 'Notifications' },
    ],
  },
  directeur: {
    scope: 'Direction',
    portal: 'Portail Directeur',
    description: 'Pilotage institutionnel, KPI globaux et supervision.',
    prefix: '/directeur',
    links: [
      { to: '/directeur', label: 'Dashboard' },
      { to: '/directeur/espace-3d', label: 'Espace 3D' },
      { to: '/directeur/notifications', label: 'Notifications' },
    ],
  },
  reception: {
    scope: 'Reception',
    portal: 'Portail Reception',
    description: 'Admission, orientation et coordination des flux patients.',
    prefix: '/receptionniste',
    links: [
      { to: '/receptionniste', label: 'Dashboard' },
      { to: '/receptionniste/espace-3d', label: 'Espace 3D' },
      { to: '/receptionniste/messages', label: 'Messages' },
      { to: '/receptionniste/notifications', label: 'Notifications' },
      { to: '/receptionniste/patients/new', label: 'Nouveau patient' },
      { to: '/receptionniste/patients/search', label: 'Recherche patient' },
      { to: '/receptionniste/admissions/new', label: 'Nouvelle admission (lit)' },
      { to: '/receptionniste/admissions/list', label: 'Suivi admissions' },
      { to: '/receptionniste/appointments', label: 'Rendez-vous' },
      { to: '/receptionniste/orientations', label: 'Orientations' },
    ],
  },
  infirmiere: {
    scope: 'Espace Soin',
    portal: 'Portail Infirmier',
    description: 'Suivi infirmier, coordination et actions de terrain.',
    prefix: '/infirmiere',
    links: [
      { to: '/infirmiere', label: 'Dashboard' },
      { to: '/infirmiere/espace-3d', label: 'Espace 3D' },
      { to: '/infirmiere/messages', label: 'Messages' },
      { to: '/infirmiere/notifications', label: 'Notifications' },
      { to: '/infirmiere/services', label: 'Services' },
      { to: '/infirmiere/rooms', label: 'Chambres' },
    ],
  },
  pharmacien: {
    scope: 'Pharmacie',
    portal: 'Portail Pharmacien',
    description: 'Dispensation des ordonnances et gestion des mouvements de stock.',
    prefix: '/pharmacien',
    links: [
      { to: '/pharmacien', label: 'Dashboard' },
      { to: '/pharmacien/espace-3d', label: 'Espace 3D' },
      { to: '/pharmacien/messages', label: 'Messages' },
      { to: '/pharmacien/ordonnances', label: 'Ordonnances' },
      { to: '/pharmacien/stock', label: 'Stock in/out' },
      { to: '/pharmacien/products/expired', label: 'Produits expires' },
    ],
  },
  patient: {
    scope: 'Portail Patient',
    portal: 'Espace Personnel',
    description: 'Acces personnel, rendez-vous et messagerie medicale securisee.',
    prefix: '/patient',
    links: [
      { to: '/patient', label: 'Dashboard' },
      { to: '/patient/espace-3d', label: 'Espace 3D' },
      { to: '/patient/messages', label: 'Messages' },
    ],
  },
};

const isActiveLink = (pathname, to, prefix) => {
  if (to === prefix) {
    return pathname === to;
  }

  return pathname === to || pathname.startsWith(`${to}/`);
};

const RoleLayout = ({ role, title, subtitle, rightContent, children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const config = roleConfig[role] || roleConfig.reception;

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
            <p className="app-sidebar-kicker">{config.scope}</p>
            <p className="app-sidebar-title">{config.portal}</p>
            <p className="app-sidebar-desc">{config.description}</p>
          </div>

          <nav className="app-sidebar-nav">
            {config.links.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`app-sidebar-link ${isActiveLink(location.pathname, item.to, config.prefix) ? 'is-active' : ''}`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <button onClick={logout} className="app-button-secondary w-full justify-start">
            Deconnexion
          </button>
        </aside>

        <main className="app-main-content">
          <header className="app-topbar px-5 py-5 sm:px-7">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.3em] text-cyan-700">{config.scope}</p>
                <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">{title}</h1>
                <p className="mt-2 text-sm text-slate-500">{subtitle || `Bienvenue, ${user?.name || 'Utilisateur'}`}</p>
              </div>
              <div className="flex items-center gap-3">
                <NotificationBell role={user?.role || role} />
                {rightContent || null}
                <UserFaceBadge user={user} fallbackLetter="U" />
              </div>
            </div>
          </header>

          <section className="app-content-area">{children}</section>
        </main>
      </div>
    </div>
  );
};

export default RoleLayout;
