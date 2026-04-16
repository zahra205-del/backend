import { useEffect, useMemo, useState } from 'react';
import RoleLayout from '../../components/RoleLayout';
import { pharmacyApi } from '../../api';

const initialProductForm = {
  sku: '',
  name: '',
  category: '',
  unit: 'boite',
  description: '',
  batch_number: '',
  expiration_date: '',
  current_stock: 0,
  min_stock: 5,
  max_stock: '',
};

const initialMovementForm = {
  product_id: '',
  movement_type: 'in',
  quantity: 1,
  quantity_change: '',
  reason: '',
};

const AdminPharmacyStock = () => {
  const [products, setProducts] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [movements, setMovements] = useState([]);

  const [productForm, setProductForm] = useState(initialProductForm);
  const [movementForm, setMovementForm] = useState(initialMovementForm);

  const [loading, setLoading] = useState(true);
  const [savingProduct, setSavingProduct] = useState(false);
  const [savingMovement, setSavingMovement] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');

    try {
      const [productsResponse, alertsResponse, movementsResponse] = await Promise.all([
        pharmacyApi.listProducts(),
        pharmacyApi.listLowStockAlerts(),
        pharmacyApi.listMovements({ per_page: 20 }),
      ]);

      setProducts(productsResponse?.data?.data || []);
      setAlerts(alertsResponse?.data?.data || []);
      setMovements(movementsResponse?.data?.data || []);
    } catch {
      setError('Impossible de charger les donnees pharmacie.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const categories = useMemo(() => {
    const values = products
      .map((item) => (item.category || '').trim())
      .filter(Boolean);

    return Array.from(new Set(values));
  }, [products]);

  const createProduct = async (event) => {
    event.preventDefault();
    setSavingProduct(true);
    setError('');

    try {
      await pharmacyApi.createProduct({
        ...productForm,
        batch_number: productForm.batch_number || null,
        expiration_date: productForm.expiration_date || null,
        current_stock: Number(productForm.current_stock || 0),
        min_stock: Number(productForm.min_stock || 0),
        max_stock: productForm.max_stock === '' ? null : Number(productForm.max_stock),
      });

      setProductForm(initialProductForm);
      setSuccess('Produit pharmacie cree avec succes.');
      await loadData();
      setTimeout(() => setSuccess(''), 1500);
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Creation du produit impossible.');
    } finally {
      setSavingProduct(false);
    }
  };

  const registerMovement = async (event) => {
    event.preventDefault();
    setSavingMovement(true);
    setError('');

    try {
      const payload = {
        product_id: Number(movementForm.product_id),
        movement_type: movementForm.movement_type,
        reason: movementForm.reason || null,
      };

      if (movementForm.movement_type === 'adjustment') {
        payload.quantity_change = Number(movementForm.quantity_change || 0);
      } else {
        payload.quantity = Number(movementForm.quantity || 0);
      }

      await pharmacyApi.createMovement(payload);

      setMovementForm(initialMovementForm);
      setSuccess('Mouvement enregistre avec succes.');
      await loadData();
      setTimeout(() => setSuccess(''), 1500);
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Enregistrement du mouvement impossible.');
    } finally {
      setSavingMovement(false);
    }
  };

  return (
    <RoleLayout
      role="admin"
      title="Pharmacie et Stock"
      subtitle="Gestion des produits, mouvements et alertes de rupture"
    >
      <section className="app-hero rounded-3xl p-6 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-widest text-cyan-100">Module pharmacie</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">Stock medicaments en temps reel</h2>
        <p className="mt-2 max-w-2xl text-cyan-50">
          Ajoutez des produits, enregistrez les entrees/sorties et surveillez les niveaux critiques.
        </p>
      </section>

      {error ? <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p> : null}
      {success ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{success}</p>
      ) : null}

      <section className="grid gap-5 lg:grid-cols-2">
        <article className="app-panel-strong p-5">
          <h3 className="text-xl font-bold text-slate-900">Nouveau produit</h3>

          <form className="mt-4 grid gap-3" onSubmit={createProduct}>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                className="app-input"
                placeholder="SKU"
                value={productForm.sku}
                onChange={(event) => setProductForm((prev) => ({ ...prev, sku: event.target.value }))}
                required
              />
              <input
                className="app-input"
                placeholder="Nom produit"
                value={productForm.name}
                onChange={(event) => setProductForm((prev) => ({ ...prev, name: event.target.value }))}
                required
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <input
                className="app-input"
                placeholder="Categorie"
                list="pharmacy-categories"
                value={productForm.category}
                onChange={(event) => setProductForm((prev) => ({ ...prev, category: event.target.value }))}
              />
              <datalist id="pharmacy-categories">
                {categories.map((category) => (
                  <option key={category} value={category} />
                ))}
              </datalist>

              <input
                className="app-input"
                placeholder="Unite"
                value={productForm.unit}
                onChange={(event) => setProductForm((prev) => ({ ...prev, unit: event.target.value }))}
                required
              />
              <input
                className="app-input"
                type="number"
                min="0"
                step="0.01"
                placeholder="Stock initial"
                value={productForm.current_stock}
                onChange={(event) => setProductForm((prev) => ({ ...prev, current_stock: event.target.value }))}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <input
                className="app-input"
                placeholder="Numero de lot"
                value={productForm.batch_number}
                onChange={(event) => setProductForm((prev) => ({ ...prev, batch_number: event.target.value }))}
              />
              <input
                className="app-input"
                type="date"
                value={productForm.expiration_date}
                onChange={(event) => setProductForm((prev) => ({ ...prev, expiration_date: event.target.value }))}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <input
                className="app-input"
                type="number"
                min="0"
                step="0.01"
                placeholder="Stock minimum"
                value={productForm.min_stock}
                onChange={(event) => setProductForm((prev) => ({ ...prev, min_stock: event.target.value }))}
                required
              />
              <input
                className="app-input"
                type="number"
                min="0"
                step="0.01"
                placeholder="Stock maximum"
                value={productForm.max_stock}
                onChange={(event) => setProductForm((prev) => ({ ...prev, max_stock: event.target.value }))}
              />
            </div>

            <textarea
              className="app-textarea"
              placeholder="Description"
              value={productForm.description}
              onChange={(event) => setProductForm((prev) => ({ ...prev, description: event.target.value }))}
            />

            <button className="app-button-primary" type="submit" disabled={savingProduct}>
              {savingProduct ? 'Creation...' : 'Creer le produit'}
            </button>
          </form>
        </article>

        <article className="app-panel-strong p-5">
          <h3 className="text-xl font-bold text-slate-900">Enregistrer un mouvement</h3>

          <form className="mt-4 grid gap-3" onSubmit={registerMovement}>
            <select
              className="app-input"
              value={movementForm.product_id}
              onChange={(event) => setMovementForm((prev) => ({ ...prev, product_id: event.target.value }))}
              required
            >
              <option value="">Selectionner un produit</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.sku} - {product.name}
                </option>
              ))}
            </select>

            <select
              className="app-input"
              value={movementForm.movement_type}
              onChange={(event) =>
                setMovementForm((prev) => ({
                  ...prev,
                  movement_type: event.target.value,
                }))
              }
              required
            >
              <option value="in">Entree</option>
              <option value="out">Sortie</option>
              <option value="adjustment">Ajustement</option>
            </select>

            {movementForm.movement_type === 'adjustment' ? (
              <input
                className="app-input"
                type="number"
                step="0.01"
                placeholder="Variation (+/-)"
                value={movementForm.quantity_change}
                onChange={(event) => setMovementForm((prev) => ({ ...prev, quantity_change: event.target.value }))}
                required
              />
            ) : (
              <input
                className="app-input"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="Quantite"
                value={movementForm.quantity}
                onChange={(event) => setMovementForm((prev) => ({ ...prev, quantity: event.target.value }))}
                required
              />
            )}

            <input
              className="app-input"
              placeholder="Raison (optionnel)"
              value={movementForm.reason}
              onChange={(event) => setMovementForm((prev) => ({ ...prev, reason: event.target.value }))}
            />

            <button className="app-button-primary" type="submit" disabled={savingMovement}>
              {savingMovement ? 'Enregistrement...' : 'Valider mouvement'}
            </button>
          </form>
        </article>
      </section>

      <section className="grid gap-5 lg:grid-cols-[0.95fr,1.05fr]">
        <article className="app-panel p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-lg font-bold text-slate-900">Alertes stock bas</h3>
            <button className="app-button-secondary px-3 py-2 text-sm" onClick={loadData}>Actualiser</button>
          </div>

          {loading ? <p className="mt-4 text-sm text-slate-500">Chargement...</p> : null}

          <div className="mt-4 grid gap-3">
            {alerts.map((alert) => (
              <div key={alert.product_id} className="rounded-2xl border border-amber-200 bg-amber-50 p-3">
                <p className="text-sm font-bold text-amber-900">{alert.name}</p>
                <p className="text-xs text-amber-800">SKU: {alert.sku}</p>
                <p className="mt-1 text-xs text-amber-800">
                  Stock: {alert.current_stock} {alert.unit} | Min: {alert.min_stock} {alert.unit}
                </p>
              </div>
            ))}
            {!loading && !alerts.length ? <p className="text-sm text-slate-500">Aucune alerte active.</p> : null}
          </div>
        </article>

        <article className="app-panel p-5">
          <h3 className="text-lg font-bold text-slate-900">Historique des mouvements</h3>
          <div className="mt-4 app-table-wrap">
            <table className="app-table text-sm">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Produit</th>
                  <th>Type</th>
                  <th>Variation</th>
                  <th>Avant</th>
                  <th>Apres</th>
                </tr>
              </thead>
              <tbody>
                {movements.map((movement) => (
                  <tr key={movement.id}>
                    <td>{new Date(movement.created_at).toLocaleString()}</td>
                    <td>{movement?.product?.name || '-'}</td>
                    <td>{movement.movement_type}</td>
                    <td>{movement.quantity_change}</td>
                    <td>{movement.stock_before}</td>
                    <td>{movement.stock_after}</td>
                  </tr>
                ))}
                {!loading && !movements.length ? (
                  <tr>
                    <td colSpan={6} className="text-slate-500">Aucun mouvement enregistre.</td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </article>
      </section>

      <section className="app-panel p-5">
        <h3 className="text-lg font-bold text-slate-900">Catalogue produits</h3>
        <div className="mt-4 app-table-wrap">
          <table className="app-table text-sm">
            <thead>
              <tr>
                <th>SKU</th>
                <th>Nom</th>
                <th>Categorie</th>
                <th>Unite</th>
                <th>Lot</th>
                <th>Expiration</th>
                <th>Stock actuel</th>
                <th>Seuil min</th>
                <th>Etat</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id}>
                  <td>{product.sku}</td>
                  <td>{product.name}</td>
                  <td>{product.category || '-'}</td>
                  <td>{product.unit}</td>
                  <td>{product.batch_number || '-'}</td>
                  <td>{product.expiration_date || '-'}</td>
                  <td>{product.current_stock}</td>
                  <td>{product.min_stock}</td>
                  <td>
                    <span className={product.is_low_stock ? 'text-amber-700 font-semibold' : 'text-emerald-700 font-semibold'}>
                      {product.is_low_stock ? 'Stock bas' : 'OK'}
                    </span>
                  </td>
                </tr>
              ))}
              {!loading && !products.length ? (
                <tr>
                  <td colSpan={9} className="text-slate-500">Aucun produit enregistre.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </RoleLayout>
  );
};

export default AdminPharmacyStock;
