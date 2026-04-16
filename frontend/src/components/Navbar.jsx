import { Link, useNavigate } from 'react-router-dom';
import api from '../api';
import { getDashboardPathByRole } from '../utils/auth';

const Navbar = () => {
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user') || 'null');

  const handleLogout = async () => {
    await api.post('/logout').catch(() => {});
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/');
  };

  return (
    <nav className="app-topbar flex flex-wrap items-center justify-between gap-4 px-5 py-4">
      <Link to="/" className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-600 to-emerald-500 text-sm font-black text-white shadow-lg shadow-cyan-500/20">
          EH
        </span>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.28em] text-cyan-700">E-Hospital</p>
          <p className="text-sm font-semibold text-slate-900">Plateforme hospitaliere</p>
        </div>
      </Link>

      {token ? null : (
        <div className="flex items-center gap-1 rounded-full border border-slate-200/80 bg-white/70 p-1">
          <Link to="/" className="app-nav-link">Accueil</Link>
          <a href="#services" className="app-nav-link">Services</a>
          <a href="#actualites" className="app-nav-link">Actualites</a>
          <a href="#contact" className="app-nav-link">Contact</a>
        </div>
      )}

      {token ? (
        <div className="flex items-center gap-2">
          <Link to={getDashboardPathByRole(user?.role)} className="app-button-secondary">
            Mon espace
          </Link>
          <button
            onClick={handleLogout}
            className="app-button-danger"
          >
            Deconnexion
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <Link
            to="/register"
            className="app-button-secondary"
          >
            Inscription
          </Link>
          <Link
            to="/login"
            className="app-button-primary"
          >
            Se connecter
          </Link>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
