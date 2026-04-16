import { useMemo } from 'react';
import WorkspaceSceneShell from './WorkspaceSceneShell';
import { useLanguage } from '../../../context/LanguageContext';

const byLang = {
  fr: {
    title: 'Espace 3D reception',
    roleLabel: 'receptionniste',
    summary: 'Espace reception avec flux inscription, orientation et rendez-vous.',
    zones: [
      {
        id: 'reception-checkin',
        label: 'Comptoir inscription',
        description: 'Verification identite patient et comptoir enregistrement.',
        color: '#22c55e',
        activeColor: '#15803d',
        position: [-4.2, 1.2, 1.2],
        size: [3.5, 2.4, 2.9],
        focus: {
          position: [-4.2, 4, 8],
          target: [-4.2, 1.2, 1.2],
        },
        panelRows: [
          { label: 'Arrivees', value: '27' },
          { label: 'Dossiers en attente', value: '5' },
          { label: 'Attente moyenne', value: '8 min' },
        ],
      },
      {
        id: 'reception-orientation',
        label: 'Hub orientation',
        description: 'Orientation service et guidance triage pour les visiteurs.',
        color: '#38bdf8',
        activeColor: '#0284c7',
        position: [0, 1.2, -2.1],
        size: [3.9, 2.4, 3.1],
        focus: {
          position: [0, 4.1, 7.6],
          target: [0, 1.2, -2.1],
        },
        panelRows: [
          { label: 'Orientations ouvertes', value: '11' },
          { label: 'Cas prioritaires', value: '3' },
          { label: 'Escalades', value: '1' },
        ],
      },
      {
        id: 'reception-appointments',
        label: 'Comptoir rendez-vous',
        description: 'Planification et reallocation des creneaux en presentiel.',
        color: '#8b5cf6',
        activeColor: '#6d28d9',
        position: [4.2, 1.2, 1.2],
        size: [3.6, 2.4, 2.9],
        focus: {
          position: [4.2, 4, 8],
          target: [4.2, 1.2, 1.2],
        },
        panelRows: [
          { label: 'Creneaux du jour', value: '43' },
          { label: 'Replanifications', value: '6' },
          { label: 'Risque no-show', value: 'Faible' },
        ],
      },
    ],
  },
  en: {
    title: 'Reception 3D workspace',
    roleLabel: 'receptionist',
    summary: 'Reception-only workspace with registration, orientation, and appointment flow.',
    zones: [
      {
        id: 'reception-checkin',
        label: 'Check-in desk',
        description: 'Patient identity checks and registration counter.',
        color: '#22c55e',
        activeColor: '#15803d',
        position: [-4.2, 1.2, 1.2],
        size: [3.5, 2.4, 2.9],
        focus: {
          position: [-4.2, 4, 8],
          target: [-4.2, 1.2, 1.2],
        },
        panelRows: [
          { label: 'Arrivals', value: '27' },
          { label: 'Pending files', value: '5' },
          { label: 'Avg wait', value: '8 min' },
        ],
      },
      {
        id: 'reception-orientation',
        label: 'Orientation hub',
        description: 'Service orientation and triage guidance for visitors.',
        color: '#38bdf8',
        activeColor: '#0284c7',
        position: [0, 1.2, -2.1],
        size: [3.9, 2.4, 3.1],
        focus: {
          position: [0, 4.1, 7.6],
          target: [0, 1.2, -2.1],
        },
        panelRows: [
          { label: 'Open orientations', value: '11' },
          { label: 'Priority cases', value: '3' },
          { label: 'Escalations', value: '1' },
        ],
      },
      {
        id: 'reception-appointments',
        label: 'Appointment desk',
        description: 'Scheduling and slot reallocation for walk-ins.',
        color: '#8b5cf6',
        activeColor: '#6d28d9',
        position: [4.2, 1.2, 1.2],
        size: [3.6, 2.4, 2.9],
        focus: {
          position: [4.2, 4, 8],
          target: [4.2, 1.2, 1.2],
        },
        panelRows: [
          { label: 'Slots today', value: '43' },
          { label: 'Reschedules', value: '6' },
          { label: 'No-show risk', value: 'Low' },
        ],
      },
    ],
  },
  ar: {
    title: 'مساحة الاستقبال ثلاثية الابعاد',
    roleLabel: 'استقبال',
    summary: 'مساحة استقبال مخصصة للتسجيل والتوجيه وتدفق المواعيد.',
    zones: [
      {
        id: 'reception-checkin',
        label: 'مكتب التسجيل',
        description: 'التحقق من هوية المريض وتسجيل الدخول.',
        color: '#22c55e',
        activeColor: '#15803d',
        position: [-4.2, 1.2, 1.2],
        size: [3.5, 2.4, 2.9],
        focus: {
          position: [-4.2, 4, 8],
          target: [-4.2, 1.2, 1.2],
        },
        panelRows: [
          { label: 'الواصلون', value: '27' },
          { label: 'ملفات معلقة', value: '5' },
          { label: 'متوسط الانتظار', value: '8 min' },
        ],
      },
      {
        id: 'reception-orientation',
        label: 'مركز التوجيه',
        description: 'توجيه الخدمات وارشاد الفرز للزوار.',
        color: '#38bdf8',
        activeColor: '#0284c7',
        position: [0, 1.2, -2.1],
        size: [3.9, 2.4, 3.1],
        focus: {
          position: [0, 4.1, 7.6],
          target: [0, 1.2, -2.1],
        },
        panelRows: [
          { label: 'توجيهات مفتوحة', value: '11' },
          { label: 'حالات اولوية', value: '3' },
          { label: 'تصعيدات', value: '1' },
        ],
      },
      {
        id: 'reception-appointments',
        label: 'مكتب المواعيد',
        description: 'جدولة المواعيد واعادة توزيع الفتحات.',
        color: '#8b5cf6',
        activeColor: '#6d28d9',
        position: [4.2, 1.2, 1.2],
        size: [3.6, 2.4, 2.9],
        focus: {
          position: [4.2, 4, 8],
          target: [4.2, 1.2, 1.2],
        },
        panelRows: [
          { label: 'فتحات اليوم', value: '43' },
          { label: 'اعادة جدولة', value: '6' },
          { label: 'خطر عدم الحضور', value: 'Low' },
        ],
      },
    ],
  },
};

const ReceptionWorkspace3D = () => {
  const { lang } = useLanguage();
  const page = useMemo(() => byLang[lang] || byLang.fr, [lang]);

  return (
    <WorkspaceSceneShell
      title={page.title}
      roleLabel={page.roleLabel}
      summary={page.summary}
      zones={page.zones}
      backPath="/receptionniste"
      roleKey="receptionniste"
    />
  );
};

export default ReceptionWorkspace3D;
