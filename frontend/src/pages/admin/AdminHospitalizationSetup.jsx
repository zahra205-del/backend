import { useEffect, useState } from 'react';
import RoleLayout from '../../components/RoleLayout';
import { hospitalizationApi } from '../../api';

const initialService = { name: '', description: '', max_beds: 20 };

const AdminHospitalizationSetup = () => {
  const [services, setServices] = useState([]);
  const [serviceForm, setServiceForm] = useState(initialService);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await hospitalizationApi.listServices();
      setServices(response?.data?.data || []);
    } catch {
      setError('Chargement des services impossible.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const createService = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');

    try {
      await hospitalizationApi.createService({
        ...serviceForm,
        max_beds: Number(serviceForm.max_beds),
      });

      setSuccess('Service cree.');
      setServiceForm(initialService);
      await load();
      setTimeout(() => setSuccess(''), 1400);
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Creation service impossible.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <RoleLayout
      role="admin"
      title="Setup Hospitalisation"
      subtitle="Configurer services, capacites et vision d'occupation."
    >
      <section className="app-hero rounded-3xl p-6 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-widest text-cyan-100">Administration hospitalisation</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">Configuration structure hospitaliere</h2>
        <p className="mt-2 max-w-2xl text-cyan-50">Ajoutez rapidement de nouveaux services et suivez leur capacite.</p>
      </section>

      <section className="grid gap-5 lg:grid-cols-[1fr,1.3fr]">
        <article className="app-panel-strong p-5">
          <h3 className="text-xl font-bold text-slate-900">Nouveau service</h3>
          {error ? <p className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p> : null}
          {success ? <p className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{success}</p> : null}

          <form className="mt-4 grid gap-3" onSubmit={createService}>
            <input
              className="app-input"
              placeholder="Nom du service"
              value={serviceForm.name}
              onChange={(event) => setServiceForm((prev) => ({ ...prev, name: event.target.value }))}
              required
            />
            <textarea
              className="app-textarea"
              placeholder="Description"
              value={serviceForm.description}
              onChange={(event) => setServiceForm((prev) => ({ ...prev, description: event.target.value }))}
            />
            <input
              className="app-input"
              type="number"
              min="1"
              max="200"
              value={serviceForm.max_beds}
              onChange={(event) => setServiceForm((prev) => ({ ...prev, max_beds: event.target.value }))}
              required
            />
            <button className="app-button-primary" type="submit" disabled={saving}>
              {saving ? 'Creation...' : 'Ajouter service'}
            </button>
          </form>
        </article>

        <article className="app-panel-strong p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xl font-bold text-slate-900">Services existants</h3>
            <button className="app-button-secondary px-3 py-2 text-sm" onClick={load}>Actualiser</button>
          </div>

          {loading ? <p className="mt-4 text-sm text-slate-500">Chargement...</p> : null}

          <div className="mt-4 app-table-wrap">
            <table className="app-table text-sm">
              <thead>
                <tr>
                  <th>Service</th>
                  <th>Lits max</th>
                  <th>Lits libres</th>
                  <th>Lits occupes</th>
                </tr>
              </thead>
              <tbody>
                {services.map((service) => (
                  <tr key={service.id}>
                    <td>{service.name}</td>
                    <td>{service.max_beds}</td>
                    <td>{service.available_beds_count ?? 0}</td>
                    <td>{service.occupied_beds_count ?? 0}</td>
                  </tr>
                ))}
                {!loading && !services.length ? (
                  <tr>
                    <td colSpan={4} className="text-slate-500">Aucun service trouve.</td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </article>
      </section>
    </RoleLayout>
  );
};

export default AdminHospitalizationSetup;
