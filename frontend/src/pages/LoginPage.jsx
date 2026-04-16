import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { getClassicDashboardPathByRole, getDashboardPathByRole } from '../utils/auth';

const LoginPage = () => {
  const navigate = useNavigate();
  const { setAuthSession } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const resolvePostLoginPath = useMemo(() => {
    return (role) => {
      const workspacePath = getDashboardPathByRole(role);
      if (workspacePath && workspacePath !== '/login') {
        return workspacePath;
      }

      const classicPath = getClassicDashboardPathByRole(role);
      if (classicPath && classicPath !== '/login') {
        return classicPath;
      }

      if (role) {
        return `/${String(role).trim()}`;
      }

      return '/';
    };
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Prevent stale Authorization headers from previous sessions during login.
      localStorage.removeItem('token');

      const response = await api.post('/login', form);
      const { token, user } = response.data;

      if (!token || !user?.role) {
        throw new Error('Reponse login incomplete.');
      }

      setAuthSession({
        token,
        user,
        pending_face_enrollment: false,
      });

      const destination = resolvePostLoginPath(user.role);
      navigate(destination, { replace: true });
    } catch (requestError) {
      const backendMessage = requestError?.response?.data?.message;
      const backendErrors = requestError?.response?.data?.errors;
      const status = requestError?.response?.status;
      const isNetworkError = requestError?.code === 'ERR_NETWORK' || !requestError?.response;

      if (isNetworkError) {
        setError('Serveur d authentification indisponible. Verifiez que le backend Laravel est demarre sur le port 8000.');
      } else if (status === 401) {
        setError('Email ou mot de passe invalide.');
      } else if (backendMessage) {
        setError(backendMessage);
      } else if (backendErrors && typeof backendErrors === 'object') {
        const firstError = Object.values(backendErrors)
          .flat()
          .find(Boolean);
        setError(firstError || 'Identifiants invalides.');
      } else {
        setError('Identifiants invalides.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-page px-4 py-10 sm:px-8">
      <div className="app-auth-shell flex flex-col gap-6">
        <div className="app-auth-brand">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-600 to-emerald-500 text-xs font-black text-white">EH</span>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-cyan-700">E-Hospital</p>
            <p className="text-xs font-semibold text-slate-700">Acces securise</p>
          </div>
        </div>

        <main className="app-panel-strong w-full p-8">
          <div className="mb-8">
            <p className="text-xs font-bold uppercase tracking-[0.3em] text-cyan-700">Acces securise</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">Connexion</h1>
            <p className="mt-2 text-sm text-slate-500">Entrez vos identifiants pour acceder a votre dashboard.</p>
          </div>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <label htmlFor="email" className="mb-2 block text-sm font-medium text-slate-700">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                required
                className="app-input"
                placeholder="votre@email.com"
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-2 block text-sm font-medium text-slate-700">
                Mot de passe
              </label>
              <input
                id="password"
                name="password"
                type="password"
                value={form.password}
                onChange={handleChange}
                required
                className="app-input"
                placeholder="******"
              />
            </div>

            {error && <p className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="app-button-primary flex w-full disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" /> : 'Login'}
            </button>

            <p className="text-center text-sm text-slate-500">
              Nouveau patient ?{' '}
              <Link to="/register" className="font-semibold text-cyan-700 hover:underline">
                Creer un compte
              </Link>
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 text-sm text-slate-500">
              <Link to="/auth/face-login" className="font-semibold text-cyan-700 hover:underline">
                Connexion faciale
              </Link>
              <span>•</span>
              <Link to="/auth/qr-session" className="font-semibold text-cyan-700 hover:underline">
                Session QR
              </Link>
              <span>•</span>
              <Link to="/auth/qr-claim" className="font-semibold text-cyan-700 hover:underline">
                Validation QR
              </Link>
            </div>
          </form>

          <div className="mt-8 rounded-2xl border border-cyan-100 bg-cyan-50 px-4 py-4 text-sm text-slate-700">
            <p className="font-semibold text-slate-950">Comptes de test</p>
            <div className="mt-2 grid gap-1 sm:grid-cols-2">
              <p>Admin: admin@test.com / 123456</p>
              <p>Admin alternatif: admin@admin.com / 123456</p>
              <p>Directeur: directeur@test.com / 123456</p>
              <p>Médecin: medecin@test.com / 123456</p>
              <p>Infirmiere: infirmiere@test.com / 123456</p>
              <p>Réception: receptionniste@test.com / 123456</p>
              <p>Pharmacien: pharmacien@test.com / 123456</p>
              <p>Patient: patient@test.com / 123456</p>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default LoginPage;
