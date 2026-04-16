import { useMemo } from 'react';
import WorkspaceSceneShell from './WorkspaceSceneShell';
import { useLanguage } from '../../../context/LanguageContext';

const byLang = {
  fr: {
    title: 'Espace 3D medecin',
    roleLabel: 'medecin',
    summary: 'Environnement clinique isole. Aucune scene globale de l hopital n est chargee pour ce role.',
    zones: [
      {
        id: 'doctor-consultation',
        label: 'Salle de consultation',
        description: 'Salle privee de consultation et de revue patient.',
        color: '#0ea5e9',
        activeColor: '#0369a1',
        position: [-4.4, 1.2, 1.3],
        size: [3.4, 2.4, 2.8],
        focus: {
          position: [-4.3, 3.8, 7.8],
          target: [-4.4, 1.2, 1.3],
        },
        panelRows: [
          { label: 'Patients du jour', value: '18' },
          { label: 'Prochaine visite', value: '11:20' },
          { label: 'File d attente', value: '4 en attente' },
        ],
      },
      {
        id: 'doctor-diagnostics',
        label: 'Zone de diagnostic',
        description: 'Poste labo et imagerie pour la prise de decision medicale.',
        color: '#8b5cf6',
        activeColor: '#6d28d9',
        position: [0, 1.2, -2.1],
        size: [3.9, 2.4, 3.2],
        focus: {
          position: [0, 4.2, 7.5],
          target: [0, 1.2, -2.1],
        },
        panelRows: [
          { label: 'Resultats en attente', value: '6' },
          { label: 'Alertes critiques', value: '1' },
          { label: 'Dossiers revus', value: '23' },
        ],
      },
      {
        id: 'doctor-treatment',
        label: 'Planification du traitement',
        description: 'Zone de planification therapeutique et ajustement des prescriptions.',
        color: '#22c55e',
        activeColor: '#15803d',
        position: [4.3, 1.2, 1.2],
        size: [3.5, 2.4, 3],
        focus: {
          position: [4.3, 3.9, 8],
          target: [4.3, 1.2, 1.2],
        },
        panelRows: [
          { label: 'Plans actifs', value: '14' },
          { label: 'Renouvellements', value: '8' },
          { label: 'Suivi', value: 'Aujourd hui' },
        ],
      },
    ],
  },
  en: {
    title: 'Doctor 3D workspace',
    roleLabel: 'doctor',
    summary: 'Clinical-only environment. No global hospital scene is loaded for this role.',
    zones: [
      {
        id: 'doctor-consultation',
        label: 'Consultation room',
        description: 'Private consultation and patient review room.',
        color: '#0ea5e9',
        activeColor: '#0369a1',
        position: [-4.4, 1.2, 1.3],
        size: [3.4, 2.4, 2.8],
        focus: {
          position: [-4.3, 3.8, 7.8],
          target: [-4.4, 1.2, 1.3],
        },
        panelRows: [
          { label: 'Patients today', value: '18' },
          { label: 'Next visit', value: '11:20' },
          { label: 'Queue', value: '4 waiting' },
        ],
      },
      {
        id: 'doctor-diagnostics',
        label: 'Diagnostics bay',
        description: 'Lab and imaging review station for doctor decisions.',
        color: '#8b5cf6',
        activeColor: '#6d28d9',
        position: [0, 1.2, -2.1],
        size: [3.9, 2.4, 3.2],
        focus: {
          position: [0, 4.2, 7.5],
          target: [0, 1.2, -2.1],
        },
        panelRows: [
          { label: 'Pending results', value: '6' },
          { label: 'Critical alerts', value: '1' },
          { label: 'Reviewed', value: '23' },
        ],
      },
      {
        id: 'doctor-treatment',
        label: 'Treatment planning',
        description: 'Therapy planning and prescription adjustment zone.',
        color: '#22c55e',
        activeColor: '#15803d',
        position: [4.3, 1.2, 1.2],
        size: [3.5, 2.4, 3],
        focus: {
          position: [4.3, 3.9, 8],
          target: [4.3, 1.2, 1.2],
        },
        panelRows: [
          { label: 'Active plans', value: '14' },
          { label: 'Renewals', value: '8' },
          { label: 'Follow-up', value: 'Today' },
        ],
      },
    ],
  },
  ar: {
    title: 'مساحة الطبيب ثلاثية الابعاد',
    roleLabel: 'طبيب',
    summary: 'بيئة سريرية معزولة. لا يتم تحميل المشهد العام للمستشفى لهذا الدور.',
    zones: [
      {
        id: 'doctor-consultation',
        label: 'غرفة الاستشارة',
        description: 'غرفة خاصة للاستشارة ومراجعة المريض.',
        color: '#0ea5e9',
        activeColor: '#0369a1',
        position: [-4.4, 1.2, 1.3],
        size: [3.4, 2.4, 2.8],
        focus: {
          position: [-4.3, 3.8, 7.8],
          target: [-4.4, 1.2, 1.3],
        },
        panelRows: [
          { label: 'مرضى اليوم', value: '18' },
          { label: 'الزيارة القادمة', value: '11:20' },
          { label: 'الطابور', value: '4 في الانتظار' },
        ],
      },
      {
        id: 'doctor-diagnostics',
        label: 'منطقة التشخيص',
        description: 'محطة المراجعة المخبرية والتصوير لاتخاذ القرار الطبي.',
        color: '#8b5cf6',
        activeColor: '#6d28d9',
        position: [0, 1.2, -2.1],
        size: [3.9, 2.4, 3.2],
        focus: {
          position: [0, 4.2, 7.5],
          target: [0, 1.2, -2.1],
        },
        panelRows: [
          { label: 'نتائج معلقة', value: '6' },
          { label: 'تنبيهات حرجة', value: '1' },
          { label: 'ملفات تمت مراجعتها', value: '23' },
        ],
      },
      {
        id: 'doctor-treatment',
        label: 'تخطيط العلاج',
        description: 'منطقة تخطيط العلاج وتعديل الوصفات الطبية.',
        color: '#22c55e',
        activeColor: '#15803d',
        position: [4.3, 1.2, 1.2],
        size: [3.5, 2.4, 3],
        focus: {
          position: [4.3, 3.9, 8],
          target: [4.3, 1.2, 1.2],
        },
        panelRows: [
          { label: 'خطط نشطة', value: '14' },
          { label: 'تجديدات', value: '8' },
          { label: 'متابعة', value: 'اليوم' },
        ],
      },
    ],
  },
};

const DoctorWorkspace3D = () => {
  const { lang } = useLanguage();
  const page = useMemo(() => byLang[lang] || byLang.fr, [lang]);

  return (
    <WorkspaceSceneShell
      title={page.title}
      roleLabel={page.roleLabel}
      summary={page.summary}
      zones={page.zones}
      backPath="/medecin"
      roleKey="medecin"
    />
  );
};

export default DoctorWorkspace3D;
