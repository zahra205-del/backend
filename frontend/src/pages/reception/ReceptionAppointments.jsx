import { useMemo, useState } from 'react';
import RoleLayout from '../../components/RoleLayout';
import { receptionistApi } from '../../api';
import useDataSync from '../../hooks/useDataSync';

const appointmentStatusStyles = {
  scheduled: 'bg-sky-100 text-sky-700',
  confirmed: 'bg-emerald-100 text-emerald-700',
  arrived: 'bg-amber-100 text-amber-700',
  validated: 'bg-cyan-100 text-cyan-700',
  completed: 'bg-slate-200 text-slate-700',
  cancelled: 'bg-rose-100 text-rose-700',
};

const emptyForm = {
  patient_id: '',
  doctor_id: '',
  appointment_at: '',
  reason: '',
  status: 'scheduled',
};

const emptyFilters = {
  scope: 'today',
  search: '',
  date: '',
  status: '',
  doctor_id: '',
  service: '',
  patient_id: '',
};

const toDateKey = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '';
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};

const getMonthLabel = (date) =>
  date.toLocaleDateString('fr-FR', {
    month: 'long',
    year: 'numeric',
  });

const ReceptionAppointments = () => {
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [filters, setFilters] = useState(emptyFilters);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [viewMode, setViewMode] = useState('calendar');
  const [calendarMonth, setCalendarMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');

    try {
      const [patientsResponse, appointmentsResponse, availabilityResponse] = await Promise.all([
        receptionistApi.listPatients({ page: 1, per_page: 100 }),
        receptionistApi.listAppointments({
          scope: viewMode === 'calendar' ? 'all' : filters.scope,
          search: filters.search,
          date: filters.date,
          status: filters.status,
          doctor_id: filters.doctor_id || undefined,
          service: filters.service,
          patient_id: filters.patient_id || undefined,
          per_page: 100,
        }),
        receptionistApi.getAvailabilities(),
      ]);

      const groups = availabilityResponse?.data?.data || [];
      const doctorsList = groups.flatMap((group) =>
        (group.doctors || []).map((doctor) => ({
          ...doctor,
          service: group.service,
        })),
      );

      setPatients(patientsResponse?.data?.data || []);
      setAppointments(appointmentsResponse?.data?.data || []);
      setDoctors(doctorsList);
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Impossible de charger les rendez-vous reception.');
    } finally {
      setLoading(false);
    }
  };

  useDataSync(loadData, {
    deps: [viewMode, filters.scope, filters.search, filters.date, filters.status, filters.doctor_id, filters.service, filters.patient_id],
    intervalMs: 15000,
  });

  const visiblePatients = useMemo(() => {
    if (!filters.search) {
      return patients;
    }

    const lowerSearch = filters.search.toLowerCase();
    return patients.filter((patient) => String(patient.name || '').toLowerCase().includes(lowerSearch) || String(patient.email || '').toLowerCase().includes(lowerSearch));
  }, [patients, filters.search]);

  const todayAppointments = useMemo(() => appointments.filter((appointment) => {
    const today = new Date();
    const appointmentDate = new Date(appointment.appointment_at);
    return appointmentDate.toDateString() === today.toDateString();
  }), [appointments]);

  const upcomingAppointments = useMemo(() => appointments.filter((appointment) => {
    const now = new Date();
    const appointmentDate = new Date(appointment.appointment_at);
    return appointmentDate >= now && appointmentDate.toDateString() !== now.toDateString();
  }), [appointments]);

  const sortedAppointments = useMemo(() => [...appointments].sort((a, b) => new Date(a.appointment_at) - new Date(b.appointment_at)), [appointments]);

  const submitLabel = (() => {
    if (saving) {
      return 'Enregistrement...';
    }

    if (editingId) {
      return 'Mettre a jour';
    }

    return 'Creer RDV';
  })();

  const scopeLabel = (() => {
    if (filters.scope === 'today') {
      return 'Rendez-vous du jour';
    }

    if (filters.scope === 'upcoming') {
      return 'Rendez-vous a venir';
    }

    return 'Tous les rendez-vous visibles';
  })();

  const handleFormChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const handleFilterChange = (event) => {
    const { name, value } = event.target;
    setFilters((previous) => ({ ...previous, [name]: value }));
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');

    try {
      const payload = {
        patient_id: Number(form.patient_id),
        doctor_id: Number(form.doctor_id),
        appointment_at: form.appointment_at,
        reason: form.reason,
        status: form.status,
      };

      if (editingId) {
        await receptionistApi.updateAppointment(editingId, payload);
        setToast('Rendez-vous mis a jour.');
      } else {
        await receptionistApi.createAppointment(payload);
        setToast('Rendez-vous cree.');
      }

      resetForm();
      await loadData();
      setTimeout(() => setToast(''), 1400);
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Enregistrement rendez-vous impossible.');
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (appointment) => {
    setEditingId(appointment.id);
    setForm({
      patient_id: String(appointment.patient_id || ''),
      doctor_id: String(appointment.doctor_id || ''),
      appointment_at: String(appointment.appointment_at || '').slice(0, 16),
      reason: appointment.reason || '',
      status: appointment.status || 'scheduled',
    });
  };

  const updateStatus = async (appointmentId, status) => {
    setError('');

    try {
      await receptionistApi.updateAppointmentStatus(appointmentId, { status });
      setToast('Statut rendez-vous mis a jour.');
      await loadData();
      setTimeout(() => setToast(''), 1400);
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Changement de statut impossible.');
    }
  };

  const cancelAppointment = async (appointmentId) => {
    setError('');

    try {
      await receptionistApi.cancelAppointment(appointmentId);
      setToast('Rendez-vous annule.');
      await loadData();
      setTimeout(() => setToast(''), 1400);
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Annulation impossible.');
    }
  };

  const selectedDoctors = useMemo(() => {
    if (!filters.service) {
      return doctors;
    }

    return doctors.filter((doctor) => String(doctor.service || '').toLowerCase().includes(filters.service.toLowerCase()));
  }, [doctors, filters.service]);

  const calendarAppointments = useMemo(() => {
    return appointments.filter((appointment) => {
      const appointmentDate = new Date(appointment.appointment_at);
      return appointmentDate.getFullYear() === calendarMonth.getFullYear() && appointmentDate.getMonth() === calendarMonth.getMonth();
    });
  }, [appointments, calendarMonth]);

  const calendarDays = useMemo(() => {
    const firstDay = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1);
    const firstWeekday = (firstDay.getDay() + 6) % 7;
    const totalDays = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 0).getDate();
    const cells = [];

    for (let index = 0; index < firstWeekday; index += 1) {
      cells.push({ empty: true, key: `pad-${calendarMonth.getFullYear()}-${calendarMonth.getMonth()}-${index}` });
    }

    for (let day = 1; day <= totalDays; day += 1) {
      cells.push(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), day));
    }

    return cells;
  }, [calendarMonth]);

  const appointmentsByDay = useMemo(() => {
    return calendarAppointments.reduce((grouped, appointment) => {
      const key = toDateKey(appointment.appointment_at);
      if (!grouped[key]) {
        grouped[key] = [];
      }

      grouped[key].push(appointment);
      return grouped;
    }, {});
  }, [calendarAppointments]);

  const moveMonth = (offset) => {
    setCalendarMonth((previous) => new Date(previous.getFullYear(), previous.getMonth() + offset, 1));
  };

  return (
    <RoleLayout role="reception" title="Gestion des rendez-vous" subtitle="Planification, tri et suivi du parcours RDV reception.">
      <section className="app-hero rounded-[1.75rem] p-6 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.3em] text-cyan-100/90">Reception / agenda</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-white">Creation et suivi des rendez-vous</h1>
        <p className="mt-2 max-w-2xl text-cyan-50/85">La creation est isolee du suivi pour que la reception garde un flux clair et lisible.</p>
        {toast ? <p className="mt-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-700">{toast}</p> : null}
        {error ? <p className="mt-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-700">{error}</p> : null}
      </section>

      <section className="grid gap-4 md:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-slate-500">Aujourd'hui</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{todayAppointments.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-slate-500">A venir</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{upcomingAppointments.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-slate-500">Total filtre</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{appointments.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-slate-500">Patients visibles</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{visiblePatients.length}</p>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[0.95fr,1.05fr]">
        <article className="app-panel-strong p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.3em] text-cyan-700">Creation</p>
              <h2 className="mt-2 text-2xl font-bold text-slate-950">Nouveau rendez-vous</h2>
              <p className="mt-1 text-sm text-slate-500">Creer ou modifier un RDV depuis ce seul bloc.</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-4 grid gap-3">
            <select name="patient_id" value={form.patient_id} onChange={handleFormChange} disabled={Boolean(editingId)} required className="app-select disabled:bg-slate-100">
              <option value="">Selectionner un patient</option>
              {patients.map((patient) => (
                <option key={patient.id} value={patient.id}>{patient.name}</option>
              ))}
            </select>

            <select name="doctor_id" value={form.doctor_id} onChange={handleFormChange} disabled={Boolean(editingId)} required className="app-select disabled:bg-slate-100">
              <option value="">Selectionner un medecin</option>
              {selectedDoctors.map((doctor, index) => (
                <option key={`${doctor.name}-${index}`} value={doctor.id || ''}>{doctor.name} ({doctor.service})</option>
              ))}
            </select>

            <input type="datetime-local" name="appointment_at" value={form.appointment_at} onChange={handleFormChange} required className="app-input" />

            <select name="status" value={form.status} onChange={handleFormChange} className="app-select">
              <option value="scheduled">planifié</option>
              <option value="confirmed">confirmé</option>
              <option value="arrived">arrivé</option>
              <option value="validated">validé accueil</option>
              <option value="completed">terminé</option>
              <option value="cancelled">annulé</option>
            </select>

            <textarea name="reason" value={form.reason} onChange={handleFormChange} rows={3} placeholder="Motif" className="app-textarea" />

            <div className="flex gap-2">
              <button type="submit" disabled={saving} className="app-button-primary px-4 py-2 disabled:opacity-60">
                {submitLabel}
              </button>
              {editingId ? <button type="button" onClick={resetForm} className="app-button-secondary px-4 py-2">Annuler</button> : null}
            </div>
          </form>
        </article>

        <article className="app-panel-strong p-6">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-cyan-700">Suivi</p>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-2xl font-bold text-slate-950">Suivi des rendez-vous</h2>
              <p className="text-sm text-slate-500">Surveiller le planning, filtrer et changer les statuts depuis ici.</p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setViewMode('calendar')}
                className={`px-4 py-2 text-sm font-semibold ${viewMode === 'calendar' ? 'app-button-primary' : 'app-button-secondary'}`}
              >
                Calendrier
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`px-4 py-2 text-sm font-semibold ${viewMode === 'list' ? 'app-button-primary' : 'app-button-secondary'}`}
              >
                Liste
              </button>
            </div>
          </div>

          {viewMode === 'calendar' ? (
            <div className="mt-5">
              <div className="mb-4 flex items-center justify-between gap-3">
                <button type="button" onClick={() => moveMonth(-1)} className="app-button-secondary px-3 py-2 text-sm">
                  Mois precedent
                </button>
                <h3 className="text-lg font-semibold text-slate-950">{getMonthLabel(calendarMonth)}</h3>
                <button type="button" onClick={() => moveMonth(1)} className="app-button-secondary px-3 py-2 text-sm">
                  Mois suivant
                </button>
              </div>

              <div className="grid grid-cols-7 gap-2 text-center text-xs font-semibold uppercase tracking-wide text-slate-500">
                {['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map((dayLabel) => (
                  <div key={dayLabel} className="py-2">{dayLabel}</div>
                ))}
              </div>

              <div className="mt-2 grid grid-cols-7 gap-2">
                {calendarDays.map((day) => {
                  if (day?.empty) {
                    return <div key={day.key} className="min-h-28 rounded-2xl border border-dashed border-slate-200 bg-slate-50" />;
                  }

                  const dayKey = toDateKey(day);
                  const dayAppointments = appointmentsByDay[dayKey] || [];
                  const isToday = toDateKey(new Date()) === dayKey;

                  return (
                    <div key={dayKey} className={`min-h-28 rounded-2xl border p-3 ${isToday ? 'border-cyan-400 bg-cyan-50' : 'border-slate-200 bg-white'}`}>
                      <div className="flex items-center justify-between">
                        <span className={`text-sm font-semibold ${isToday ? 'text-cyan-700' : 'text-slate-900'}`}>{day.getDate()}</span>
                        <span className="rounded-full bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-600">{dayAppointments.length}</span>
                      </div>

                      <div className="mt-2 space-y-2">
                        {dayAppointments.slice(0, 3).map((appointment) => (
                          <button
                            key={appointment.id}
                            type="button"
                            onClick={() => startEdit(appointment)}
                            className="block w-full rounded-lg border border-slate-200 bg-white px-2 py-2 text-left shadow-sm transition hover:border-cyan-300"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-slate-900">{new Date(appointment.appointment_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                              <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${appointmentStatusStyles[appointment.status] || 'bg-slate-200 text-slate-700'}`}>{appointment.status}</span>
                            </div>
                            <p className="mt-1 truncate text-xs text-slate-600">{appointment.patient?.name || '-'}</p>
                            <p className="truncate text-[11px] text-slate-500">{appointment.doctor?.name || '-'}</p>
                          </button>
                        ))}
                        {dayAppointments.length > 3 ? <p className="text-[11px] text-slate-500">+ {dayAppointments.length - 3} autres</p> : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          <div className="mt-6 grid gap-3 md:grid-cols-3 xl:grid-cols-7">
            <select name="scope" value={filters.scope} onChange={handleFilterChange} className="app-select px-3 py-2 text-sm">
              <option value="today">Aujourd'hui</option>
              <option value="upcoming">A venir</option>
              <option value="all">Tous</option>
            </select>
            <input name="search" value={filters.search} onChange={handleFilterChange} placeholder="Patient ou medecin" className="app-input px-3 py-2 text-sm" />
            <select name="patient_id" value={filters.patient_id} onChange={handleFilterChange} className="app-select px-3 py-2 text-sm">
              <option value="">Tous patients</option>
              {patients.map((patient) => (
                <option key={patient.id} value={patient.id}>{patient.name}</option>
              ))}
            </select>
            <input type="date" name="date" value={filters.date} onChange={handleFilterChange} className="app-input px-3 py-2 text-sm" />
            <select name="status" value={filters.status} onChange={handleFilterChange} className="app-select px-3 py-2 text-sm">
              <option value="">Tous statuts</option>
              <option value="scheduled">planifié</option>
              <option value="confirmed">confirmé</option>
              <option value="arrived">arrivé</option>
              <option value="validated">validé accueil</option>
              <option value="completed">terminé</option>
              <option value="cancelled">annulé</option>
            </select>
            <select name="doctor_id" value={filters.doctor_id} onChange={handleFilterChange} className="app-select px-3 py-2 text-sm">
              <option value="">Tous medecins</option>
              {doctors.map((doctor, index) => (
                <option key={`${doctor.id}-${index}`} value={doctor.id || ''}>{doctor.name}</option>
              ))}
            </select>
            <select name="service" value={filters.service} onChange={handleFilterChange} className="app-select px-3 py-2 text-sm">
              <option value="">Tous services</option>
              {Array.from(new Set(doctors.map((doctor) => doctor.service).filter(Boolean))).map((service) => (
                <option key={service} value={service}>{service}</option>
              ))}
            </select>
          </div>

          <div className="mt-4 flex items-center justify-between gap-3">
            <div className="text-sm text-slate-500">
              {scopeLabel}
            </div>
            <button type="button" onClick={() => setFilters(emptyFilters)} className="app-button-secondary px-3 py-2 text-sm">
              Reinitialiser
            </button>
          </div>

          {loading ? <p className="mt-4 text-slate-500">Chargement...</p> : null}

          <div className="app-table-wrap mt-4">
            <table className="app-table text-sm">
              <thead>
                <tr>
                  <th className="px-3 py-2 font-semibold">Patient</th>
                  <th className="px-3 py-2 font-semibold">Heure</th>
                  <th className="px-3 py-2 font-semibold">Medecin / service</th>
                  <th className="px-3 py-2 font-semibold">Statut</th>
                  <th className="px-3 py-2 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {sortedAppointments.map((appointment) => (
                  <tr key={appointment.id}>
                    <td className="px-3 py-2 text-slate-900">{appointment.patient?.name || '-'}</td>
                    <td className="px-3 py-2 text-slate-700">{new Date(appointment.appointment_at).toLocaleString()}</td>
                    <td className="px-3 py-2 text-slate-700">
                      <div className="flex flex-col">
                        <span>{appointment.doctor?.name || '-'}</span>
                        <span className="text-xs text-slate-500">{appointment.doctor?.specialite || appointment.doctor?.service || '-'}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      <span className={`app-badge ${appointmentStatusStyles[appointment.status] || 'bg-slate-200 text-slate-700'}`}>
                        {appointment.status}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex flex-wrap gap-2">
                        <button onClick={() => startEdit(appointment)} className="app-button-primary px-3 py-1 text-xs">Modifier</button>
                        <button onClick={() => updateStatus(appointment.id, 'confirmed')} className="app-button-secondary px-3 py-1 text-xs">Confirmer</button>
                        <button onClick={() => updateStatus(appointment.id, 'arrived')} className="app-button-secondary px-3 py-1 text-xs">Arrive</button>
                        <button onClick={() => updateStatus(appointment.id, 'validated')} className="app-button-secondary px-3 py-1 text-xs">Valider accueil</button>
                        <button onClick={() => cancelAppointment(appointment.id)} className="app-button-danger px-3 py-1 text-xs">Annuler</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!loading && sortedAppointments.length === 0 ? (
                  <tr>
                    <td className="px-3 py-3 text-slate-500" colSpan={5}>Aucun rendez-vous correspondant aux filtres.</td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </article>
      </section>
    </RoleLayout>
  );
};

export default ReceptionAppointments;