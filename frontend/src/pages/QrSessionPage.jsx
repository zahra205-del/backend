import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import QrCanvas from '../components/auth/QrCanvas';
import {
  createQrSession,
  exchangeQrSession,
  getQrSessionStatus,
  setBiometricToken,
} from '../services/biometricApi';
import { getDashboardPathByRole } from '../utils/auth';

const QrSessionPage = () => {
  const navigate = useNavigate();
  const { user, setAuthSession } = useAuth();

  const [requesterEmail, setRequesterEmail] = useState(user?.email || '');
  const [sessionData, setSessionData] = useState(null);
  const [statusData, setStatusData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [exchangeLoading, setExchangeLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const sessionCode = sessionData?.session?.session_code || sessionData?.session_code || '';
  const challenge = sessionData?.session?.challenge || sessionData?.challenge || '';
  const sessionStatus = statusData?.session?.status || statusData?.status || sessionData?.session?.status || sessionData?.status || 'pending';
  const expiresAt = statusData?.session?.expires_at || statusData?.expires_at || sessionData?.session?.expires_at || sessionData?.expires_at || '';
  const publicAppUrl = useMemo(() => {
    const configured = (import.meta.env.VITE_PUBLIC_APP_URL || '').trim();
    if (configured) {
      return configured.replace(/\/+$/, '');
    }

    return typeof window !== 'undefined' ? window.location.origin : '';
  }, []);

  const claimUrl = useMemo(() => {
    if (!sessionCode) {
      return '';
    }

    return `${publicAppUrl}/auth/qr-claim?session=${encodeURIComponent(sessionCode)}`;
  }, [publicAppUrl, sessionCode]);

  const canExchange = useMemo(
    () => Boolean(sessionCode && challenge && sessionStatus === 'approved'),
    [challenge, sessionCode, sessionStatus]
  );

  const copyClaimLink = async () => {
    if (!claimUrl || !navigator?.clipboard) {
      return;
    }

    try {
      await navigator.clipboard.writeText(claimUrl);
      setMessage('Lien de validation copie dans le presse-papiers.');
      setError('');
    } catch {
      setError('Impossible de copier le lien de validation.');
    }
  };

  useEffect(() => {
    if (!requesterEmail && user?.email) {
      setRequesterEmail(user.email);
    }
  }, [user, requesterEmail]);

  useEffect(() => {
    if (!sessionCode || sessionStatus === 'exchanged') {
      return undefined;
    }

    const timer = setInterval(async () => {
      try {
        const data = await getQrSessionStatus(sessionCode);
        setStatusData(data);
      } catch {
        // Silent polling failure.
      }
    }, 3000);

    return () => clearInterval(timer);
  }, [sessionCode, sessionStatus]);

  const handleCreateSession = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setStatusData(null);

    setLoading(true);

    try {
      const data = await createQrSession({
        requesterEmail: requesterEmail || undefined,
        requesterUserId: user?.id,
        payload: { source: 'frontend_qr_session' },
      });

      setSessionData(data);
      setMessage('Session QR creee. En attente de validation par un approbateur autorise.');
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Creation de session QR impossible.');
    } finally {
      setLoading(false);
    }
  };

  const fetchStatus = async () => {
    if (!sessionCode) {
      return;
    }

    setError('');

    try {
      const data = await getQrSessionStatus(sessionCode);
      setStatusData(data);
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Verification du statut impossible.');
    }
  };

  const handleExchange = async () => {
    if (!sessionCode || !challenge) {
      return;
    }

    setError('');
    setMessage('');
    setExchangeLoading(true);

    try {
      const data = await exchangeQrSession(sessionCode, challenge);
      const token = data?.token || data?.access_token;
      const authUser = data?.user;

      if (!token || !authUser) {
        throw new Error('Reponse QR invalide.');
      }

      setAuthSession({
        token,
        user: authUser,
        pending_face_enrollment: false,
      });

      setBiometricToken(token);

      navigate(getDashboardPathByRole(authUser.role));
    } catch (requestError) {
      setError(requestError?.response?.data?.message || requestError.message || 'Echange QR impossible.');
    } finally {
      setExchangeLoading(false);
    }
  };

  return (
    <div className="app-page px-4 py-10 sm:px-8">
      <div className="app-auth-shell flex flex-col gap-6">
        <div className="app-auth-brand">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-600 to-emerald-500 text-xs font-black text-white">EH</span>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-cyan-700">E-Hospital</p>
            <p className="text-xs font-semibold text-slate-700">Connexion QR</p>
          </div>
        </div>

        <main className="app-panel-strong w-full p-8">
          <div className="mb-6">
            <p className="text-xs font-bold uppercase tracking-[0.3em] text-cyan-700">QR Auth</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">Session QR</h1>
            <p className="mt-2 text-sm text-slate-500">Creez une session, faites-la approuver, puis echangez-la pour ouvrir votre session.</p>
          </div>

          <form onSubmit={handleCreateSession} className="grid gap-4">
            <div>
              <label htmlFor="requester_email" className="mb-2 block text-sm font-medium text-slate-700">Email utilisateur demandeur</label>
              <input
                id="requester_email"
                name="requester_email"
                type="email"
                value={requesterEmail}
                onChange={(event) => setRequesterEmail(event.target.value)}
                className="app-input"
                placeholder="votre@email.com"
              />
            </div>

            {error && <p className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
            {message && <p className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</p>}

            <button
              type="submit"
              disabled={loading}
              className="app-button-primary mt-2 flex w-full disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" /> : 'Creer une session QR'}
            </button>
          </form>

          {sessionCode ? (
            <div className="mt-6 grid gap-6 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700 md:grid-cols-2">
              <div>
                <p className="break-all"><span className="font-semibold">Code session:</span> {sessionCode}</p>
                <p className="mt-1"><span className="font-semibold">Challenge:</span></p>
                <p className="break-all rounded-lg bg-white px-2 py-1 text-xs text-slate-600">{challenge}</p>
                <p className="mt-1"><span className="font-semibold">Statut:</span> {sessionStatus}</p>
                {expiresAt ? <p className="mt-1"><span className="font-semibold">Expire le:</span> {new Date(expiresAt).toLocaleString()}</p> : null}
                <p className="mt-3 text-xs text-slate-500">L approbateur peut utiliser la page de claim pour valider ce code.</p>
                {claimUrl ? <p className="mt-2 break-all text-xs text-cyan-800">Lien claim: {claimUrl}</p> : null}

                <div className="mt-4 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={fetchStatus}
                    className="app-button-secondary"
                  >
                    Rafraichir statut
                  </button>
                  <button
                    type="button"
                    onClick={copyClaimLink}
                    className="app-button-secondary"
                  >
                    Copier lien claim
                  </button>
                  <button
                    type="button"
                    onClick={handleExchange}
                    disabled={!canExchange || exchangeLoading}
                    className="app-button-secondary disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {exchangeLoading ? 'Echange...' : 'Echanger la session'}
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-center md:justify-end">
                <QrCanvas value={claimUrl || sessionCode} />
              </div>
            </div>
          ) : null}

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-sm text-slate-500">
            <Link to="/login" className="font-semibold text-cyan-700 hover:underline">Retour login</Link>
            <span>•</span>
            <Link to="/auth/qr-claim" className="font-semibold text-cyan-700 hover:underline">Valider une session QR</Link>
          </div>
        </main>
      </div>
    </div>
  );
};

export default QrSessionPage;
