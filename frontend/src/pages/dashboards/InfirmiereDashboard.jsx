import RoleLayout from '../../components/RoleLayout';
import { Link } from 'react-router-dom';

const InfirmiereDashboard = () => {
  return (
    <RoleLayout
      role="infirmiere"
      title="Espace Infirmier"
      subtitle="Suivi, coordination et accompagnement des patients."
    >
      <section className="app-hero rounded-[1.75rem] p-8">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-cyan-100/90">Espace soin</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">Bienvenue Infirmiere</h2>
          <p className="mt-2 max-w-2xl text-cyan-50/85">Suivi, coordination et accompagnement des patients.</p>
        </section>

        <section className="app-panel-strong p-6">
          <h3 className="text-xl font-bold text-slate-950">Hospitalisation</h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Link className="app-panel-soft px-4 py-3 font-semibold text-cyan-800" to="/infirmiere/services">
              Suivi par service
            </Link>
            <Link className="app-panel-soft px-4 py-3 font-semibold text-emerald-800" to="/infirmiere/rooms">
              Detail des chambres
            </Link>
            <Link className="app-panel-soft px-4 py-3 font-semibold text-indigo-800" to="/infirmiere/messages">
              Messagerie medicale
            </Link>
          </div>
        </section>
    </RoleLayout>
  );
};

export default InfirmiereDashboard;
