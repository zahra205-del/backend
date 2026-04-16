import { useMemo } from 'react';
import WorkspaceSceneShell from './WorkspaceSceneShell';
import { useLanguage } from '../../../context/LanguageContext';

const byLang = {
  fr: {
    title: 'Espace 3D infirmier',
    roleLabel: 'infirmier',
    summary: 'Espace de soins infirmiers axe sur le suivi patient et le flux des medicaments.',
    zones: [
      {
        id: 'nurse-station',
        label: 'Poste infirmier',
        description: 'Tableau de triage, transmission et supervision continue.',
        color: '#06b6d4',
        activeColor: '#0e7490',
        position: [-4.1, 1.2, 1],
        size: [3.8, 2.4, 3],
        focus: {
          position: [-4.1, 4, 8.2],
          target: [-4.1, 1.2, 1],
        },
        panelRows: [
          { label: 'Patients surveilles', value: '21' },
          { label: 'Constantes dues', value: '7' },
          { label: 'Escalades', value: '2' },
        ],
      },
      {
        id: 'nurse-ward-a',
        label: 'Salle A',
        description: 'Zone de suivi au lit avec verification medicamenteuse.',
        color: '#f59e0b',
        activeColor: '#b45309',
        position: [0, 1.2, -2.4],
        size: [4, 2.4, 3.2],
        focus: {
          position: [0.1, 4.1, 7.7],
          target: [0, 1.2, -2.4],
        },
        panelRows: [
          { label: 'Lits occupes', value: '13/16' },
          { label: 'Medicaments en attente', value: '9' },
          { label: 'Sorties', value: '2 prevues' },
        ],
      },
      {
        id: 'nurse-meds',
        label: 'Zone medicaments',
        description: 'Point de preparation des doses et distribution controlee.',
        color: '#10b981',
        activeColor: '#047857',
        position: [4.2, 1.2, 1.1],
        size: [3.7, 2.4, 3],
        focus: {
          position: [4.2, 3.9, 8.1],
          target: [4.2, 1.2, 1.1],
        },
        panelRows: [
          { label: 'Doses preparees', value: '34' },
          { label: 'Meds controles', value: '6' },
          { label: 'Alertes stock', value: '1' },
        ],
      },
    ],
  },
  en: {
    title: 'Nurse 3D workspace',
    roleLabel: 'nurse',
    summary: 'Nursing operations workspace focused on bedside care and medication flow.',
    zones: [
      {
        id: 'nurse-station',
        label: 'Nurse station',
        description: 'Triage board, handover, and continuous supervision desk.',
        color: '#06b6d4',
        activeColor: '#0e7490',
        position: [-4.1, 1.2, 1],
        size: [3.8, 2.4, 3],
        focus: {
          position: [-4.1, 4, 8.2],
          target: [-4.1, 1.2, 1],
        },
        panelRows: [
          { label: 'Patients monitored', value: '21' },
          { label: 'Vitals due', value: '7' },
          { label: 'Escalations', value: '2' },
        ],
      },
      {
        id: 'nurse-ward-a',
        label: 'Ward A',
        description: 'Bedside follow-up zone with medication verification.',
        color: '#f59e0b',
        activeColor: '#b45309',
        position: [0, 1.2, -2.4],
        size: [4, 2.4, 3.2],
        focus: {
          position: [0.1, 4.1, 7.7],
          target: [0, 1.2, -2.4],
        },
        panelRows: [
          { label: 'Occupied beds', value: '13/16' },
          { label: 'Meds pending', value: '9' },
          { label: 'Discharges', value: '2 planned' },
        ],
      },
      {
        id: 'nurse-meds',
        label: 'Medication bay',
        description: 'Dose preparation and controlled distribution point.',
        color: '#10b981',
        activeColor: '#047857',
        position: [4.2, 1.2, 1.1],
        size: [3.7, 2.4, 3],
        focus: {
          position: [4.2, 3.9, 8.1],
          target: [4.2, 1.2, 1.1],
        },
        panelRows: [
          { label: 'Prepared doses', value: '34' },
          { label: 'Controlled meds', value: '6' },
          { label: 'Stock warnings', value: '1' },
        ],
      },
    ],
  },
  ar: {
    title: 'مساحة التمريض ثلاثية الابعاد',
    roleLabel: 'تمريض',
    summary: 'مساحة عمليات تمريض تركز على رعاية السرير وتدفق الادوية.',
    zones: [
      {
        id: 'nurse-station',
        label: 'محطة التمريض',
        description: 'لوحة فرز وتسليم ومكتب اشراف مستمر.',
        color: '#06b6d4',
        activeColor: '#0e7490',
        position: [-4.1, 1.2, 1],
        size: [3.8, 2.4, 3],
        focus: {
          position: [-4.1, 4, 8.2],
          target: [-4.1, 1.2, 1],
        },
        panelRows: [
          { label: 'مرضى تحت المراقبة', value: '21' },
          { label: 'قياسات مستحقة', value: '7' },
          { label: 'تصعيدات', value: '2' },
        ],
      },
      {
        id: 'nurse-ward-a',
        label: 'الجناح A',
        description: 'منطقة متابعة سريرية مع تحقق الدواء.',
        color: '#f59e0b',
        activeColor: '#b45309',
        position: [0, 1.2, -2.4],
        size: [4, 2.4, 3.2],
        focus: {
          position: [0.1, 4.1, 7.7],
          target: [0, 1.2, -2.4],
        },
        panelRows: [
          { label: 'اسرة مشغولة', value: '13/16' },
          { label: 'ادوية معلقة', value: '9' },
          { label: 'خروج', value: '2 مخطط' },
        ],
      },
      {
        id: 'nurse-meds',
        label: 'منطقة الادوية',
        description: 'نقطة تحضير الجرعات والتوزيع المنضبط.',
        color: '#10b981',
        activeColor: '#047857',
        position: [4.2, 1.2, 1.1],
        size: [3.7, 2.4, 3],
        focus: {
          position: [4.2, 3.9, 8.1],
          target: [4.2, 1.2, 1.1],
        },
        panelRows: [
          { label: 'جرعات محضرة', value: '34' },
          { label: 'ادوية مراقبة', value: '6' },
          { label: 'تحذيرات مخزون', value: '1' },
        ],
      },
    ],
  },
};

const NurseWorkspace3D = () => {
  const { lang } = useLanguage();
  const page = useMemo(() => byLang[lang] || byLang.fr, [lang]);

  return (
    <WorkspaceSceneShell
      title={page.title}
      roleLabel={page.roleLabel}
      summary={page.summary}
      zones={page.zones}
      backPath="/infirmiere"
      roleKey="infirmiere"
    />
  );
};

export default NurseWorkspace3D;
