import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AuthFaceCapture from '../components/auth/AuthFaceCapture';
import { faceLogin, setBiometricToken } from '../services/biometricApi';
import { getDashboardPathByRole } from '../utils/auth';

const FaceLoginPage = () => {
  const navigate = useNavigate();
  const { setAuthSession } = useAuth();

  const [emailHint, setEmailHint] = useState('');
  const [probeImage, setProbeImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const handleVerify = async () => {
    setError('');
    setResult(null);

    if (!probeImage) {
      setError('Veuillez capturer un visage avant validation.');
      return;
    }

    setLoading(true);

    try {
      const data = await faceLogin({
        probeImage,
        emailHint,
      });

      const token = data?.token || data?.access_token;
      const user = data?.user;

      if (!token || !user) {
        setResult(data);
        return;
      }

      setAuthSession({
        token,
        user,
        pending_face_enrollment: false,
      });

      setBiometricToken(token);

      navigate(getDashboardPathByRole(user.role));
    } catch (requestError) {
      const isTimeout = requestError?.code === 'ECONNABORTED';
      setError(
        requestError?.response?.data?.message
          || (isTimeout ? 'Verification faciale trop longue. Reessayez ou verifiez que le serveur IA est actif.' : null)
          || requestError?.message
          || 'Connexion faciale impossible.'
      );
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
            <p className="text-xs font-semibold text-slate-700">Connexion faciale</p>
          </div>
        </div>

        <main className="app-panel-strong w-full p-8">
          <div className="mb-6">
            <p className="text-xs font-bold uppercase tracking-[0.3em] text-cyan-700">Face ID</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">Connexion faciale</h1>
            <p className="mt-2 text-sm text-slate-500">Une verification reussie ouvre directement votre session applicative.</p>
          </div>

          <div className="grid gap-4">
            <div>
              <label htmlFor="email_hint" className="mb-2 block text-sm font-medium text-slate-700">Email (optionnel)</label>
              <input
                id="email_hint"
                name="email_hint"
                type="email"
                value={emailHint}
                onChange={(event) => setEmailHint(event.target.value)}
                className="app-input"
                placeholder="votre@email.com"
              />
            </div>

            <AuthFaceCapture onCapture={setProbeImage} busy={loading} />

            {error && <p className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
            {result ? (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                Verification faciale reussie.
              </div>
            ) : null}

            <button
              type="button"
              onClick={handleVerify}
              disabled={loading}
              className="app-button-primary mt-2 flex w-full disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" /> : 'Valider le visage'}
            </button>

            <div className="flex flex-wrap items-center justify-center gap-3 text-sm text-slate-500">
              <Link to="/login" className="font-semibold text-cyan-700 hover:underline">Retour login</Link>
              <span>•</span>
              <Link to="/auth/qr-session" className="font-semibold text-cyan-700 hover:underline">Session QR</Link>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default FaceLoginPage;
