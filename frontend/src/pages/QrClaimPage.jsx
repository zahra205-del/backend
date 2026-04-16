import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { approveQrSession, getAuthToken, getQrSessionStatus } from '../services/biometricApi';

const QrClaimPage = () => {
  const [searchParams] = useSearchParams();
  const [sessionCode, setSessionCode] = useState('');
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const fromQuery = searchParams.get('session');

    if (!fromQuery) {
      return;
    }

    setSessionCode(fromQuery.toUpperCase());
  }, [searchParams]);

  const handleCheck = async () => {
    if (!sessionCode.trim()) {
      return;
    }

    setError('');
    setMessage('');

    try {
      const data = await getQrSessionStatus(sessionCode.trim().toUpperCase());
      setStatus(data?.session || data || null);
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Session introuvable.');
      setStatus(null);
    }
  };

  useEffect(() => {
    if (!sessionCode) {
      return;
    }

    handleCheck();
    // Intentionally reacts to user/query updates for faster claim verification.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionCode]);

  const handleApprove = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');

    if (!sessionCode.trim()) {
      setError('Veuillez entrer un code session.');
      return;
    }

    if (!getAuthToken()) {
      setError('Connexion standard requise pour approuver une session QR.');
      return;
    }

    setLoading(true);

    try {
      await approveQrSession(sessionCode.trim().toUpperCase());
      setMessage('Session QR approuvee avec succes. Le demandeur peut maintenant effectuer l echange.');
      await handleCheck();
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Approbation QR impossible.');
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
            <p className="text-xs font-semibold text-slate-700">Validation QR</p>
          </div>
        </div>

        <main className="app-panel-strong w-full p-8">
          <div className="mb-6">
            <p className="text-xs font-bold uppercase tracking-[0.3em] text-cyan-700">QR Claim</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">Approuver une session QR</h1>
            <p className="mt-2 text-sm text-slate-500">Cette action requiert une session authentifiee avec un role autorise.</p>
          </div>

          <form onSubmit={handleApprove} className="mt-4 grid gap-4">
            <div>
              <label htmlFor="session_code" className="mb-2 block text-sm font-medium text-slate-700">Code session QR</label>
              <input
                id="session_code"
                name="session_code"
                type="text"
                value={sessionCode}
                onChange={(event) => setSessionCode(event.target.value)}
                required
                className="app-input uppercase"
                placeholder="EX: ABCD123456"
              />
            </div>

            <button
              type="button"
              onClick={handleCheck}
              className="app-button-secondary"
            >
              Verifier
            </button>

            {status ? (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
                <p><span className="font-semibold">Statut:</span> {status.status || '-'}</p>
                <p><span className="font-semibold">Requester:</span> {status.requester_user_id || '-'}</p>
                <p><span className="font-semibold">Expire:</span> {status.expires_at || '-'}</p>
              </div>
            ) : null}

            {error && <p className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
            {message && <p className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</p>}

            <button
              type="submit"
              disabled={loading}
              className="app-button-primary mt-2 flex w-full disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" /> : 'Approuver la session'}
            </button>
          </form>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-sm text-slate-500">
            <Link to="/login" className="font-semibold text-cyan-700 hover:underline">Retour login</Link>
            <span>•</span>
            <Link to="/auth/qr-session" className="font-semibold text-cyan-700 hover:underline">Creer session QR</Link>
          </div>
        </main>
      </div>
    </div>
  );
};

export default QrClaimPage;
