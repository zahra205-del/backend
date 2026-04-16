import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi } from '../api';
import { useAuth } from '../context/AuthContext';
import AuthFaceCapture from '../components/auth/AuthFaceCapture';
import { enrollRegistrationFace } from '../services/biometricApi';
import { getDashboardPathByRole } from '../utils/auth';

const initialForm = {
  first_name: '',
  last_name: '',
  email: '',
  phone: '',
  password: '',
  password_confirmation: '',
};

const RegisterPage = () => {
  const navigate = useNavigate();
  const { user, pendingFaceEnrollment, setAuthSession, refreshUser } = useAuth();
  const [form, setForm] = useState(initialForm);
  const [step, setStep] = useState('form');
  const [registeredUser, setRegisteredUser] = useState(null);
  const [faceProbe, setFaceProbe] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (pendingFaceEnrollment && user) {
      setRegisteredUser(user);
      setStep('face');
      setSuccess('Votre compte est cree. L enrollement Face ID est obligatoire pour continuer.');
    }
  }, [pendingFaceEnrollment, user]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await authApi.register(form);
      const { token, user: createdUser } = response.data;

      setAuthSession({
        token,
        user: createdUser,
        pending_face_enrollment: !createdUser?.biometric_enabled,
      });

      if (createdUser?.biometric_enabled) {
        navigate(getDashboardPathByRole(createdUser.role));
        return;
      }

      setRegisteredUser(createdUser);
      setStep('face');
      setSuccess('Compte cree. L enrollement Face ID est obligatoire pour continuer.');
    } catch (requestError) {
      const validationError = requestError?.response?.data?.errors;
      setError(
        requestError?.response?.data?.message ||
        (validationError ? Object.values(validationError).flat().join(' ') : 'Inscription impossible.'),
      );
    } finally {
      setLoading(false);
    }
  };

  const handleEnrollFace = async () => {
    setError('');
    setSuccess('');

    if (!faceProbe) {
      setError('Capture faciale requise pour finaliser l inscription.');
      return;
    }

    setLoading(true);

    try {
      const response = await enrollRegistrationFace(faceProbe);
      const enrolledUser = response?.user || registeredUser;

      if (!enrolledUser?.biometric_face_image_path && !response?.face_image_path && !response?.face_image_url) {
        throw new Error('Image du visage non enregistree.');
      }

      const refreshedUser = await refreshUser();
      const finalUser = refreshedUser || enrolledUser;

      setAuthSession({
        user: finalUser,
        pending_face_enrollment: false,
      });

      navigate(getDashboardPathByRole(finalUser?.role || 'patient'));
    } catch (requestError) {
      setError(requestError?.response?.data?.message || requestError?.message || 'Enrollement Face ID impossible.');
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
            <p className="text-xs font-semibold text-slate-700">Inscription patient</p>
          </div>
        </div>

        <main className="app-panel-strong w-full p-8">
          {step === 'form' ? (
            <>
              <div className="mb-6">
                <p className="text-xs font-bold uppercase tracking-[0.3em] text-cyan-700">Inscription patient</p>
                <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">Creer votre compte</h1>
                <p className="mt-2 text-sm text-slate-500">Un compte patient est cree automatiquement avec acces a votre espace.</p>
              </div>

              <form onSubmit={handleSubmit} className="grid gap-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="first_name" className="mb-2 block text-sm font-medium text-slate-700">Prenom</label>
                    <input
                      id="first_name"
                      name="first_name"
                      type="text"
                      value={form.first_name}
                      onChange={handleChange}
                      required
                      className="app-input"
                      placeholder="Votre prenom"
                    />
                  </div>
                  <div>
                    <label htmlFor="last_name" className="mb-2 block text-sm font-medium text-slate-700">Nom</label>
                    <input
                      id="last_name"
                      name="last_name"
                      type="text"
                      value={form.last_name}
                      onChange={handleChange}
                      required
                      className="app-input"
                      placeholder="Votre nom"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="email" className="mb-2 block text-sm font-medium text-slate-700">Email</label>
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
                  <label htmlFor="phone" className="mb-2 block text-sm font-medium text-slate-700">Telephone</label>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    value={form.phone}
                    onChange={handleChange}
                    className="app-input"
                    placeholder="Votre numero de telephone"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="password" className="mb-2 block text-sm font-medium text-slate-700">Mot de passe</label>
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
                  <div>
                    <label htmlFor="password_confirmation" className="mb-2 block text-sm font-medium text-slate-700">Confirmation</label>
                    <input
                      id="password_confirmation"
                      name="password_confirmation"
                      type="password"
                      value={form.password_confirmation}
                      onChange={handleChange}
                      required
                      className="app-input"
                      placeholder="******"
                    />
                  </div>
                </div>

                {error && <p className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}

                <button
                  type="submit"
                  disabled={loading}
                  className="app-button-primary mt-2 flex w-full disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {loading ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" /> : 'Creer mon compte'}
                </button>

                <p className="text-center text-sm text-slate-500">
                  Vous avez deja un compte ?{' '}
                  <Link to="/login" className="font-semibold text-cyan-700 hover:underline">
                    Se connecter
                  </Link>
                </p>
              </form>
            </>
          ) : (
            <>
              <div className="mb-6">
                <p className="text-xs font-bold uppercase tracking-[0.3em] text-cyan-700">Etape obligatoire</p>
                <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">Enrollement Face ID</h1>
                <p className="mt-2 text-sm text-slate-500">Votre compte est cree. Ajoutez maintenant votre Face ID pour terminer l inscription.</p>
              </div>

              <div className="grid gap-4">
                <AuthFaceCapture onCapture={setFaceProbe} busy={loading} />

                {error && <p className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
                {success && <p className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{success}</p>}

                <button
                  type="button"
                  onClick={handleEnrollFace}
                  disabled={loading}
                  className="app-button-primary mt-2 flex w-full disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {loading ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" /> : 'Finaliser avec Face ID'}
                </button>

                <p className="text-center text-sm text-slate-500">
                  <Link to="/auth/face-login" className="font-semibold text-cyan-700 hover:underline">
                    Deja enrolle ? Connexion faciale
                  </Link>
                </p>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
};

export default RegisterPage;