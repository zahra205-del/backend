/* eslint-disable react/prop-types */
import { useEffect, useState } from 'react';
import { hospitalizationApi } from '../../api';

const RoomSelector = ({ serviceId, value, onChange, disabled = false, onRoomsLoaded, onLoadingChange }) => {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!serviceId) {
      setRooms([]);
      onRoomsLoaded?.([]);
      onLoadingChange?.(false);
      return;
    }

    const load = async () => {
      setLoading(true);
      onLoadingChange?.(true);
      setError('');

      try {
        const response = await hospitalizationApi.listRoomsByService(serviceId);
        const nextRooms = response?.data?.data || [];
        setRooms(nextRooms);
        onRoomsLoaded?.(nextRooms);
      } catch {
        setError('Impossible de charger les chambres');
        setRooms([]);
        onRoomsLoaded?.([]);
      } finally {
        setLoading(false);
        onLoadingChange?.(false);
      }
    };

    load();
  }, [serviceId, onLoadingChange, onRoomsLoaded]);

  return (
    <div className="grid gap-2">
      <label htmlFor="nurse-room-selector" className="text-sm font-semibold text-slate-800">Chambre</label>
      <select
        id="nurse-room-selector"
        className="app-select"
        value={value || ''}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled || !serviceId || loading}
      >
        <option value="">Selectionner une chambre</option>
        {rooms.map((room) => (
          <option key={room.id} value={room.id}>
            {room.room_number} - Etage {room.floor} ({room.available_beds ?? 0} lits libres)
          </option>
        ))}
      </select>
      {loading ? <p className="text-xs text-slate-500">Chargement des chambres...</p> : null}
      {error ? <p className="text-xs text-rose-600">{error}</p> : null}
    </div>
  );
};

export default RoomSelector;
