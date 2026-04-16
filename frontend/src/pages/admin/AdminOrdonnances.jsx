import { useEffect, useMemo, useState } from 'react';
import RoleLayout from '../../components/RoleLayout';
import { ordonnanceApi, patientApi, pharmacyApi } from '../../api';

const emptyLine = {
  produit_id: '',
  produit_label: '',
  posologie: '',
  quantite: '',
  duree: '',
  instructions: '',
};

const getListFromResponse = (response) => {
  const payload = response?.data;

  if (Array.isArray(payload)) {
    return payload;
  }

  if (Array.isArray(payload?.data)) {
    return payload.data;
  }

  if (Array.isArray(payload?.data?.data)) {
    return payload.data.data;
  }

  return [];
};

const AdminOrdonnances = () => {
  const [ordonnances, setOrdonnances] = useState([]);
  const [patients, setPatients] = useState([]);
  const [products, setProducts] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [selectedOrdonnance, setSelectedOrdonnance] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [form, setForm] = useState({
    patient_id: '',
    consultation_id: '',
    date: '',
    details: '',
    lignes: [{ ...emptyLine }],
  });

  const loadOrdonnances = async () => {
    const response = await ordonnanceApi.list({ per_page: 50 });
    const items = getListFromResponse(response);
    setOrdonnances(items);

    if (!selectedId && items.length > 0) {
      setSelectedId(items[0].id);
    }
  };

  const loadReferences = async () => {
    const [patientsResponse, productsResponse] = await Promise.all([
      patientApi.list({ per_page: 100 }),
      pharmacyApi.listProducts({ active_only: 1 }),
    ]);

    setPatients(getListFromResponse(patientsResponse));
    setProducts(getListFromResponse(productsResponse));
  };

  const loadAll = async () => {
    setLoading(true);
    setError('');

    try {
      await Promise.all([loadOrdonnances(), loadReferences()]);
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Impossible de charger les ordonnances.');
    } finally {
      setLoading(false);
    }
  };

  const loadOrdonnanceDetails = async (id) => {
    if (!id) {
      setSelectedOrdonnance(null);
      return;
    }

    setDetailLoading(true);

    try {
      const response = await ordonnanceApi.show(id);
      setSelectedOrdonnance(response?.data?.data || null);
    } catch (requestError) {
      setSelectedOrdonnance(null);
      setError(requestError?.response?.data?.message || 'Impossible de charger le detail de l ordonnance.');
    } finally {
      setDetailLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    if (selectedId) {
      loadOrdonnanceDetails(selectedId);
    }
  }, [selectedId]);

  const statusCounts = useMemo(() => {
    return ordonnances.reduce(
      (acc, item) => {
        const key = item.status || 'pending';
        acc[key] = (acc[key] || 0) + 1;
        return acc;
      },
      { pending: 0, partially_dispensed: 0, dispensed: 0 }
    );
  }, [ordonnances]);

  const updateLine = (index, key, value) => {
    setForm((prev) => {
      const nextLines = prev.lignes.map((line, lineIndex) => {
        if (lineIndex !== index) {
          return line;
        }

        return {
          ...line,
          [key]: value,
        };
      });

      return {
        ...prev,
        lignes: nextLines,
      };
    });
  };

  const addLine = () => {
    setForm((prev) => ({
      ...prev,
      lignes: [...prev.lignes, { ...emptyLine }],
    }));
  };

  const removeLine = (index) => {
    setForm((prev) => {
      const nextLines = prev.lignes.filter((_, lineIndex) => lineIndex !== index);
      return {
        ...prev,
        lignes: nextLines.length > 0 ? nextLines : [{ ...emptyLine }],
      };
    });
  };

  const createOrdonnance = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');

    try {
      const lignes = form.lignes
        .map((line) => ({
          produit_id: line.produit_id ? Number(line.produit_id) : null,
          produit_label: line.produit_label?.trim() || null,
          posologie: line.posologie?.trim() || null,
          quantite: line.quantite === '' ? null : Number(line.quantite),
          duree: line.duree?.trim() || null,
          instructions: line.instructions?.trim() || null,
        }))
        .filter((line) => (line.produit_id || line.produit_label) && line.quantite && line.quantite > 0);

      if (lignes.length === 0) {
        throw new Error('Ajoutez au moins une ligne valide avec produit et quantite.');
      }

      await ordonnanceApi.create({
        patient_id: Number(form.patient_id),
        consultation_id: form.consultation_id ? Number(form.consultation_id) : null,
        date: form.date || null,
        details: form.details?.trim() || null,
        lignes,
      });

      setSuccess('Ordonnance creee avec succes.');
      setForm({
        patient_id: '',
        consultation_id: '',
        date: '',
        details: '',
        lignes: [{ ...emptyLine }],
      });

      await loadOrdonnances();
      setTimeout(() => setSuccess(''), 2200);
    } catch (requestError) {
      setError(requestError?.response?.data?.message || requestError.message || 'Creation ordonnance impossible.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <RoleLayout
      role="admin"
      title="Ordonnances"
      subtitle="Creation et suivi des ordonnances avec lignes de dispensation"
    >
      <section className="app-hero rounded-3xl p-6 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-widest text-cyan-100">Workflow ordonnance</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">Suivi prescription et dispensation</h2>
        <p className="mt-2 max-w-2xl text-cyan-50">
          Visualisez les statuts, consultez les lignes et creez de nouvelles ordonnances au format backend actuel.
        </p>
      </section>

      {error ? <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p> : null}
      {success ? <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{success}</p> : null}

      <section className="grid gap-4 md:grid-cols-3">
        <article className="app-stat border-cyan-200 bg-cyan-50 p-4">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">En attente</p>
          <p className="mt-2 text-2xl font-bold text-slate-950">{statusCounts.pending || 0}</p>
        </article>
        <article className="app-stat border-amber-200 bg-amber-50 p-4">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">Partielles</p>
          <p className="mt-2 text-2xl font-bold text-slate-950">{statusCounts.partially_dispensed || 0}</p>
        </article>
        <article className="app-stat border-emerald-200 bg-emerald-50 p-4">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">Dispensees</p>
          <p className="mt-2 text-2xl font-bold text-slate-950">{statusCounts.dispensed || 0}</p>
        </article>
      </section>

      <section className="grid gap-5 lg:grid-cols-[1.05fr,0.95fr]">
        <article className="app-panel p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-lg font-bold text-slate-900">Liste ordonnances</h3>
            <button className="app-button-secondary px-3 py-2 text-sm" onClick={loadAll}>Actualiser</button>
          </div>

          <div className="mt-4 app-table-wrap">
            <table className="app-table text-sm">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Patient</th>
                  <th>Date</th>
                  <th>Statut</th>
                  <th>Lignes</th>
                </tr>
              </thead>
              <tbody>
                {ordonnances.map((ordonnance) => (
                  <tr
                    key={ordonnance.id}
                    onClick={() => setSelectedId(ordonnance.id)}
                    className={selectedId === ordonnance.id ? 'bg-cyan-50 cursor-pointer' : 'cursor-pointer'}
                  >
                    <td>#{ordonnance.id}</td>
                    <td>{ordonnance?.patient?.name || '-'}</td>
                    <td>{ordonnance.date || '-'}</td>
                    <td>{ordonnance.status || '-'}</td>
                    <td>{Array.isArray(ordonnance.lignes) ? ordonnance.lignes.length : 0}</td>
                  </tr>
                ))}
                {!loading && ordonnances.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-slate-500">Aucune ordonnance disponible.</td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>

          <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <h4 className="text-base font-bold text-slate-900">Detail ordonnance</h4>
            {detailLoading ? <p className="mt-3 text-sm text-slate-500">Chargement du detail...</p> : null}

            {!detailLoading && selectedOrdonnance ? (
              <div className="mt-3 space-y-3 text-sm text-slate-700">
                <p>
                  <span className="font-semibold">Patient:</span> {selectedOrdonnance?.patient?.name || '-'}
                </p>
                <p>
                  <span className="font-semibold">Statut:</span> {selectedOrdonnance.status || '-'}
                </p>
                <p>
                  <span className="font-semibold">Details:</span> {selectedOrdonnance.details || '-'}
                </p>

                <div className="app-table-wrap">
                  <table className="app-table text-xs">
                    <thead>
                      <tr>
                        <th>Produit</th>
                        <th>Posologie</th>
                        <th>Qte</th>
                        <th>Dispensee</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(selectedOrdonnance.lignes || []).map((line) => (
                        <tr key={line.id}>
                          <td>{line?.product?.name || line.product_label || '-'}</td>
                          <td>{line.posologie || '-'}</td>
                          <td>{line.quantite ?? '-'}</td>
                          <td>{line.quantite_dispensee ?? 0}</td>
                        </tr>
                      ))}
                      {(selectedOrdonnance.lignes || []).length === 0 ? (
                        <tr>
                          <td colSpan={4} className="text-slate-500">Aucune ligne.</td>
                        </tr>
                      ) : null}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}
          </div>
        </article>

        <article className="app-panel-strong p-5">
          <h3 className="text-lg font-bold text-slate-900">Nouvelle ordonnance</h3>

          <form className="mt-4 grid gap-3" onSubmit={createOrdonnance}>
            <select
              className="app-input"
              value={form.patient_id}
              onChange={(event) => setForm((prev) => ({ ...prev, patient_id: event.target.value }))}
              required
            >
              <option value="">Selectionner un patient</option>
              {patients.map((patient) => (
                <option key={patient.id} value={patient.id}>
                  {patient.name} ({patient.email})
                </option>
              ))}
            </select>

            <div className="grid gap-3 sm:grid-cols-2">
              <input
                className="app-input"
                type="number"
                min="1"
                placeholder="Consultation ID (optionnel)"
                value={form.consultation_id}
                onChange={(event) => setForm((prev) => ({ ...prev, consultation_id: event.target.value }))}
              />
              <input
                className="app-input"
                type="date"
                value={form.date}
                onChange={(event) => setForm((prev) => ({ ...prev, date: event.target.value }))}
              />
            </div>

            <textarea
              className="app-textarea"
              placeholder="Details ordonnance"
              value={form.details}
              onChange={(event) => setForm((prev) => ({ ...prev, details: event.target.value }))}
            />

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-800">Lignes ordonnance</p>
                <button type="button" className="app-button-secondary px-3 py-2 text-xs" onClick={addLine}>
                  Ajouter ligne
                </button>
              </div>

              <div className="space-y-3">
                {form.lignes.map((line, index) => (
                  <div key={`line-${index}`} className="grid gap-2 rounded-xl border border-slate-200 bg-white p-3">
                    <div className="grid gap-2 sm:grid-cols-2">
                      <select
                        className="app-input"
                        value={line.produit_id}
                        onChange={(event) => updateLine(index, 'produit_id', event.target.value)}
                      >
                        <option value="">Produit stock (optionnel)</option>
                        {products.map((product) => (
                          <option key={product.id} value={product.id}>
                            {product.sku} - {product.name}
                          </option>
                        ))}
                      </select>
                      <input
                        className="app-input"
                        placeholder="Produit libre"
                        value={line.produit_label}
                        onChange={(event) => updateLine(index, 'produit_label', event.target.value)}
                      />
                    </div>

                    <div className="grid gap-2 sm:grid-cols-3">
                      <input
                        className="app-input"
                        placeholder="Posologie"
                        value={line.posologie}
                        onChange={(event) => updateLine(index, 'posologie', event.target.value)}
                      />
                      <input
                        className="app-input"
                        type="number"
                        min="0.01"
                        step="0.01"
                        placeholder="Quantite"
                        value={line.quantite}
                        onChange={(event) => updateLine(index, 'quantite', event.target.value)}
                      />
                      <input
                        className="app-input"
                        placeholder="Duree"
                        value={line.duree}
                        onChange={(event) => updateLine(index, 'duree', event.target.value)}
                      />
                    </div>

                    <textarea
                      className="app-textarea"
                      placeholder="Instructions"
                      value={line.instructions}
                      onChange={(event) => updateLine(index, 'instructions', event.target.value)}
                    />

                    <div className="flex justify-end">
                      <button
                        type="button"
                        className="app-button-secondary px-3 py-2 text-xs"
                        onClick={() => removeLine(index)}
                      >
                        Supprimer ligne
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <button className="app-button-primary" type="submit" disabled={saving}>
              {saving ? 'Creation...' : 'Creer ordonnance'}
            </button>
          </form>
        </article>
      </section>
    </RoleLayout>
  );
};

export default AdminOrdonnances;
