import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import RoleLayout from '../../components/RoleLayout';
import { ordonnanceApi, pharmacyApi } from '../../api';

const PharmacienOrdonnanceDetails = () => {
  const { id } = useParams();

  const [ordonnance, setOrdonnance] = useState(null);
  const [lineQuantities, setLineQuantities] = useState({});
  const [loading, setLoading] = useState(true);
  const [dispensing, setDispensing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadDetails = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await ordonnanceApi.show(id);
      const details = response?.data?.data || null;
      setOrdonnance(details);

      const initialQuantities = (details?.lignes || []).reduce((acc, line) => {
        const total = Number(line.quantite || 0);
        const dispensed = Number(line.quantite_dispensee || 0);
        const remaining = Math.max(0, total - dispensed);
        acc[line.id] = remaining;
        return acc;
      }, {});

      setLineQuantities(initialQuantities);
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Impossible de charger cette ordonnance.');
      setOrdonnance(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetails();
  }, [id]);

  const linesWithRemaining = useMemo(() => {
    return (ordonnance?.lignes || []).map((line) => {
      const total = Number(line.quantite || 0);
      const dispensed = Number(line.quantite_dispensee || 0);
      const remaining = Math.max(0, total - dispensed);

      return {
        ...line,
        total,
        dispensed,
        remaining,
      };
    });
  }, [ordonnance]);

  const hasDispensableLine = linesWithRemaining.some((line) => line.remaining > 0 && line.product_id);

  const handleDispense = async (event) => {
    event.preventDefault();
    setDispensing(true);
    setError('');

    try {
      const lignes = linesWithRemaining
        .filter((line) => line.product_id)
        .map((line) => ({
          ligne_id: Number(line.id),
          quantity: Number(lineQuantities[line.id] || 0),
        }))
        .filter((line) => line.quantity > 0);

      if (lignes.length === 0) {
        throw new Error('Aucune quantite valide a dispenser.');
      }

      const response = await pharmacyApi.dispense({
        ordonnance_id: Number(id),
        lignes,
      });

      setSuccess(response?.data?.message || 'Dispensation enregistree avec succes.');
      await loadDetails();
      setTimeout(() => setSuccess(''), 2200);
    } catch (requestError) {
      setError(requestError?.response?.data?.message || requestError.message || 'Dispensation impossible.');
    } finally {
      setDispensing(false);
    }
  };

  return (
    <RoleLayout
      role="pharmacien"
      title={`Ordonnance #${id}`}
      subtitle="Detail des lignes et dispensation"
    >
      <section className="app-hero rounded-3xl p-6 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-widest text-cyan-100">Detail ordonnance</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">Dispensation des lignes</h2>
        <p className="mt-2 max-w-2xl text-cyan-50">
          Controlez les quantites restantes ligne par ligne avant validation.
        </p>
      </section>

      <div className="flex items-center justify-between gap-2">
        <Link to="/pharmacien/ordonnances" className="app-button-secondary px-3 py-2 text-sm">Retour liste</Link>
        <button className="app-button-secondary px-3 py-2 text-sm" onClick={loadDetails}>Actualiser</button>
      </div>

      {error ? <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p> : null}
      {success ? <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{success}</p> : null}

      {loading ? <p className="text-sm text-slate-500">Chargement...</p> : null}

      {!loading && ordonnance ? (
        <>
          <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <article className="app-stat border-cyan-200 bg-cyan-50 p-4">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">Patient</p>
              <p className="mt-2 text-base font-bold text-slate-950">{ordonnance?.patient?.name || '-'}</p>
            </article>
            <article className="app-stat border-amber-200 bg-amber-50 p-4">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">Statut</p>
              <p className="mt-2 text-base font-bold text-slate-950">{ordonnance.status || '-'}</p>
            </article>
            <article className="app-stat border-indigo-200 bg-indigo-50 p-4">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">Date</p>
              <p className="mt-2 text-base font-bold text-slate-950">{ordonnance.date || '-'}</p>
            </article>
            <article className="app-stat border-emerald-200 bg-emerald-50 p-4">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">Lignes</p>
              <p className="mt-2 text-base font-bold text-slate-950">{linesWithRemaining.length}</p>
            </article>
          </section>

          <section className="app-panel p-5">
            <h3 className="text-lg font-bold text-slate-900">Lignes ordonnance</h3>
            <div className="mt-4 app-table-wrap">
              <table className="app-table text-sm">
                <thead>
                  <tr>
                    <th>Produit</th>
                    <th>Posologie</th>
                    <th>Qte prescrit</th>
                    <th>Qte dispensee</th>
                    <th>Reste</th>
                    <th>Qte a dispenser</th>
                  </tr>
                </thead>
                <tbody>
                  {linesWithRemaining.map((line) => (
                    <tr key={line.id}>
                      <td>{line?.product?.name || line.product_label || '-'}</td>
                      <td>{line.posologie || '-'}</td>
                      <td>{line.total}</td>
                      <td>{line.dispensed}</td>
                      <td>{line.remaining}</td>
                      <td>
                        <input
                          className="app-input max-w-[130px]"
                          type="number"
                          min="0"
                          max={line.remaining}
                          step="0.01"
                          value={lineQuantities[line.id] ?? 0}
                          disabled={!line.product_id || line.remaining <= 0}
                          onChange={(event) =>
                            setLineQuantities((prev) => ({
                              ...prev,
                              [line.id]: event.target.value,
                            }))
                          }
                        />
                      </td>
                    </tr>
                  ))}
                  {linesWithRemaining.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-slate-500">Aucune ligne pour cette ordonnance.</td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </section>

          <section className="app-panel-strong p-5">
            <h3 className="text-lg font-bold text-slate-900">Interface de dispensation</h3>
            <p className="mt-2 text-sm text-slate-600">
              Les lignes sans produit de stock ne sont pas dispensables par l endpoint pharmacie.
            </p>

            <form className="mt-4" onSubmit={handleDispense}>
              <button className="app-button-primary" type="submit" disabled={dispensing || !hasDispensableLine}>
                {dispensing ? 'Validation...' : 'Valider la dispensation'}
              </button>
            </form>
          </section>
        </>
      ) : null}
    </RoleLayout>
  );
};

export default PharmacienOrdonnanceDetails;
