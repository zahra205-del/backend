import RoleLayout from '../../components/RoleLayout';

const AdminDashboard = () => {
  return (
    <RoleLayout role="admin" title="Dashboard Admin" subtitle="Gestion des acces et supervision transversale.">
      <section className="app-panel-strong p-8">
          <h2 className="text-3xl font-bold text-slate-900">Bienvenue Admin</h2>
          <p className="mt-3 text-slate-600">Gestion utilisateurs (placeholder).</p>
      </section>
    </RoleLayout>
  );
};

export default AdminDashboard;
