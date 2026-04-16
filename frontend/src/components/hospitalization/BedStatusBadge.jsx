const statusStyles = {
  available: 'bg-emerald-100 text-emerald-700',
  occupied: 'bg-rose-100 text-rose-700',
  maintenance: 'bg-amber-100 text-amber-700',
  reserved: 'bg-cyan-100 text-cyan-700',
};

const labels = {
  available: 'Disponible',
  occupied: 'Occupe',
  maintenance: 'Maintenance',
  reserved: 'Reserve',
};

const BedStatusBadge = ({ status }) => {
  const key = status || 'available';

  return (
    <span className={`app-badge ${statusStyles[key] || 'bg-slate-100 text-slate-700'}`}>
      {labels[key] || key}
    </span>
  );
};

export default BedStatusBadge;
