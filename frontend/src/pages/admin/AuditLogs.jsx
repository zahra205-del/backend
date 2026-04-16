import { useEffect, useState } from 'react';
import RoleLayout from '../../components/RoleLayout';
import { adminApi } from '../../api';

const AuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [action, setAction] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadLogs = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await adminApi.listLogs({ page, per_page: 20, action });
      setLogs(response.data.data || []);
      setLastPage(response.data.last_page || 1);
    } catch (err) {
      setError(err?.response?.data?.message || 'Erreur chargement logs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, [page]);

  return (
    <RoleLayout role="admin" title="Audit Logs" subtitle="Traçabilite des actions sensibles et supervision des operations.">
      <section className="app-panel-strong p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h1 className="text-2xl font-bold tracking-tight text-slate-950">Audit Logs</h1>
            <form onSubmit={(event) => { event.preventDefault(); setPage(1); loadLogs(); }} className="flex gap-2">
              <input value={action} onChange={(event) => setAction(event.target.value)} placeholder="Filtrer action" className="app-input py-2 text-sm" />
              <button className="app-button-primary px-4 py-2 text-sm">Filtrer</button>
            </form>
          </div>

          {loading ? <p className="mt-3 text-slate-500">Chargement...</p> : null}
          {error ? <p className="mt-3 text-rose-600">{error}</p> : null}

          <div className="app-table-wrap mt-4">
            <table className="app-table text-sm">
              <thead>
                <tr>
                  <th className="px-3 py-2 font-semibold">Date</th>
                  <th className="px-3 py-2 font-semibold">Action</th>
                  <th className="px-3 py-2 font-semibold">Utilisateur</th>
                  <th className="px-3 py-2 font-semibold">Meta</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-3 py-2">{new Date(log.created_at).toLocaleString()}</td>
                    <td className="px-3 py-2">{log.action}</td>
                    <td className="px-3 py-2">{log.user?.email || '-'}</td>
                    <td className="px-3 py-2">{JSON.stringify(log.meta || {})}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-3 flex items-center justify-between">
            <p className="text-sm text-slate-500">Page {page} / {lastPage}</p>
            <div className="flex gap-2">
              <button onClick={() => setPage((prev) => Math.max(1, prev - 1))} disabled={page <= 1} className="app-button-secondary px-3 py-1 text-sm disabled:opacity-50">Precedent</button>
              <button onClick={() => setPage((prev) => Math.min(lastPage, prev + 1))} disabled={page >= lastPage} className="app-button-secondary px-3 py-1 text-sm disabled:opacity-50">Suivant</button>
            </div>
          </div>
      </section>
    </RoleLayout>
  );
};

export default AuditLogs;
