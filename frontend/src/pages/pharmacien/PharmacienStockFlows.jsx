import { useEffect, useState } from 'react';
import RoleLayout from '../../components/RoleLayout';
import { pharmacyApi } from '../../api';

const getListFromResponse = (response) => {
  const payload = response?.data;

  if (Array.isArray(payload)) {
    return payload;
  }

  if (Array.isArray(payload?.data)) {
    return payload.data;
  }

  return [];
};

const initialMovement = {
  product_id: '',
  quantity: '',
  reason: '',
};

const PharmacienStockFlows = () => {
  const [products, setProducts] = useState([]);
  const [soonDays, setSoonDays] = useState(30);
  const [expiredData, setExpiredData] = useState({ expired: [], soon_to_expire: [] });

  const [stockInForm, setStockInForm] = useState(initialMovement);
  const [stockOutForm, setStockOutForm] = useState(initialMovement);

  const [loading, setLoading] = useState(true);
  const [savingIn, setSavingIn] = useState(false);
  const [savingOut, setSavingOut] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');

    try {
      const [productsResponse, expiredResponse] = await Promise.all([
        pharmacyApi.listProducts({ active_only: 1 }),
        pharmacyApi.listExpiredProducts({ soon_days: soonDays }),
      ]);

      setProducts(getListFromResponse(productsResponse));
      setExpiredData({
        expired: expiredResponse?.data?.expired || [],
        soon_to_expire: expiredResponse?.data?.soon_to_expire || [],
      });
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Impossible de charger les donnees de stock.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [soonDays]);

  const submitMovement = async (event, type) => {
    event.preventDefault();
    setError('');

    const form = type === 'in' ? stockInForm : stockOutForm;
    const setSaving = type === 'in' ? setSavingIn : setSavingOut;

    setSaving(true);

    try {
      const payload = {
        product_id: Number(form.product_id),
        quantity: Number(form.quantity),
        reason: form.reason?.trim() || null,
      };

      if (type === 'in') {
        await pharmacyApi.stockIn(payload);
        setStockInForm(initialMovement);
      } else {
        await pharmacyApi.stockOut(payload);
        setStockOutForm(initialMovement);
      }

      setSuccess(type === 'in' ? 'Entree de stock enregistree.' : 'Sortie de stock enregistree.');
      await loadData();
      setTimeout(() => setSuccess(''), 2200);
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Mouvement stock impossible.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <RoleLayout
      role="pharmacien"
      title="Stock pharmacie"
      subtitle="Flux stock in/out et suivi des produits expires"
    >
      <section className="app-hero rounded-3xl p-6 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-widest text-cyan-100">Flux stock</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">Entrees, sorties et expiration</h2>
        <p className="mt-2 max-w-2xl text-cyan-50">
          Les mouvements sont relies aux nouveaux endpoints stock/in, stock/out et products/expired.
        </p>
      </section>

      {error ? <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p> : null}
      {success ? <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{success}</p> : null}

      <section className="grid gap-5 lg:grid-cols-2">
        <article className="app-panel-strong p-5">
          <h3 className="text-lg font-bold text-slate-900">Stock in</h3>
          <form className="mt-4 grid gap-3" onSubmit={(event) => submitMovement(event, 'in')}>
            <select
              className="app-input"
              value={stockInForm.product_id}
              onChange={(event) => setStockInForm((prev) => ({ ...prev, product_id: event.target.value }))}
              required
            >
              <option value="">Selectionner un produit</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.sku} - {product.name} (stock: {product.current_stock})
                </option>
              ))}
            </select>

            <input
              className="app-input"
              type="number"
              min="0.01"
              step="0.01"
              placeholder="Quantite"
              value={stockInForm.quantity}
              onChange={(event) => setStockInForm((prev) => ({ ...prev, quantity: event.target.value }))}
              required
            />

            <input
              className="app-input"
              placeholder="Raison"
              value={stockInForm.reason}
              onChange={(event) => setStockInForm((prev) => ({ ...prev, reason: event.target.value }))}
            />

            <button className="app-button-primary" type="submit" disabled={savingIn}>
              {savingIn ? 'Validation...' : 'Valider stock in'}
            </button>
          </form>
        </article>

        <article className="app-panel-strong p-5">
          <h3 className="text-lg font-bold text-slate-900">Stock out</h3>
          <form className="mt-4 grid gap-3" onSubmit={(event) => submitMovement(event, 'out')}>
            <select
              className="app-input"
              value={stockOutForm.product_id}
              onChange={(event) => setStockOutForm((prev) => ({ ...prev, product_id: event.target.value }))}
              required
            >
              <option value="">Selectionner un produit</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.sku} - {product.name} (stock: {product.current_stock})
                </option>
              ))}
            </select>

            <input
              className="app-input"
              type="number"
              min="0.01"
              step="0.01"
              placeholder="Quantite"
              value={stockOutForm.quantity}
              onChange={(event) => setStockOutForm((prev) => ({ ...prev, quantity: event.target.value }))}
              required
            />

            <input
              className="app-input"
              placeholder="Raison"
              value={stockOutForm.reason}
              onChange={(event) => setStockOutForm((prev) => ({ ...prev, reason: event.target.value }))}
            />

            <button className="app-button-primary" type="submit" disabled={savingOut}>
              {savingOut ? 'Validation...' : 'Valider stock out'}
            </button>
          </form>
        </article>
      </section>

      <section className="app-panel p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-bold text-slate-900">Produits expires / bientot expires</h3>
          <div className="flex items-center gap-2">
            <input
              className="app-input max-w-[130px]"
              type="number"
              min="1"
              max="365"
              value={soonDays}
              onChange={(event) => setSoonDays(Number(event.target.value || 30))}
            />
            <button className="app-button-secondary px-3 py-2 text-sm" onClick={loadData}>Actualiser</button>
          </div>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <article className="rounded-2xl border border-rose-200 bg-rose-50 p-4">
            <h4 className="text-sm font-bold text-rose-900">Expires</h4>
            <div className="mt-3 grid gap-2">
              {expiredData.expired.map((product) => (
                <div key={product.id} className="rounded-xl border border-rose-200 bg-white p-3 text-sm text-rose-900">
                  <p className="font-semibold">{product.name}</p>
                  <p className="text-xs">Lot: {product.batch_number || '-'}</p>
                  <p className="text-xs">Expiration: {product.expiration_date || '-'}</p>
                </div>
              ))}
              {!loading && expiredData.expired.length === 0 ? <p className="text-sm text-rose-700">Aucun produit expire.</p> : null}
            </div>
          </article>

          <article className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <h4 className="text-sm font-bold text-amber-900">Bientot expires (J+{soonDays})</h4>
            <div className="mt-3 grid gap-2">
              {expiredData.soon_to_expire.map((product) => (
                <div key={product.id} className="rounded-xl border border-amber-200 bg-white p-3 text-sm text-amber-900">
                  <p className="font-semibold">{product.name}</p>
                  <p className="text-xs">Lot: {product.batch_number || '-'}</p>
                  <p className="text-xs">Expiration: {product.expiration_date || '-'}</p>
                </div>
              ))}
              {!loading && expiredData.soon_to_expire.length === 0 ? (
                <p className="text-sm text-amber-700">Aucun produit proche expiration.</p>
              ) : null}
            </div>
          </article>
        </div>
      </section>

      <section className="app-panel p-5">
        <h3 className="text-lg font-bold text-slate-900">Catalogue pharmacie</h3>
        <div className="mt-4 app-table-wrap">
          <table className="app-table text-sm">
            <thead>
              <tr>
                <th>SKU</th>
                <th>Produit</th>
                <th>Lot</th>
                <th>Expiration</th>
                <th>Stock</th>
                <th>Min</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id}>
                  <td>{product.sku}</td>
                  <td>{product.name}</td>
                  <td>{product.batch_number || '-'}</td>
                  <td>{product.expiration_date || '-'}</td>
                  <td>{product.current_stock}</td>
                  <td>{product.min_stock}</td>
                </tr>
              ))}
              {!loading && products.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-slate-500">Aucun produit trouve.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </RoleLayout>
  );
};

export default PharmacienStockFlows;
