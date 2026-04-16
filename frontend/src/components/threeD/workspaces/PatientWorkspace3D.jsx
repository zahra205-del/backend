import { useMemo } from 'react';
import WorkspaceSceneShell from './WorkspaceSceneShell';
import { useLanguage } from '../../../context/LanguageContext';

const byLang = {
  fr: {
    title: 'Espace patient 3D',
    roleLabel: 'patient',
    summary: 'Navigation securisee du parcours patient avec zones personnelles uniquement.',
    zones: [
      {
        id: 'patient-checkin',
        label: 'Comptoir accueil',
        description: 'Enregistrement personnel et orientation pour les rendez-vous.',
        color: '#38bdf8',
        activeColor: '#0284c7',
        position: [-6.2, 1.45, 2.2],
        size: [5.4, 2.9, 4.6],
        focus: {
          position: [-6.2, 2.85, 8.8],
          target: [-6.2, 1.3, 2.2],
        },
        panelRows: [
          { label: 'Ticket', value: 'A-024' },
          { label: 'Guichet', value: 'Comptoir 2' },
          { label: 'Attente', value: '6 min' },
        ],
      },
      {
        id: 'patient-waiting',
        label: 'Salon attente',
        description: 'Statut attente en temps reel et sequence des appels.',
        color: '#818cf8',
        activeColor: '#4f46e5',
        position: [0, 1.45, -3.1],
        size: [5.8, 2.9, 5.0],
        focus: {
          position: [0.1, 2.95, 4.0],
          target: [0, 1.3, -3.1],
        },
        panelRows: [
          { label: 'Etat file', value: 'A l heure' },
          { label: 'Prochain appel', value: 'En cours' },
          { label: 'Assistance', value: 'Disponible' },
        ],
      },
      {
        id: 'patient-consult-room',
        label: 'Acces salle consultation',
        description: 'Acces guide vers la salle de consultation assignee.',
        color: '#22c55e',
        activeColor: '#15803d',
        position: [6.2, 1.45, 2.1],
        size: [5.5, 2.9, 4.7],
        focus: {
          position: [6.3, 2.85, 8.9],
          target: [6.2, 1.3, 2.1],
        },
        panelRows: [
          { label: 'Medecin assigne', value: 'Confirme' },
          { label: 'Salle', value: 'C-12' },
          { label: 'Statut', value: 'Pret' },
        ],
      },
    ],
  },
  en: {
    title: 'Patient 3D workspace',
    roleLabel: 'patient',
    summary: 'Patient-safe navigation with only personal journey zones and no global hospital exposure.',
    zones: [
      {
        id: 'patient-checkin',
        label: 'Check-in desk',
        description: 'Personal check-in and orientation for appointments.',
        color: '#38bdf8',
        activeColor: '#0284c7',
        position: [-6.2, 1.45, 2.2],
        size: [5.4, 2.9, 4.6],
        focus: {
          position: [-6.2, 2.85, 8.8],
          target: [-6.2, 1.3, 2.2],
        },
        panelRows: [
          { label: 'Ticket', value: 'A-024' },
          { label: 'Window', value: 'Desk 2' },
          { label: 'Wait', value: '6 min' },
        ],
      },
      {
        id: 'patient-waiting',
        label: 'Waiting lounge',
        description: 'Real-time waiting status and call sequence area.',
        color: '#818cf8',
        activeColor: '#4f46e5',
        position: [0, 1.45, -3.1],
        size: [5.8, 2.9, 5.0],
        focus: {
          position: [0.1, 2.95, 4.0],
          target: [0, 1.3, -3.1],
        },
        panelRows: [
          { label: 'Queue status', value: 'On time' },
          { label: 'Next call', value: 'In progress' },
          { label: 'Assistance', value: 'Available' },
        ],
      },
      {
        id: 'patient-consult-room',
        label: 'Consult room access',
        description: 'Guided access to your assigned consultation room.',
        color: '#22c55e',
        activeColor: '#15803d',
        position: [6.2, 1.45, 2.1],
        size: [5.5, 2.9, 4.7],
        focus: {
          position: [6.3, 2.85, 8.9],
          target: [6.2, 1.3, 2.1],
        },
        panelRows: [
          { label: 'Assigned doctor', value: 'Confirmed' },
          { label: 'Room', value: 'C-12' },
          { label: 'Status', value: 'Ready' },
        ],
      },
    ],
  },
  ar: {
    title: 'مساحة المريض ثلاثية الابعاد',
    roleLabel: 'مريض',
    summary: 'تنقل امن للمريض ضمن مناطق الرحلة الشخصية فقط دون عرض المستشفى بالكامل.',
    zones: [
      {
        id: 'patient-checkin',
        label: 'مكتب التسجيل',
        description: 'تسجيل شخصي وتوجيه للمواعيد.',
        color: '#38bdf8',
        activeColor: '#0284c7',
        position: [-6.2, 1.45, 2.2],
        size: [5.4, 2.9, 4.6],
        focus: {
          position: [-6.2, 2.85, 8.8],
          target: [-6.2, 1.3, 2.2],
        },
        panelRows: [
          { label: 'التذكرة', value: 'A-024' },
          { label: 'النافذة', value: 'مكتب 2' },
          { label: 'الانتظار', value: '6 min' },
        ],
      },
      {
        id: 'patient-waiting',
        label: 'صالة الانتظار',
        description: 'حالة الانتظار اللحظية وتسلسل النداء.',
        color: '#818cf8',
        activeColor: '#4f46e5',
        position: [0, 1.45, -3.1],
        size: [5.8, 2.9, 5.0],
        focus: {
          position: [0.1, 2.95, 4.0],
          target: [0, 1.3, -3.1],
        },
        panelRows: [
          { label: 'حالة الطابور', value: 'في الوقت' },
          { label: 'النداء التالي', value: 'قيد التنفيذ' },
          { label: 'المساعدة', value: 'متاحة' },
        ],
      },
      {
        id: 'patient-consult-room',
        label: 'الوصول لغرفة الاستشارة',
        description: 'وصول موجه الى غرفة الاستشارة المخصصة لك.',
        color: '#22c55e',
        activeColor: '#15803d',
        position: [6.2, 1.45, 2.1],
        size: [5.5, 2.9, 4.7],
        focus: {
          position: [6.3, 2.85, 8.9],
          target: [6.2, 1.3, 2.1],
        },
        panelRows: [
          { label: 'الطبيب المعين', value: 'مؤكد' },
          { label: 'الغرفة', value: 'C-12' },
          { label: 'الحالة', value: 'جاهز' },
        ],
      },
    ],
  },
};

const PatientWorkspace3D = () => {
  const { lang } = useLanguage();
  const page = useMemo(() => byLang[lang] || byLang.fr, [lang]);

  return (
    <WorkspaceSceneShell
      title={page.title}
      roleLabel={page.roleLabel}
      summary={page.summary}
      zones={page.zones}
      backPath="/patient"
      roleKey="patient"
    />
  );
};

export default PatientWorkspace3D;
