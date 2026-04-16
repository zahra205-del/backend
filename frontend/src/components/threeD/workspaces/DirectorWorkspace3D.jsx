import { useMemo } from 'react';
import WorkspaceSceneShell from './WorkspaceSceneShell';
import { useLanguage } from '../../../context/LanguageContext';

const byLang = {
  fr: {
    title: 'Espace 3D directeur',
    roleLabel: 'directeur',
    summary: 'Environnement 3D executive pour la strategie, les alertes et la supervision operationnelle.',
    zones: [
      {
        id: 'director-kpi',
        label: 'Theatre KPI',
        description: 'Indicateurs strategiques et cockpit de performance hospitaliere.',
        color: '#0ea5e9',
        activeColor: '#0369a1',
        position: [-4.3, 1.2, 1.1],
        size: [3.6, 2.4, 3],
        focus: {
          position: [-4.3, 4.1, 8.2],
          target: [-4.3, 1.2, 1.1],
        },
        panelRows: [
          { label: 'Occupation', value: '74%' },
          { label: 'Flux', value: '+5.2%' },
          { label: 'Satisfaction', value: '92/100' },
        ],
      },
      {
        id: 'director-alerts',
        label: 'Risques et alertes',
        description: 'Panneau de risques inter-services avec suivi des escalades.',
        color: '#ef4444',
        activeColor: '#b91c1c',
        position: [0, 1.2, -2.2],
        size: [3.8, 2.4, 3.2],
        focus: {
          position: [0.1, 4.2, 7.7],
          target: [0, 1.2, -2.2],
        },
        panelRows: [
          { label: 'Risque eleve', value: '2 services' },
          { label: 'Incidents actifs', value: '4' },
          { label: 'SLA reponse', value: 'Sur la cible' },
        ],
      },
      {
        id: 'director-ops',
        label: 'Planification operations',
        description: 'Espace de planification capacitaire et ordonnancement inter-roles.',
        color: '#14b8a6',
        activeColor: '#0f766e',
        position: [4.3, 1.2, 1.1],
        size: [3.6, 2.4, 3],
        focus: {
          position: [4.3, 4, 8.1],
          target: [4.3, 1.2, 1.1],
        },
        panelRows: [
          { label: 'Shifts prets', value: '96%' },
          { label: 'Stock critique', value: '5' },
          { label: 'Admissions', value: 'Stable' },
        ],
      },
    ],
  },
  en: {
    title: 'Director 3D workspace',
    roleLabel: 'director',
    summary: 'Executive-only 3D environment for strategy, alerts, and operations supervision.',
    zones: [
      {
        id: 'director-kpi',
        label: 'KPI theater',
        description: 'Strategic indicators and hospital performance cockpit.',
        color: '#0ea5e9',
        activeColor: '#0369a1',
        position: [-4.3, 1.2, 1.1],
        size: [3.6, 2.4, 3],
        focus: {
          position: [-4.3, 4.1, 8.2],
          target: [-4.3, 1.2, 1.1],
        },
        panelRows: [
          { label: 'Occupancy', value: '74%' },
          { label: 'Throughput', value: '+5.2%' },
          { label: 'Satisfaction', value: '92/100' },
        ],
      },
      {
        id: 'director-alerts',
        label: 'Risk and alerts',
        description: 'Cross-service risk panel with escalation tracking.',
        color: '#ef4444',
        activeColor: '#b91c1c',
        position: [0, 1.2, -2.2],
        size: [3.8, 2.4, 3.2],
        focus: {
          position: [0.1, 4.2, 7.7],
          target: [0, 1.2, -2.2],
        },
        panelRows: [
          { label: 'High risk', value: '2 services' },
          { label: 'Active incidents', value: '4' },
          { label: 'Response SLA', value: 'On track' },
        ],
      },
      {
        id: 'director-ops',
        label: 'Operations planning',
        description: 'Capacity planning and cross-role scheduling space.',
        color: '#14b8a6',
        activeColor: '#0f766e',
        position: [4.3, 1.2, 1.1],
        size: [3.6, 2.4, 3],
        focus: {
          position: [4.3, 4, 8.1],
          target: [4.3, 1.2, 1.1],
        },
        panelRows: [
          { label: 'Shifts ready', value: '96%' },
          { label: 'Critical stock', value: '5' },
          { label: 'Admissions', value: 'Stable' },
        ],
      },
    ],
  },
  ar: {
    title: 'مساحة المدير ثلاثية الابعاد',
    roleLabel: 'مدير',
    summary: 'بيئة تنفيذية ثلاثية الابعاد للاستراتيجية والتنبيهات ومراقبة العمليات.',
    zones: [
      {
        id: 'director-kpi',
        label: 'مسرح المؤشرات',
        description: 'مؤشرات استراتيجية ولوحة اداء المستشفى.',
        color: '#0ea5e9',
        activeColor: '#0369a1',
        position: [-4.3, 1.2, 1.1],
        size: [3.6, 2.4, 3],
        focus: {
          position: [-4.3, 4.1, 8.2],
          target: [-4.3, 1.2, 1.1],
        },
        panelRows: [
          { label: 'الاشغال', value: '74%' },
          { label: 'التدفق', value: '+5.2%' },
          { label: 'الرضا', value: '92/100' },
        ],
      },
      {
        id: 'director-alerts',
        label: 'المخاطر والتنبيهات',
        description: 'لوحة مخاطر عابرة للخدمات مع تتبع التصعيد.',
        color: '#ef4444',
        activeColor: '#b91c1c',
        position: [0, 1.2, -2.2],
        size: [3.8, 2.4, 3.2],
        focus: {
          position: [0.1, 4.2, 7.7],
          target: [0, 1.2, -2.2],
        },
        panelRows: [
          { label: 'خطر مرتفع', value: '2 خدمات' },
          { label: 'حوادث نشطة', value: '4' },
          { label: 'SLA الاستجابة', value: 'ضمن الهدف' },
        ],
      },
      {
        id: 'director-ops',
        label: 'تخطيط العمليات',
        description: 'مساحة تخطيط السعة وجدولة الادوار.',
        color: '#14b8a6',
        activeColor: '#0f766e',
        position: [4.3, 1.2, 1.1],
        size: [3.6, 2.4, 3],
        focus: {
          position: [4.3, 4, 8.1],
          target: [4.3, 1.2, 1.1],
        },
        panelRows: [
          { label: 'مناوبات جاهزة', value: '96%' },
          { label: 'مخزون حرج', value: '5' },
          { label: 'الادخالات', value: 'مستقر' },
        ],
      },
    ],
  },
};

const DirectorWorkspace3D = () => {
  const { lang } = useLanguage();
  const page = useMemo(() => byLang[lang] || byLang.fr, [lang]);

  return (
    <WorkspaceSceneShell
      title={page.title}
      roleLabel={page.roleLabel}
      summary={page.summary}
      zones={page.zones}
      backPath="/directeur"
      roleKey="directeur"
    />
  );
};

export default DirectorWorkspace3D;
