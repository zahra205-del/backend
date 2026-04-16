import { useEffect, useState } from 'react';
import { hospitalizationApi } from '../../api';

const BedSelector = ({ roomId, value, onChange, disabled = false }) => {
  const [beds, setBeds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!roomId) {
      setBeds([]);
      return;
    }

    const load = async () => {
      setLoading(true);
      setError('');

      try {
        const response = await hospitalizationApi.listAvailableBedsByRoom(roomId);
        setBeds(response?.data?.data || []);
      } catch {
        setError('Impossible de charger les lits disponibles');
        setBeds([]);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [roomId]);

  return (
    <div className="grid gap-2">
      <label className="text-sm font-semibold text-slate-800">Lit</label>
      <select
        className="app-select"
        value={value || ''}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled || !roomId || loading}
      >
        <option value="">Selectionner un lit</option>
        {beds.map((bed) => (
          <option key={bed.id} value={bed.id}>
            {bed.full_identifier}
          </option>
        ))}
      </select>
      {error ? <p className="text-xs text-rose-600">{error}</p> : null}
    </div>
  );
};

export default BedSelector;
