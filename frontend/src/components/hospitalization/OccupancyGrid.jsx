import BedStatusBadge from './BedStatusBadge';

const OccupancyGrid = ({ beds = [] }) => {
  if (!beds.length) {
    return <p className="text-sm text-slate-500">Aucun lit dans cette vue.</p>;
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {beds.map((bed) => (
        <article key={bed.id} className="app-panel-soft p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="font-bold text-slate-900">{bed.full_identifier || `${bed.room_number}-${bed.bed_letter}`}</p>
            <BedStatusBadge status={bed.status} />
          </div>
          <p className="mt-2 text-sm text-slate-600">Service: {bed.service_name || '-'}</p>
          <p className="text-sm text-slate-600">Chambre: {bed.room_number || '-'}</p>
          {bed.current_patient ? (
            <p className="mt-2 rounded-xl bg-white/70 px-3 py-2 text-sm text-slate-700">
              Patient: <span className="font-semibold text-slate-900">{bed.current_patient.name}</span>
            </p>
          ) : null}
        </article>
      ))}
    </div>
  );
};

export default OccupancyGrid;
