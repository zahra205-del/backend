import { Link } from 'react-router-dom';
import RoleLayout from '../../components/RoleLayout';
import Pharmacien3DScene from '../../components/3d/pharmacien/Pharmacien3DScene';

const PharmacienWorkspace3D = () => {
  return (
    <RoleLayout
      role="pharmacien"
      title="Espace 3D pharmacien"
      subtitle="Espace immersif dedie aux ordonnances, aux mouvements de stock et aux produits expires"
    >
      <section className="app-hero rounded-3xl p-6 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-widest text-cyan-100">Pharmacie hospitaliere</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">Zone de travail immersive</h2>
        <p className="mt-2 max-w-2xl text-cyan-50">
          Explorez la pharmacie en 3D et cliquez directement sur les zones metier pour ouvrir les workflows associes.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link className="app-button-secondary px-4 py-2 text-sm" to="/pharmacien">
            Retour dashboard
          </Link>
          <Link className="app-button-secondary px-4 py-2 text-sm" to="/pharmacien/ordonnances">
            Voir les ordonnances
          </Link>
        </div>
      </section>

      <section className="app-panel p-4 sm:p-5">
        <Pharmacien3DScene />
      </section>
    </RoleLayout>
  );
};

export default PharmacienWorkspace3D;
