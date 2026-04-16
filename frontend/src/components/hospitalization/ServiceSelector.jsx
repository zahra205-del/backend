import { useEffect, useState } from 'react';
import { hospitalizationApi } from '../../api';

const ServiceSelector = ({ value, onChange, disabled = false }) => {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError('');

      try {
        const response = await hospitalizationApi.listServices();
        setServices(response?.data?.data || []);
      } catch {
        setError('Impossible de charger les services');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  return (
    <div className="grid gap-2">
      <label className="text-sm font-semibold text-slate-800">Service</label>
      <select
        className="app-select"
        value={value || ''}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled || loading}
      >
        <option value="">Selectionner un service</option>
        {services.map((service) => (
          <option key={service.id} value={service.id}>
            {service.name} ({service.available_beds_count ?? 0} lits libres)
          </option>
        ))}
      </select>
      {error ? <p className="text-xs text-rose-600">{error}</p> : null}
    </div>
  );
};

export default ServiceSelector;
