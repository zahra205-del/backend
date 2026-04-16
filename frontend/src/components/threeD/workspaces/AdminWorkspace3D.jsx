import { useMemo } from 'react';
import WorkspaceSceneShell from './WorkspaceSceneShell';
import { useLanguage } from '../../../context/LanguageContext';

const byLang = {
  fr: {
    title: 'Espace 3D administrateur',
    roleLabel: 'admin',
    summary: 'Vue de commande isolee pour l administration. Cliquez sur une salle pour entrer et inspecter les donnees du role.',
    zones: [
      {
        id: 'admin-control',
        label: 'Controle des operations',
        description: 'Tableau des operations en direct et coordination des incidents.',
        color: '#38bdf8',
        activeColor: '#0284c7',
        position: [-4.2, 1.2, 1.2],
        size: [3.6, 2.4, 3],
        focus: {
          position: [-4.1, 4, 8.2],
          target: [-4.2, 1.1, 1.2],
        },
        panelRows: [
          { label: 'Moniteurs', value: '12' },
          { label: 'Alertes', value: '03 actives' },
          { label: 'SLA', value: '98.6%' },
        ],
      },
      {
        id: 'admin-security',
        label: 'Coffre securite',
        description: 'Salle de securite identite, audit et application des politiques.',
        color: '#6366f1',
        activeColor: '#4338ca',
        position: [0, 1.2, -2.2],
        size: [3.8, 2.4, 3.2],
        focus: {
          position: [0.2, 4.2, 7.6],
          target: [0, 1.2, -2.2],
        },
        panelRows: [
          { label: 'Evenements audit', value: '145 aujourd hui' },
          { label: 'Statut MFA', value: 'Impose' },
          { label: 'Score risque', value: 'Faible' },
        ],
      },
      {
        id: 'admin-resources',
        label: 'Planification ressources',
        description: 'Zone de planification des lits, du stock et des effectifs.',
        color: '#14b8a6',
        activeColor: '#0f766e',
        position: [4.4, 1.2, 1.1],
        size: [3.6, 2.4, 3],
        focus: {
          position: [4.3, 4.1, 8.3],
          target: [4.4, 1.2, 1.1],
        },
        panelRows: [
          { label: 'Occupation lits', value: '71%' },
          { label: 'Stock faible', value: '5 produits' },
          { label: 'Equipes', value: 'Stable' },
        ],
      },
    ],
  },
  en: {
    title: 'Admin 3D workspace',
    roleLabel: 'admin',
    summary: 'Isolated command view for administration. Click a room to enter and inspect role-specific data.',
    zones: [
      {
        id: 'admin-control',
        label: 'Operations control',
        description: 'Live operations board and incident coordination.',
        color: '#38bdf8',
        activeColor: '#0284c7',
        position: [-4.2, 1.2, 1.2],
        size: [3.6, 2.4, 3],
        focus: {
          position: [-4.1, 4, 8.2],
          target: [-4.2, 1.1, 1.2],
        },
        panelRows: [
          { label: 'Monitors', value: '12' },
          { label: 'Alerts', value: '03 active' },
          { label: 'SLA', value: '98.6%' },
        ],
      },
      {
        id: 'admin-security',
        label: 'Security vault',
        description: 'Identity security, audit, and policy enforcement room.',
        color: '#6366f1',
        activeColor: '#4338ca',
        position: [0, 1.2, -2.2],
        size: [3.8, 2.4, 3.2],
        focus: {
          position: [0.2, 4.2, 7.6],
          target: [0, 1.2, -2.2],
        },
        panelRows: [
          { label: 'Audit events', value: '145 today' },
          { label: 'MFA status', value: 'Enforced' },
          { label: 'Risk score', value: 'Low' },
        ],
      },
      {
        id: 'admin-resources',
        label: 'Resource planning',
        description: 'Bed occupancy, stock, and staffing planning area.',
        color: '#14b8a6',
        activeColor: '#0f766e',
        position: [4.4, 1.2, 1.1],
        size: [3.6, 2.4, 3],
        focus: {
          position: [4.3, 4.1, 8.3],
          target: [4.4, 1.2, 1.1],
        },
        panelRows: [
          { label: 'Bed occupancy', value: '71%' },
          { label: 'Low stock', value: '5 products' },
          { label: 'Staff shifts', value: 'Stable' },
        ],
      },
    ],
  },
  ar: {
    title: 'مساحة الادارة ثلاثية الابعاد',
    roleLabel: 'ادارة',
    summary: 'عرض قيادة معزول للادارة. انقر على غرفة للدخول وفحص بيانات الدور.',
    zones: [
      {
        id: 'admin-control',
        label: 'التحكم في العمليات',
        description: 'لوحة عمليات مباشرة وتنسيق الحوادث.',
        color: '#38bdf8',
        activeColor: '#0284c7',
        position: [-4.2, 1.2, 1.2],
        size: [3.6, 2.4, 3],
        focus: {
          position: [-4.1, 4, 8.2],
          target: [-4.2, 1.1, 1.2],
        },
        panelRows: [
          { label: 'الشاشات', value: '12' },
          { label: 'التنبيهات', value: '03 نشطة' },
          { label: 'SLA', value: '98.6%' },
        ],
      },
      {
        id: 'admin-security',
        label: 'خزنة الامن',
        description: 'غرفة امن الهوية والتدقيق وتطبيق السياسات.',
        color: '#6366f1',
        activeColor: '#4338ca',
        position: [0, 1.2, -2.2],
        size: [3.8, 2.4, 3.2],
        focus: {
          position: [0.2, 4.2, 7.6],
          target: [0, 1.2, -2.2],
        },
        panelRows: [
          { label: 'احداث التدقيق', value: '145 اليوم' },
          { label: 'حالة MFA', value: 'مفروض' },
          { label: 'درجة المخاطر', value: 'منخفض' },
        ],
      },
      {
        id: 'admin-resources',
        label: 'تخطيط الموارد',
        description: 'منطقة تخطيط الاسرة والمخزون والموظفين.',
        color: '#14b8a6',
        activeColor: '#0f766e',
        position: [4.4, 1.2, 1.1],
        size: [3.6, 2.4, 3],
        focus: {
          position: [4.3, 4.1, 8.3],
          target: [4.4, 1.2, 1.1],
        },
        panelRows: [
          { label: 'اشغال الاسرة', value: '71%' },
          { label: 'مخزون منخفض', value: '5 منتجات' },
          { label: 'المناوبات', value: 'مستقر' },
        ],
      },
    ],
  },
};

const AdminWorkspace3D = () => {
  const { lang } = useLanguage();
  const page = useMemo(() => byLang[lang] || byLang.fr, [lang]);

  return (
    <WorkspaceSceneShell
      title={page.title}
      roleLabel={page.roleLabel}
      summary={page.summary}
      zones={page.zones}
      backPath="/admin"
      roleKey="admin"
    />
  );
};

export default AdminWorkspace3D;
