/* eslint-disable react/prop-types */
import { Link, useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import DoctorShell from '../../components/DoctorShell';
import { patientApi } from '../../api';

const ListBlock = ({ title, items }) => (
  <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <h2 className="text-lg font-bold text-slate-900">{title}</h2>
    {items.length === 0 ? <p className="mt-3 text-slate-500">Aucune donnee.</p> : null}
    <ul className="mt-3 list-disc space-y-1 pl-5 text-slate-700">
      {items.map((item, index) => (
        <li key={`${item}-${index}`}>{item}</li>
      ))}
    </ul>
  </article>
);

const PatientDetails = () => {
  const { id } = useParams();
  const [patient, setPatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [scanUploading, setScanUploading] = useState(false);
  const [scanEditingId, setScanEditingId] = useState(null);
  const [scanForm, setScanForm] = useState({
    document_type: 'analyse',
    type: '',
    date: new Date().toISOString().slice(0, 10),
    statut: 'Disponible',
    notes: '',
    scan_file: null,
  });

  const loadPatient = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await patientApi.show(id);
      setPatient(response.data.data);
    } catch (err) {
      setError(err?.response?.data?.message || 'Impossible de charger le dossier patient.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPatient();
  }, [id]);

  const dischargeAdmission = async (admissionId) => {
    try {
      await patientApi.dischargeAdmission(admissionId);
      setToast('Admission cloturee.');
      await loadPatient();
      setTimeout(() => setToast(''), 1200);
    } catch (err) {
      setError(err?.response?.data?.message || 'Erreur lors de la cloture admission.');
    }
  };

  const updateScanField = (field, value) => {
    setScanForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const resetScanForm = () => {
    setScanEditingId(null);
    setScanForm({
      document_type: 'analyse',
      type: '',
      date: new Date().toISOString().slice(0, 10),
      statut: 'Disponible',
      notes: '',
      scan_file: null,
    });
  };

  const beginEditScan = (analysis) => {
    setError('');
    setScanEditingId(analysis.id);
    setScanForm({
      document_type: analysis.document_type || 'analyse',
      type: analysis.type || '',
      date: analysis.date || new Date().toISOString().slice(0, 10),
      statut: analysis.statut || 'Disponible',
      notes: analysis.notes || '',
      scan_file: null,
    });
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
  };

  const uploadScan = async (event) => {
    event.preventDefault();
    setError('');

    if (!scanEditingId && !scanForm.scan_file) {
      setError('Veuillez selectionner un fichier a scanner.');
      return;
    }

    if (!scanForm.type.trim()) {
      setError('Veuillez renseigner le type d examen.');
      return;
    }

    const formData = new FormData();
    formData.append('document_type', scanForm.document_type);
    formData.append('type', scanForm.type.trim());
    formData.append('date', scanForm.date);
    formData.append('statut', scanForm.statut);
    formData.append('notes', scanForm.notes.trim());

    if (scanForm.scan_file) {
      formData.append('scan_file', scanForm.scan_file);
    }

    try {
      setScanUploading(true);
      if (scanEditingId) {
        await patientApi.updateAnalysisScan(id, scanEditingId, formData);
        setToast('Scan modifie.');
      } else {
        await patientApi.uploadAnalysisScan(id, formData);
        setToast('Scan ajoute au dossier patient.');
      }

      resetScanForm();
      await loadPatient();
      setTimeout(() => setToast(''), 1600);
    } catch (err) {
      setError(err?.response?.data?.message || 'Erreur lors de l envoi du scan.');
    } finally {
      setScanUploading(false);
    }
  };

  const deleteScan = async (analysisId) => {
    const confirmed = globalThis.confirm('Supprimer ce scan du dossier patient ?');

    if (!confirmed) {
      return;
    }

    try {
      setError('');
      await patientApi.deleteAnalysisScan(id, analysisId);
      setToast('Scan supprime.');
      await loadPatient();
      setTimeout(() => setToast(''), 1600);
    } catch (err) {
      setError(err?.response?.data?.message || 'Erreur lors de la suppression du scan.');
    }
  };

  let submitLabel = 'Scanner et enregistrer';
  if (scanEditingId) {
    submitLabel = 'Mettre a jour le scan';
  }
  if (scanUploading) {
    submitLabel = 'Envoi en cours...';
  }

  return (
    <DoctorShell
      title={patient?.name ? `Dossier patient - ${patient.name}` : 'Dossier patient'}
      subtitle={patient?.email || 'Details medicaux et administratifs du patient.'}
      activeKey="patients"
    >
      {loading ? <p className="rounded-xl bg-white p-4 text-slate-600">Chargement...</p> : null}
      {error ? <p className="rounded-xl bg-rose-100 p-4 text-rose-700">{error}</p> : null}
      {toast ? <p className="rounded-xl bg-emerald-100 p-4 text-emerald-700">{toast}</p> : null}

      {!loading && !error && patient ? (
        <>
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-3xl font-bold text-slate-900">{patient.name}</h2>
                <p className="text-slate-600">{patient.email}</p>
                <p className="text-sm text-slate-500">Tel: {patient.profile?.phone || '-'}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  to={`/medecin/consultations/new?patientId=${patient.id}`}
                  className="rounded-xl bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-700"
                >
                  Ajouter consultation
                </Link>
                <Link
                  to={`/medecin/medical-record/edit?patientId=${patient.id}`}
                  className="rounded-xl bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700"
                >
                  Modifier dossier
                </Link>
                <Link
                  to={`/medecin/admissions/new?patientId=${patient.id}`}
                  className="rounded-xl bg-amber-600 px-4 py-2 font-semibold text-white hover:bg-amber-700"
                >
                  Nouvelle admission
                </Link>
              </div>
            </div>
          </section>

          <section className="grid gap-4 md:grid-cols-2">
            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:col-span-2">
              <h2 className="text-lg font-bold text-slate-900">Informations generales</h2>
              <div className="mt-2 grid gap-2 text-sm text-slate-700 sm:grid-cols-2">
                <p>Nom: {patient.profile?.last_name || '-'}</p>
                <p>Prenom: {patient.profile?.first_name || '-'}</p>
                <p>Naissance: {patient.profile?.date_of_birth || '-'}</p>
                <p>Genre: {patient.profile?.gender || '-'}</p>
                <p>Adresse: {patient.profile?.address || '-'}</p>
                <p>Contact urgence: {patient.profile?.emergency_contact || '-'}</p>
              </div>
            </article>

            <ListBlock title="Historique medical" items={patient.medical_record?.medical_history || patient.medical_record?.antecedents || []} />
            <ListBlock title="Allergies" items={patient.medical_record?.allergies || []} />
            <ListBlock title="Traitements" items={patient.medical_record?.current_treatments || patient.medical_record?.treatments || []} />
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900">Historique des consultations</h2>
            <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-100 text-left text-slate-700">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Date</th>
                    <th className="px-3 py-2 font-semibold">Diagnostic</th>
                    <th className="px-3 py-2 font-semibold">Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {(patient.consultations || []).map((consultation) => (
                    <tr key={consultation.id} className="border-t border-slate-200">
                      <td className="px-3 py-2 text-slate-700">
                        {new Date(consultation.consultation_date).toLocaleString()}
                      </td>
                      <td className="px-3 py-2 text-slate-700">{consultation.diagnosis || '-'}</td>
                      <td className="px-3 py-2 text-slate-700">{consultation.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900">Rendez-vous</h2>
            <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-100 text-left text-slate-700">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Date</th>
                    <th className="px-3 py-2 font-semibold">Statut</th>
                    <th className="px-3 py-2 font-semibold">Motif</th>
                  </tr>
                </thead>
                <tbody>
                  {(patient.appointments || []).map((appointment) => (
                    <tr key={appointment.id} className="border-t border-slate-200">
                      <td className="px-3 py-2 text-slate-700">{new Date(appointment.appointment_at).toLocaleString()}</td>
                      <td className="px-3 py-2 text-slate-700">{appointment.status}</td>
                      <td className="px-3 py-2 text-slate-700">{appointment.reason || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900">Admissions</h2>
            <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-100 text-left text-slate-700">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Entree</th>
                    <th className="px-3 py-2 font-semibold">Sortie</th>
                    <th className="px-3 py-2 font-semibold">Statut</th>
                    <th className="px-3 py-2 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {(patient.admissions || []).map((admission) => (
                    <tr key={admission.id} className="border-t border-slate-200">
                      <td className="px-3 py-2 text-slate-700">{new Date(admission.admitted_at).toLocaleString()}</td>
                      <td className="px-3 py-2 text-slate-700">{admission.discharged_at ? new Date(admission.discharged_at).toLocaleString() : '-'}</td>
                      <td className="px-3 py-2 text-slate-700">{admission.status}</td>
                      <td className="px-3 py-2">
                        {admission.status === 'discharged' ? null : (
                          <button
                            onClick={() => dischargeAdmission(admission.id)}
                            className="rounded-lg bg-amber-600 px-3 py-1 font-semibold text-white hover:bg-amber-700"
                          >
                            Cloturer
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-xl font-bold text-slate-900">Analyses et radios scannees</h2>
              <p className="text-sm text-slate-500">Ajoutez les documents patients (PDF, JPG, PNG, WEBP).</p>
            </div>

            <form onSubmit={uploadScan} className="mt-4 grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-2">
              <label className="text-sm font-semibold text-slate-700">
                <span className="block">Type document</span>
                <select
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={scanForm.document_type}
                  onChange={(event) => updateScanField('document_type', event.target.value)}
                >
                  <option value="analyse">Analyse</option>
                  <option value="radio">Radio</option>
                </select>
              </label>

              <label className="text-sm font-semibold text-slate-700">
                <span className="block">Nom examen</span>
                <input
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={scanForm.type}
                  onChange={(event) => updateScanField('type', event.target.value)}
                  placeholder="Ex: NFS, IRM cerebrale"
                />
              </label>

              <label className="text-sm font-semibold text-slate-700">
                <span className="block">Date examen</span>
                <input
                  type="date"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={scanForm.date}
                  onChange={(event) => updateScanField('date', event.target.value)}
                />
              </label>

              <label className="text-sm font-semibold text-slate-700">
                <span className="block">Statut</span>
                <input
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  value={scanForm.statut}
                  onChange={(event) => updateScanField('statut', event.target.value)}
                  placeholder="Disponible"
                />
              </label>

              <label className="text-sm font-semibold text-slate-700 md:col-span-2">
                <span className="block">Notes</span>
                <textarea
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  rows={3}
                  value={scanForm.notes}
                  onChange={(event) => updateScanField('notes', event.target.value)}
                  placeholder="Commentaire clinique optionnel"
                />
              </label>

              <label className="text-sm font-semibold text-slate-700 md:col-span-2">
                <span className="block">Fichier scan</span>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  onChange={(event) => updateScanField('scan_file', event.target.files?.[0] || null)}
                />
              </label>

              <div className="md:col-span-2">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="submit"
                    disabled={scanUploading}
                    className="rounded-xl bg-cyan-600 px-4 py-2 font-semibold text-white hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitLabel}
                  </button>

                  {scanEditingId ? (
                    <button
                      type="button"
                      onClick={resetScanForm}
                      className="rounded-xl border border-slate-300 bg-white px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Annuler la modification
                    </button>
                  ) : null}
                </div>
              </div>
            </form>

            <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-100 text-left text-slate-700">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Date</th>
                    <th className="px-3 py-2 font-semibold">Document</th>
                    <th className="px-3 py-2 font-semibold">Type examen</th>
                    <th className="px-3 py-2 font-semibold">Statut</th>
                    <th className="px-3 py-2 font-semibold">Fichier</th>
                    <th className="px-3 py-2 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {(patient.analyses || []).map((analyse) => (
                    <tr key={analyse.id} className="border-t border-slate-200">
                      <td className="px-3 py-2 text-slate-700">{analyse.date || '-'}</td>
                      <td className="px-3 py-2 text-slate-700">{analyse.document_type === 'radio' ? 'Radio' : 'Analyse'}</td>
                      <td className="px-3 py-2 text-slate-700">{analyse.type || '-'}</td>
                      <td className="px-3 py-2 text-slate-700">{analyse.statut || '-'}</td>
                      <td className="px-3 py-2 text-slate-700">
                        {analyse.file_url ? (
                          <a
                            href={analyse.file_url}
                            target="_blank"
                            rel="noreferrer"
                            className="font-semibold text-cyan-700 hover:text-cyan-900"
                          >
                            {analyse.file_name || 'Voir scan'}
                          </a>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td className="px-3 py-2 text-slate-700">
                        <button
                          type="button"
                          onClick={() => beginEditScan(analyse)}
                          className="mr-2 rounded-lg bg-blue-600 px-3 py-1 font-semibold text-white hover:bg-blue-700"
                        >
                          Modifier
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteScan(analyse.id)}
                          className="rounded-lg bg-rose-600 px-3 py-1 font-semibold text-white hover:bg-rose-700"
                        >
                          Supprimer
                        </button>
                      </td>
                    </tr>
                  ))}
                  {(patient.analyses || []).length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-3 py-5 text-center text-slate-500">
                        Aucun document scanne pour ce patient.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : null}
    </DoctorShell>
  );
};

export default PatientDetails;
