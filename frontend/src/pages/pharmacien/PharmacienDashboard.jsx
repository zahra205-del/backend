import { Link } from 'react-router-dom';
import RoleLayout from '../../components/RoleLayout';

const PharmacienDashboard = () => {
  return (
    <RoleLayout
      role="pharmacien"
      title="Dashboard pharmacien"
      subtitle="Pilotage rapide des ordonnances et du stock pharmacie"
    >
      <section className="app-hero rounded-3xl p-6 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-widest text-cyan-100">Espace pharmacie</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">Poste de travail pharmacien</h2>
        <p className="mt-2 max-w-2xl text-cyan-50">
          Ce tableau regroupe les acces metier principaux. L espace 3D est disponible sur une page dediee.
        </p>
        <Link className="app-button-secondary mt-4 inline-flex px-4 py-2 text-sm" to="/pharmacien/espace-3d">
          Ouvrir l espace 3D
        </Link>
      </section>

      <section className="grid gap-4 md:grid-cols-4">
        <article className="app-stat border-cyan-200 bg-cyan-50 p-4">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-slate-500">Ordonnances</p>
          <h3 className="mt-2 text-lg font-bold text-slate-900">Validation et dispensation</h3>
          <p className="mt-1 text-sm text-slate-600">Consultez les lignes ordonnance et validez la dispensation.</p>
          <Link className="app-button-secondary mt-3 px-3 py-2 text-sm" to="/pharmacien/ordonnances">
            Ouvrir
          </Link>
        </article>

        <article className="app-stat border-emerald-200 bg-emerald-50 p-4">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-slate-500">Stock</p>
          <h3 className="mt-2 text-lg font-bold text-slate-900">Entrees / sorties</h3>
          <p className="mt-1 text-sm text-slate-600">Enregistrez les mouvements stock in/out rapidement.</p>
          <Link className="app-button-secondary mt-3 px-3 py-2 text-sm" to="/pharmacien/stock">
            Ouvrir
          </Link>
        </article>

        <article className="app-stat border-rose-200 bg-rose-50 p-4">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-slate-500">Expiration</p>
          <h3 className="mt-2 text-lg font-bold text-slate-900">Produits expires</h3>
          <p className="mt-1 text-sm text-slate-600">Suivez les produits expires et proches expiration.</p>
          <Link className="app-button-secondary mt-3 px-3 py-2 text-sm" to="/pharmacien/products/expired">
            Ouvrir
          </Link>
        </article>

        <article className="app-stat border-indigo-200 bg-indigo-50 p-4">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-slate-500">Messages</p>
          <h3 className="mt-2 text-lg font-bold text-slate-900">Patients suivis</h3>
          <p className="mt-1 text-sm text-slate-600">Echange securise sur ordonnances et delivrance.</p>
          <Link className="app-button-secondary mt-3 px-3 py-2 text-sm" to="/pharmacien/messages">
            Ouvrir
          </Link>
        </article>
      </section>
    </RoleLayout>
  );
};

export default PharmacienDashboard;
