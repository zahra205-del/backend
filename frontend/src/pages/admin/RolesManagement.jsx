import { useEffect, useState } from 'react';
import RoleLayout from '../../components/RoleLayout';
import { adminApi } from '../../api';

const RolesManagement = () => {
  const [roles, setRoles] = useState([]);
  const [users, setUsers] = useState([]);
  const [name, setName] = useState('');
  const [label, setLabel] = useState('');
  const [selectedUser, setSelectedUser] = useState('');
  const [selectedRoleId, setSelectedRoleId] = useState('');
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const loadData = async () => {
    setError('');

    try {
      const [rolesRes, usersRes] = await Promise.all([
        adminApi.listRoles(),
        adminApi.listUsers({ page: 1, per_page: 100 }),
      ]);

      setRoles(rolesRes.data.data || []);
      setUsers(usersRes.data.data || []);
    } catch (err) {
      setError(err?.response?.data?.message || 'Erreur de chargement des roles.');
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const showToast = (message) => {
    setToast(message);
    setTimeout(() => setToast(''), 1200);
  };

  const createRole = async (event) => {
    event.preventDefault();

    try {
      await adminApi.createRole({ name, label });
      setName('');
      setLabel('');
      showToast('Role cree.');
      await loadData();
    } catch (err) {
      setError(err?.response?.data?.message || 'Creation role impossible.');
    }
  };

  const assignRole = async (event) => {
    event.preventDefault();

    try {
      await adminApi.assignRole(selectedUser, Number(selectedRoleId));
      showToast('Role assigne avec succes.');
      await loadData();
    } catch (err) {
      setError(err?.response?.data?.message || 'Affectation role impossible.');
    }
  };

  return (
    <RoleLayout role="admin" title="Gestion des roles" subtitle="Structuration des droits et affectation des profils.">
        {toast ? <p className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-700">{toast}</p> : null}
        {error ? <p className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-700">{error}</p> : null}

        <section className="grid gap-6 lg:grid-cols-2">
          <article className="app-panel-strong p-5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-950">Creer role</h1>
            <form onSubmit={createRole} className="mt-4 grid gap-3">
              <input className="app-input" placeholder="name (ex: admin)" value={name} onChange={(event) => setName(event.target.value)} required />
              <input className="app-input" placeholder="label" value={label} onChange={(event) => setLabel(event.target.value)} />
              <button className="app-button-primary">Creer role</button>
            </form>
          </article>

          <article className="app-panel-strong p-5">
            <h2 className="text-2xl font-bold tracking-tight text-slate-950">Assigner role</h2>
            <form onSubmit={assignRole} className="mt-4 grid gap-3">
              <select className="app-select" value={selectedUser} onChange={(event) => setSelectedUser(event.target.value)} required>
                <option value="">Utilisateur</option>
                {users.map((user) => (
                  <option key={user.id} value={user.id}>{user.name} ({user.email})</option>
                ))}
              </select>
              <select className="app-select" value={selectedRoleId} onChange={(event) => setSelectedRoleId(event.target.value)} required>
                <option value="">Role</option>
                {roles.map((role) => (
                  <option key={role.id} value={role.id}>{role.name}</option>
                ))}
              </select>
              <button className="app-button-primary">Assigner</button>
            </form>
          </article>
        </section>

        <section className="app-panel-strong p-5">
          <h2 className="text-xl font-bold text-slate-950">Roles existants</h2>
          <div className="app-table-wrap mt-4">
            <table className="app-table text-sm">
              <thead>
                <tr>
                  <th className="px-3 py-2 font-semibold">Name</th>
                  <th className="px-3 py-2 font-semibold">Label</th>
                  <th className="px-3 py-2 font-semibold">Permissions</th>
                </tr>
              </thead>
              <tbody>
                {roles.map((role) => (
                  <tr key={role.id}>
                    <td className="px-3 py-2">{role.name}</td>
                    <td className="px-3 py-2">{role.label || '-'}</td>
                    <td className="px-3 py-2">{(role.permissions || []).map((permission) => permission.name).join(', ') || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
    </RoleLayout>
  );
};

export default RolesManagement;
