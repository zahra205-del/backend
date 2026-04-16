import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import RoleLayout from '../../components/RoleLayout';
import ServiceSelector from '../../components/hospitalization/ServiceSelector';
import RoomSelector from '../../components/hospitalization/RoomSelector';
import BedStatusBadge from '../../components/hospitalization/BedStatusBadge';
import { hospitalizationApi } from '../../api';

const skeletonKeys = ['a', 'b', 'c', 'd', 'e', 'f'];

const NurseRoomDetails = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [serviceId, setServiceId] = useState(searchParams.get('service_id') || '');
  const [roomId, setRoomId] = useState(searchParams.get('room_id') || '');
  const [beds, setBeds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [roomsLoading, setRoomsLoading] = useState(false);
  const [error, setError] = useState('');

  const hasService = Boolean(serviceId);
  const hasRoom = Boolean(roomId);

  useEffect(() => {
    const next = new URLSearchParams();

    if (serviceId) {
      next.set('service_id', serviceId);
    }

    if (roomId) {
      next.set('room_id', roomId);
    }

    setSearchParams(next, { replace: true });
  }, [serviceId, roomId, setSearchParams]);

  useEffect(() => {
    if (!roomId) {
      setBeds([]);
      setLoading(false);
      return;
    }

    const loadBeds = async () => {
      setLoading(true);
      setError('');

      try {
        const response = await hospitalizationApi.listBeds({ room_id: roomId });
        setBeds(response?.data?.data || []);
      } catch {
        setError('Impossible de charger les lits de la chambre.');
        setBeds([]);
      } finally {
        setLoading(false);
      }
    };

    loadBeds();
  }, [roomId]);

  const summary = useMemo(() => {
    const occupied = beds.filter((bed) => bed.status === 'occupied').length;

    return {
      total: beds.length,
      occupied,
      available: beds.length - occupied,
      occupancy: beds.length ? Math.round((occupied / beds.length) * 100) : 0,
    };
  }, [beds]);

  const bodyTitle = hasRoom ? 'Occupation de la chambre' : 'Vue de la chambre';
  let bodySubtitle = 'Choisissez un service puis une chambre.';

  if (hasService && !hasRoom) {
    bodySubtitle = roomsLoading
      ? 'Chargement des chambres du service...'
      : 'Selectionnez une chambre pour afficher les lits.';
  } else if (hasRoom) {
    bodySubtitle = loading
      ? 'Chargement des lits de la chambre...'
      : 'Vue detaillee de la chambre selectionnee.';
  }

  let content = (
    <div className="flex min-h-[24rem] items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-slate-50/80 px-6 py-10 text-center">
      <div className="max-w-md">
        <p className="text-xs font-bold uppercase tracking-[0.24em] text-cyan-700">Aucun filtre actif</p>
        <h3 className="mt-2 text-2xl font-bold text-slate-950">Commencez par choisir un service</h3>
        <p className="mt-2 text-sm text-slate-500">
          La colonne de droite affichera ensuite la chambre, les statistiques et les lits.
        </p>
      </div>
    </div>
  );

  if (hasService && !hasRoom) {
    content = (
      <div className="flex min-h-[24rem] items-center justify-center rounded-3xl border border-cyan-100 bg-cyan-50/70 px-6 py-10 text-center">
        <div className="max-w-md">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-cyan-700">Service charge</p>
          <h3 className="mt-2 text-2xl font-bold text-slate-950">{roomsLoading ? 'Chargement en cours' : 'Chambre non selectionnee'}</h3>
          <p className="mt-2 text-sm text-slate-500">{bodySubtitle}</p>
        </div>
      </div>
    );
  } else if (hasRoom) {
    content = loading ? (
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {skeletonKeys.map((key) => (
          <div key={key} className="h-32 animate-pulse rounded-3xl border border-slate-200 bg-slate-100/80" />
        ))}
      </div>
    ) : beds.length > 0 ? (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {beds.map((bed) => (
          <article key={bed.id} className="app-panel-soft min-h-[8rem] p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-slate-950">{bed.full_identifier || `${bed.room_number}-${bed.bed_letter}`}</p>
                <p className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-400">{bed.service_name || 'Service'}</p>
              </div>
              <BedStatusBadge status={bed.status} />
            </div>

            <div className="mt-4 space-y-1 text-sm text-slate-600">
              <p>Chambre: {bed.room_number || '-'}</p>
              <p>Lit: {bed.bed_letter || '-'}</p>
            </div>

            {bed.current_patient ? (
              <div className="mt-4 rounded-2xl border border-slate-200 bg-white/75 px-3 py-2 text-sm text-slate-700">
                Patient: <span className="font-semibold text-slate-950">{bed.current_patient.name}</span>
              </div>
            ) : (
              <div className="mt-4 rounded-2xl border border-dashed border-slate-200 px-3 py-2 text-sm text-slate-500">
                Aucun patient assigne.
              </div>
            )}
          </article>
        ))}
      </div>
    ) : (
      <div className="flex min-h-[20rem] items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-slate-50/80 px-6 py-10 text-center">
        <div className="max-w-md">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-cyan-700">Chambre vide</p>
          <h3 className="mt-2 text-2xl font-bold text-slate-950">Aucun lit trouve dans cette chambre</h3>
          <p className="mt-2 text-sm text-slate-500">Cette chambre n’a pas encore de lits disponibles dans la vue courante.</p>
        </div>
      </div>
    );
  }

  return (
    <RoleLayout
      role="infirmiere"
      title="Details chambres"
      subtitle="Supervision stable et lisible des chambres et lits du service."
    >
      <section className="grid gap-4 xl:grid-cols-[22rem,minmax(0,1fr)]">
        <aside className="app-panel-strong self-start p-5">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-cyan-700">Filtrage</p>
          <h2 className="mt-2 text-2xl font-bold text-slate-950">Service et chambre</h2>
          <p className="mt-2 text-sm text-slate-500">Choisissez les filtres pour charger la vue detaillee.</p>

          <div className="mt-5 space-y-4">
            <ServiceSelector
              value={serviceId}
              onChange={(nextServiceId) => {
                setServiceId(nextServiceId);
                setRoomId('');
                setBeds([]);
                setError('');
              }}
            />

            <RoomSelector
              serviceId={serviceId}
              value={roomId}
              onChange={setRoomId}
              disabled={!serviceId}
              onLoadingChange={setRoomsLoading}
              onRoomsLoaded={(rooms) => {
                if (!roomId && Array.isArray(rooms) && rooms.length > 0) {
                  setRoomId(String(rooms[0].id));
                }
              }}
            />
          </div>

          <div className="mt-5 rounded-3xl border border-slate-200 bg-slate-50 px-4 py-4">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-400">Etat</p>
            <p className="mt-2 text-sm font-semibold text-slate-900">{bodyTitle}</p>
            <p className="mt-1 text-sm text-slate-500">{bodySubtitle}</p>
          </div>

          {hasRoom ? (
            <button
              type="button"
              className="mt-4 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              onClick={() => setRoomId('')}
            >
              Changer de chambre
            </button>
          ) : null}
        </aside>

        <main className="space-y-4 min-h-[38rem]">
          {error ? <section className="app-panel-strong p-4 text-sm text-rose-700">{error}</section> : null}

          <section className="app-panel-strong p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.24em] text-cyan-700">Vue detaillee</p>
                <h3 className="mt-1 text-2xl font-bold text-slate-950">{bodyTitle}</h3>
                <p className="mt-1 text-sm text-slate-500">{bodySubtitle}</p>
              </div>

              {hasRoom ? (
                <div className="flex gap-2 text-sm text-slate-600">
                  <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5">Total {summary.total}</span>
                  <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5">Occupes {summary.occupied}</span>
                  <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5">Taux {summary.occupancy}%</span>
                </div>
              ) : null}
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {hasRoom ? (
                <>
                  <article className="app-stat p-4"><p className="text-xs font-bold uppercase text-slate-500">Total lits</p><p className="mt-2 text-2xl font-bold text-slate-900">{summary.total}</p></article>
                  <article className="app-stat p-4"><p className="text-xs font-bold uppercase text-slate-500">Occupes</p><p className="mt-2 text-2xl font-bold text-rose-700">{summary.occupied}</p></article>
                  <article className="app-stat p-4"><p className="text-xs font-bold uppercase text-slate-500">Disponibles</p><p className="mt-2 text-2xl font-bold text-emerald-700">{summary.available}</p></article>
                  <article className="app-stat p-4"><p className="text-xs font-bold uppercase text-slate-500">Taux occupation</p><p className="mt-2 text-2xl font-bold text-cyan-700">{summary.occupancy}%</p></article>
                </>
              ) : (
                <>
                  {skeletonKeys.slice(0, 4).map((key) => (
                    <article key={key} className="app-stat p-4 animate-pulse">
                      <div className="h-4 w-24 rounded bg-slate-200" />
                      <div className="mt-3 h-8 w-16 rounded bg-slate-200" />
                    </article>
                  ))}
                </>
              )}
            </div>
          </section>

          <section className="app-panel-strong min-h-[28rem] p-5">
            {content}
          </section>
        </main>
      </section>
    </RoleLayout>
  );
};

export default NurseRoomDetails;
