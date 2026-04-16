/* eslint-disable react/prop-types */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import RoleLayout from '../../components/RoleLayout';
import ServiceSelector from '../../components/hospitalization/ServiceSelector';
import OccupancyGrid from '../../components/hospitalization/OccupancyGrid';
import { hospitalizationApi } from '../../api';
import useDataSync from '../../hooks/useDataSync';

const statusFilters = [
  { value: 'all', label: 'Tous' },
  { value: 'occupied', label: 'Occupes' },
  { value: 'available', label: 'Disponibles' },
  { value: 'reserved', label: 'Reserves' },
  { value: 'maintenance', label: 'Maintenance' },
];

const skeletonKeys = ['one', 'two', 'three', 'four', 'five', 'six'];

const ServiceStatsCards = ({ stats }) => (
  <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
    <article className="app-stat p-4"><p className="text-xs font-bold uppercase text-slate-500">Total lits</p><p className="mt-2 text-2xl font-bold text-slate-900">{stats.total}</p></article>
    <article className="app-stat p-4"><p className="text-xs font-bold uppercase text-slate-500">Occupes</p><p className="mt-2 text-2xl font-bold text-rose-700">{stats.occupied}</p></article>
    <article className="app-stat p-4"><p className="text-xs font-bold uppercase text-slate-500">Disponibles</p><p className="mt-2 text-2xl font-bold text-emerald-700">{stats.available}</p></article>
    <article className="app-stat p-4"><p className="text-xs font-bold uppercase text-slate-500">Chambres</p><p className="mt-2 text-2xl font-bold text-cyan-700">{stats.rooms}</p></article>
    <article className="app-stat p-4"><p className="text-xs font-bold uppercase text-slate-500">Taux occupation</p><p className="mt-2 text-2xl font-bold text-cyan-700">{stats.occupancy}%</p></article>
  </section>
);

const StatusFilterBar = ({ statusFilter, onChange }) => (
  <div className="flex flex-wrap gap-2">
    {statusFilters.map((filter) => (
      <button
        key={filter.value}
        type="button"
        onClick={() => onChange(filter.value)}
        className={`rounded-full px-4 py-2 text-sm font-semibold transition ${statusFilter === filter.value ? 'bg-cyan-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
      >
        {filter.label}
      </button>
    ))}
  </div>
);

const BedsLoadingGrid = () => (
  <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
    {skeletonKeys.map((key) => (
      <article key={key} className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
        <div className="h-4 w-28 rounded-full bg-slate-200" />
        <div className="mt-3 h-3 w-20 rounded-full bg-slate-200" />
        <div className="mt-2 h-3 w-24 rounded-full bg-slate-200" />
        <div className="mt-4 h-10 rounded-2xl bg-slate-200" />
      </article>
    ))}
  </div>
);

const RoomsGrid = ({ rooms, summary, serviceId, navigate }) => (
  rooms.length ? (
    <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      {rooms.map((room) => {
        const occupiedBeds = room.occupied_beds_count ?? room.occupiedBedsCount ?? null;
        const totalBeds = room.beds_count ?? room.total_beds ?? room.totalBeds ?? null;
        const occupancyRate = room.occupancy_rate ?? room.occupancyRate ?? null;

        return (
          <article key={room.id} className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-lg font-semibold text-slate-950">Chambre {room.number || room.room_number || room.name || room.code || room.id}</p>
                <p className="mt-1 text-sm text-slate-500">{room.service_name || summary?.service_name || 'Service hospitalier'}</p>
              </div>
              {occupancyRate === null ? null : (
                <span className="rounded-full bg-cyan-50 px-3 py-1 text-xs font-semibold text-cyan-700">
                  {occupancyRate}%
                </span>
              )}
            </div>

            <div className="mt-4 grid gap-2 text-sm text-slate-600 sm:grid-cols-2">
              <p><span className="font-semibold text-slate-800">Lits:</span> {totalBeds ?? '-'}</p>
              <p><span className="font-semibold text-slate-800">Occupes:</span> {occupiedBeds ?? '-'}</p>
            </div>

            <button
              type="button"
              onClick={() => navigate(`/infirmiere/rooms?service_id=${serviceId}&room_id=${room.id}`)}
              className="mt-4 inline-flex rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700"
            >
              Ouvrir la chambre
            </button>
          </article>
        );
      })}
    </div>
  ) : (
    <div className="mt-4 rounded-3xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
      Aucune chambre associee a ce service.
    </div>
  )
);

const ServiceEmptyState = () => (
  <section className="app-panel-strong p-8 text-center">
    <p className="text-lg font-semibold text-slate-900">Selectionnez un service pour afficher l'occupation.</p>
    <p className="mt-2 text-sm text-slate-500">La vue service montre les lits, les chambres et l'etat global du service en temps reel.</p>
  </section>
);

const NurseServiceDashboard = () => {
  const navigate = useNavigate();
  const [serviceId, setServiceId] = useState('');
  const [beds, setBeds] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    if (!serviceId) {
      setBeds([]);
      setRooms([]);
      setSummary(null);
      return;
    }

    const loadBeds = async () => {
      setLoading(true);
      setError('');

      try {
        const [occupancyResponse, bedsResponse, roomsResponse] = await Promise.all([
          hospitalizationApi.getServiceOccupancy(serviceId),
          hospitalizationApi.listBeds({ service_id: serviceId }),
          hospitalizationApi.listRoomsByService(serviceId),
        ]);

        setSummary(occupancyResponse?.data || null);
        setBeds(bedsResponse?.data?.data || []);
        setRooms(roomsResponse?.data?.data || []);
      } catch {
        setError('Impossible de charger les lits du service.');
        setBeds([]);
        setRooms([]);
        setSummary(null);
      } finally {
        setLoading(false);
      }
    };

    loadBeds();
  }, [serviceId]);

  useDataSync(
    async () => {
      if (!serviceId) {
        return;
      }

      const [occupancyResponse, bedsResponse, roomsResponse] = await Promise.all([
        hospitalizationApi.getServiceOccupancy(serviceId),
        hospitalizationApi.listBeds({ service_id: serviceId }),
        hospitalizationApi.listRoomsByService(serviceId),
      ]);

      setSummary(occupancyResponse?.data || null);
      setBeds(bedsResponse?.data?.data || []);
      setRooms(roomsResponse?.data?.data || []);
    },
    { deps: [serviceId], enabled: Boolean(serviceId), intervalMs: 15000 },
  );

  const stats = useMemo(() => {
    const total = summary?.total_beds ?? beds.length;
    const occupied = summary?.occupied_beds ?? beds.filter((bed) => bed.status === 'occupied').length;
    const available = summary?.available_beds ?? beds.filter((bed) => bed.status === 'available').length;

    return {
      total,
      occupied,
      available,
      rooms: rooms.length,
      occupancy: summary?.occupancy_rate ?? (total ? Math.round((occupied / total) * 100) : 0),
    };
  }, [beds, rooms.length, summary]);

  const filteredBeds = useMemo(() => {
    if (statusFilter === 'all') {
      return beds;
    }

    return beds.filter((bed) => bed.status === statusFilter);
  }, [beds, statusFilter]);

  let bedsContent = null;
  if (loading) {
    bedsContent = <BedsLoadingGrid />;
  } else if (filteredBeds.length > 0) {
    bedsContent = (
      <div className="mt-5">
        <OccupancyGrid beds={filteredBeds} />
      </div>
    );
  } else {
    bedsContent = (
      <div className="mt-5 rounded-3xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center">
        <p className="text-sm font-semibold text-slate-700">Aucun lit ne correspond a ce filtre.</p>
        <p className="mt-1 text-sm text-slate-500">Essayez un autre statut ou verifiez la configuration du service.</p>
      </div>
    );
  }

  let mainContent = <ServiceEmptyState />;
  if (serviceId) {
    mainContent = (
      <>
        <ServiceStatsCards stats={stats} />

        <section className="app-panel-strong p-5">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
            <div>
              <h3 className="text-xl font-bold text-slate-950">Occupation des lits</h3>
              <p className="mt-1 text-sm text-slate-500">Vue filtree par statut avec acces rapide aux chambres du service.</p>
            </div>
            <StatusFilterBar statusFilter={statusFilter} onChange={setStatusFilter} />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-slate-500">
            <span>{filteredBeds.length} lit{filteredBeds.length > 1 ? 's' : ''} affich{filteredBeds.length > 1 ? 'es' : 'e'}</span>
            <span className="text-slate-300">•</span>
            <span>{rooms.length} chambre{rooms.length > 1 ? 's' : ''} dans ce service</span>
            <button className="app-button-secondary px-4 py-2 text-sm" onClick={() => navigate(`/infirmiere/rooms?service_id=${serviceId}`)}>
              Voir detail chambres
            </button>
          </div>

          {bedsContent}
        </section>

        <section className="app-panel-strong p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-xl font-bold text-slate-950">Chambres du service</h3>
              <p className="mt-1 text-sm text-slate-500">Acces rapide a la vue detaillee chambre par chambre.</p>
            </div>
          </div>

          <RoomsGrid rooms={rooms} summary={summary} serviceId={serviceId} navigate={navigate} />
        </section>
      </>
    );
  }

  return (
    <RoleLayout
      role="infirmiere"
      title="Dashboard service infirmier"
      subtitle="Suivi des lits et patients en temps reel par service."
    >
      <section className="app-hero rounded-[1.75rem] p-6 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.3em] text-cyan-100/90">Infirmier / hospitalisation</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">Suivi service</h2>
        <p className="mt-2 max-w-2xl text-cyan-50/85">Visualisez l'occupation, les chambres et les patients assignes.</p>
      </section>

      <section className="app-panel-strong p-5">
        <ServiceSelector value={serviceId} onChange={setServiceId} />
        {error ? <p className="mt-3 text-sm text-rose-600">{error}</p> : null}
        {serviceId ? <p className="mt-3 text-xs uppercase tracking-[0.2em] text-slate-400">Service actif: {summary?.service_name || 'chargement...'}</p> : null}
      </section>

      {mainContent}
    </RoleLayout>
  );
};

export default NurseServiceDashboard;
