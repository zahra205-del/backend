import { useState } from 'react';
import RoleLayout from '../../components/RoleLayout';
import { adminApi } from '../../api';
import useDataSync from '../../hooks/useDataSync';

const emptyForm = {
  name: '',
  email: '',
  password: '',
  role: 'patient',
  is_active: true,
};

const UsersManagement = () => {
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');

    try {
      const [usersRes, rolesRes] = await Promise.all([
        adminApi.listUsers({ page, per_page: 10, search }),
        adminApi.listRoles(),
      ]);

      setUsers(usersRes.data.data || []);
      setLastPage(usersRes.data.last_page || 1);
      setRoles(rolesRes.data.data || []);
    } catch (err) {
      setError(err?.response?.data?.message || 'Erreur de chargement utilisateurs.');
    } finally {
      setLoading(false);
    }
  };

  useDataSync(loadData, { deps: [page], intervalMs: 20000 });

  const showToast = (message) => {
    setToast(message);
    setTimeout(() => setToast(''), 1400);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    try {
      if (editingId) {
        await adminApi.updateUser(editingId, {
          name: form.name,
          email: form.email,
          password: form.password || undefined,
          role: form.role,
          is_active: form.is_active,
        });
        showToast('Utilisateur modifie.');
      } else {
        await adminApi.createUser(form);
        showToast('Utilisateur cree.');
      }

      setForm(emptyForm);
      setEditingId(null);
      await loadData();
    } catch (err) {
      setError(err?.response?.data?.message || 'Erreur lors de l enregistrement.');
    }
  };

  const startEdit = (user) => {
    setEditingId(user.id);
    setForm({
      name: user.name,
      email: user.email,
      password: '',
      role: user.role,
      is_active: !!user.is_active,
    });
  };

  const removeUser = async (id) => {
    setError('');

    try {
      await adminApi.deleteUser(id);
      showToast('Utilisateur supprime.');
      await loadData();
    } catch (err) {
      setError(err?.response?.data?.message || 'Suppression impossible.');
    }
  };

  const toggleActive = async (id) => {
    setError('');

    try {
      await adminApi.toggleUserActive(id);
      showToast('Statut utilisateur mis a jour.');
      await loadData();
    } catch (err) {
      setError(err?.response?.data?.message || 'Changement statut impossible.');
    }
  };

  return (
    <RoleLayout role="admin" title="Gestion des utilisateurs" subtitle="Creation, edition et activation des comptes utilisateurs.">
      <section className="grid gap-6 lg:grid-cols-2">
          <article className="app-panel-strong p-5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-950">{editingId ? 'Modifier utilisateur' : 'Creer utilisateur'}</h1>
            {toast ? <p className="mt-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-700">{toast}</p> : null}
            {error ? <p className="mt-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-700">{error}</p> : null}

            <form onSubmit={handleSubmit} className="mt-4 grid gap-3">
              <input className="app-input" placeholder="Nom" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
              <input className="app-input" placeholder="Email" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required />
              <input className="app-input" placeholder={editingId ? 'Mot de passe (optionnel)' : 'Mot de passe'} type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required={!editingId} />
              <select className="app-select" value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}>
                {(roles.length > 0 ? roles : [{ name: 'admin' }, { name: 'medecin' }, { name: 'patient' }, { name: 'infirmiere' }]).map((role) => (
                  <option key={role.name} value={role.name}>{role.name}</option>
                ))}
              </select>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-cyan-600" checked={form.is_active} onChange={(event) => setForm({ ...form, is_active: event.target.checked })} />
                <span>Compte actif</span>
              </label>
              <div className="flex gap-2">
                <button type="submit" className="app-button-primary">{editingId ? 'Mettre a jour' : 'Creer'}</button>
                {editingId ? <button type="button" onClick={() => { setEditingId(null); setForm(emptyForm); }} className="app-button-secondary">Annuler</button> : null}
              </div>
            </form>
          </article>

          <article className="app-panel-strong p-5 lg:col-span-2">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-xl font-bold text-slate-950">Liste utilisateurs</h2>
              <form onSubmit={(event) => { event.preventDefault(); setPage(1); loadData(); }} className="flex gap-2">
                <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Nom ou email" className="app-input py-2 text-sm" />
                <button className="app-button-primary px-4 py-2 text-sm">Rechercher</button>
              </form>
            </div>

            <div className="mt-3 flex items-center justify-between text-sm">
              <p className="text-slate-600">Affichage des comptes systeme (admin, soignants, reception, patient).</p>
              <p className="font-semibold text-slate-700">Page {page} / {lastPage}</p>
            </div>

            {loading ? <p className="mt-3 text-slate-500">Chargement...</p> : null}

            <div className="app-table-wrap mt-4">
              <table className="app-table text-sm">
                <thead>
                  <tr>
                    <th className="px-3 py-3 font-bold text-slate-800">Nom</th>
                    <th className="px-3 py-3 font-bold text-slate-800">Email</th>
                    <th className="px-3 py-3 font-bold text-slate-800">Role</th>
                    <th className="px-3 py-3 font-bold text-slate-800">Actif</th>
                    <th className="px-3 py-3 font-bold text-slate-800">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user, index) => (
                    <tr key={user.id} className={index % 2 === 0 ? 'bg-white' : 'bg-slate-50/70'}>
                      <td className="px-3 py-3 text-slate-900 font-medium">{user.name}</td>
                      <td className="px-3 py-3 text-slate-700">{user.email}</td>
                      <td className="px-3 py-3">
                        <span className="app-badge bg-cyan-100 text-cyan-800">{user.role}</span>
                      </td>
                      <td className="px-3 py-3">
                        <span className={`app-badge ${user.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                          {user.is_active ? 'Oui' : 'Non'}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex flex-wrap gap-2">
                          <button onClick={() => startEdit(user)} className="app-button-primary px-3 py-1 text-xs">Modifier</button>
                          <button onClick={() => toggleActive(user.id)} className="app-button-secondary px-3 py-1 text-xs whitespace-nowrap">Activer/Desactiver</button>
                          <button onClick={() => removeUser(user.id)} className="app-button-danger px-3 py-1 text-xs">Supprimer</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {!loading && users.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-3 py-4 text-slate-500">Aucun utilisateur trouve pour cette recherche.</td>
                    </tr>
                  ) : null}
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
          </article>
      </section>
    </RoleLayout>
  );
};

export default UsersManagement;
