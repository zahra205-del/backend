import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { useLanguage } from '../../../context/LanguageContext';

const uiText = {
  fr: {
    roleWorkspace: 'Espace 3D du role',
    activeRole: 'Role actif',
    clickDoorDetails: 'Cliquez sur la porte d une salle pour entrer et afficher ses details.',
    zone: 'Zone',
    insideRoom: 'Vous etes a l interieur de la salle',
    outsideRoom: 'Vue exterieure de la salle',
    occupants: 'Occupants simules',
    roomDetails: 'Details salle',
    backToDashboard: 'Retour au dashboard',
    exitRoom: 'Sortir de la salle',
    enterRoom: 'Entrer dans la salle',
    resetCamera: 'Reinitialiser la camera',
    clickDoorToEnter: 'Cliquez sur la porte pour entrer',
    liveRoomData: 'Donnees salle en direct',
    presencePrefix: 'Presence',
    unknownPresence: 'non renseignee',
    personSingular: 'personne',
    personPlural: 'personnes',
    themeDetails: {
      clinical: ['Materiel: table examen, monitorage, poste medecin', 'Confort: eclairage clinique doux'],
      care: ['Materiel: lit patient, chariot soins, monitorage', 'Hygiene: point desinfection actif'],
      reception: ['Materiel: borne accueil, file orientation, affichage dynamique', 'Service: aide administrative disponible'],
      ops: ['Materiel: mur ecrans, console supervision, tableau incidents', 'Securite: acces controle actif'],
      generic: ['Materiel: poste de travail et signaletique', 'Ambiance: zone operationnelle active'],
    },
  },
  en: {
    roleWorkspace: 'Role 3D workspace',
    activeRole: 'Active role',
    clickDoorDetails: 'Click a room door to enter and display details.',
    zone: 'Zone',
    insideRoom: 'You are inside the room',
    outsideRoom: 'Outside view of the room',
    occupants: 'Simulated occupants',
    roomDetails: 'Room details',
    backToDashboard: 'Back to dashboard',
    exitRoom: 'Exit room',
    enterRoom: 'Enter room',
    resetCamera: 'Reset camera',
    clickDoorToEnter: 'Click door to enter',
    liveRoomData: 'Live room data',
    presencePrefix: 'Presence',
    unknownPresence: 'not specified',
    personSingular: 'person',
    personPlural: 'people',
    themeDetails: {
      clinical: ['Equipment: exam table, monitoring, doctor station', 'Comfort: soft clinical lighting'],
      care: ['Equipment: patient bed, care cart, monitoring', 'Hygiene: active disinfection point'],
      reception: ['Equipment: front desk kiosk, orientation queue, dynamic display', 'Service: administrative support available'],
      ops: ['Equipment: wall displays, supervision console, incident board', 'Security: controlled access active'],
      generic: ['Equipment: workstation and signage', 'Ambience: active operational area'],
    },
  },
  ar: {
    roleWorkspace: 'مساحة الدور ثلاثية الابعاد',
    activeRole: 'الدور النشط',
    clickDoorDetails: 'انقر على باب الغرفة للدخول وعرض التفاصيل.',
    zone: 'المنطقة',
    insideRoom: 'انت داخل الغرفة',
    outsideRoom: 'عرض خارجي للغرفة',
    occupants: 'الاشخاص بالمحاكاة',
    roomDetails: 'تفاصيل الغرفة',
    backToDashboard: 'العودة الى لوحة التحكم',
    exitRoom: 'الخروج من الغرفة',
    enterRoom: 'الدخول الى الغرفة',
    resetCamera: 'اعادة ضبط الكاميرا',
    clickDoorToEnter: 'انقر على الباب للدخول',
    liveRoomData: 'بيانات الغرفة المباشرة',
    presencePrefix: 'التواجد',
    unknownPresence: 'غير متوفر',
    personSingular: 'شخص',
    personPlural: 'اشخاص',
    themeDetails: {
      clinical: ['المعدات: طاولة فحص ومراقبة ومحطة طبيب', 'الراحة: اضاءة سريرية هادئة'],
      care: ['المعدات: سرير مريض وعربة رعاية ومراقبة', 'النظافة: نقطة تعقيم نشطة'],
      reception: ['المعدات: منصة استقبال وطابور توجيه وشاشة ديناميكية', 'الخدمة: مساعدة ادارية متوفرة'],
      ops: ['المعدات: جدار شاشات ومنصة اشراف ولوحة حوادث', 'الامن: وصول مراقب نشط'],
      generic: ['المعدات: محطة عمل ولافتات', 'البيئة: منطقة تشغيل نشطة'],
    },
  },
};

const BASE_CAMERA = {
  position: [0, 7.5, 15],
  target: [0, 1.4, 0],
};

const buildOutsideFocus = (zone) => {
  if (!zone) {
    return BASE_CAMERA;
  }

  const [x, , z] = zone.position;
  const [, height, depth] = zone.size;

  return {
    position: [x, Math.max(3.8, height + 1.9), z + depth * 2.2],
    target: [x, 1.2, z],
  };
};

const buildInsideFocus = (zone) => {
  if (!zone) {
    return BASE_CAMERA;
  }

  const [x, , z] = zone.position;
  const [, height, depth] = zone.size;

  return {
    position: [x, Math.max(2.05, Math.min(2.45, height * 0.94)), z + depth * 0.58],
    target: [x, Math.max(1.18, Math.min(1.42, height * 0.58)), z - depth * 0.16],
  };
};

const personPalette = {
  doctor: '#2563eb',
  nurse: '#0f766e',
  patient: '#f59e0b',
  receptionist: '#7c3aed',
  admin: '#334155',
  staff: '#0ea5e9',
};

const roleScenePresets = {
  admin: {
    background: '#dbe8f4',
    ground: '#d7e6f6',
    pillar: '#bfcee3',
    ambient: 0.56,
    directional: 1.08,
  },
  directeur: {
    background: '#d8edf7',
    ground: '#d2e9f5',
    pillar: '#b9d6e6',
    ambient: 0.54,
    directional: 1.06,
  },
  medecin: {
    background: '#e4ecfa',
    ground: '#deebfb',
    pillar: '#c7d6ea',
    ambient: 0.55,
    directional: 1.05,
  },
  infirmiere: {
    background: '#e2f2ee',
    ground: '#dbefe9',
    pillar: '#bfd8d0',
    ambient: 0.58,
    directional: 1.03,
  },
  receptionniste: {
    background: '#e9f0fb',
    ground: '#e1ebf8',
    pillar: '#c6d4e8',
    ambient: 0.55,
    directional: 1.04,
  },
  patient: {
    background: '#e9f5f2',
    ground: '#e3f1ed',
    pillar: '#c4dcd5',
    ambient: 0.6,
    directional: 0.98,
  },
  default: {
    background: '#e2e8f0',
    ground: '#dbeafe',
    pillar: '#cbd5e1',
    ambient: 0.52,
    directional: 1.05,
  },
};

const zoneInteriorProfileById = {
  'admin-control': 'command',
  'admin-security': 'security',
  'admin-resources': 'planning',
  'director-kpi': 'kpi',
  'director-alerts': 'alerts',
  'director-ops': 'planning',
  'doctor-consultation': 'consult',
  'doctor-diagnostics': 'diagnostic',
  'doctor-treatment': 'treatment',
  'nurse-station': 'care-desk',
  'nurse-ward-a': 'ward',
  'nurse-meds': 'med-prep',
  'reception-checkin': 'checkin',
  'reception-orientation': 'orientation',
  'reception-appointments': 'appointments',
  'patient-checkin': 'patient-checkin',
  'patient-waiting': 'lounge',
  'patient-consult-room': 'patient-consult',
};

const zonePeopleById = {
  'admin-control': [
    { id: 'admin-control-lead', role: 'admin', name: 'Coordination', position: [-0.62, 0, -0.4], lookAt: 0.15 },
    { id: 'admin-control-analyst', role: 'staff', name: 'Analyste SI', position: [0.58, 0, -0.34], lookAt: -0.12 },
  ],
  'admin-security': [
    { id: 'admin-security-chief', role: 'admin', name: 'RSSI', position: [-0.54, 0, -0.44], lookAt: 0.1 },
    { id: 'admin-security-op', role: 'staff', name: 'Audit', position: [0.5, 0, -0.34], lookAt: -0.2 },
  ],
  'admin-resources': [
    { id: 'admin-resource-manager', role: 'admin', name: 'Planning', position: [-0.58, 0, -0.38], lookAt: 0.14 },
    { id: 'admin-resource-ops', role: 'staff', name: 'Capacite', position: [0.62, 0, -0.28], lookAt: -0.15 },
  ],
  'director-kpi': [
    { id: 'director-kpi-director', role: 'admin', name: 'Directeur', position: [-0.52, 0, -0.38], lookAt: 0.08 },
    { id: 'director-kpi-analyst', role: 'staff', name: 'Data Analyst', position: [0.58, 0, -0.3], lookAt: -0.1 },
  ],
  'director-alerts': [
    { id: 'director-alerts-supervisor', role: 'admin', name: 'Supervision', position: [-0.62, 0, -0.42], lookAt: 0.15 },
    { id: 'director-alerts-staff', role: 'staff', name: 'Escalade', position: [0.56, 0, -0.28], lookAt: -0.16 },
  ],
  'director-ops': [
    { id: 'director-ops-pmo', role: 'admin', name: 'PMO', position: [-0.56, 0, -0.36], lookAt: 0.1 },
    { id: 'director-ops-coord', role: 'staff', name: 'Coordination', position: [0.6, 0, -0.3], lookAt: -0.18 },
  ],
  'doctor-consultation': [
    { id: 'doctor-consult-main', role: 'doctor', name: 'Medecin', position: [-0.58, 0, -0.5], lookAt: 0.2 },
    { id: 'doctor-consult-patient', role: 'patient', name: 'Patient', position: [0.56, 0, -0.4], lookAt: -0.26 },
  ],
  'doctor-diagnostics': [
    { id: 'doctor-diag-main', role: 'doctor', name: 'Diagnostic', position: [-0.56, 0, -0.44], lookAt: 0.12 },
    { id: 'doctor-diag-tech', role: 'staff', name: 'Technicien', position: [0.54, 0, -0.32], lookAt: -0.16 },
  ],
  'doctor-treatment': [
    { id: 'doctor-treatment-main', role: 'doctor', name: 'Traitement', position: [-0.6, 0, -0.4], lookAt: 0.18 },
    { id: 'doctor-treatment-nurse', role: 'nurse', name: 'Infirmier', position: [0.58, 0, -0.34], lookAt: -0.2 },
  ],
  'nurse-station': [
    { id: 'nurse-station-lead', role: 'nurse', name: 'Referent', position: [-0.58, 0, -0.4], lookAt: 0.16 },
    { id: 'nurse-station-peer', role: 'nurse', name: 'Equipe', position: [0.6, 0, -0.3], lookAt: -0.2 },
  ],
  'nurse-ward-a': [
    { id: 'nurse-ward-care', role: 'nurse', name: 'Soin', position: [-0.62, 0, -0.44], lookAt: 0.2 },
    { id: 'nurse-ward-patient', role: 'patient', name: 'Hospitalise', position: [0.08, 0, -0.08], lookAt: Math.PI },
  ],
  'nurse-meds': [
    { id: 'nurse-meds-rn', role: 'nurse', name: 'Preparation', position: [-0.54, 0, -0.36], lookAt: 0.1 },
    { id: 'nurse-meds-pharm', role: 'staff', name: 'Controle', position: [0.55, 0, -0.32], lookAt: -0.16 },
  ],
  'reception-checkin': [
    { id: 'reception-checkin-agent', role: 'receptionist', name: 'Accueil', position: [-0.48, 0, -0.34], lookAt: 0.14 },
    { id: 'reception-checkin-patient', role: 'patient', name: 'Arrivee', position: [0.54, 0, -0.22], lookAt: -0.18 },
  ],
  'reception-orientation': [
    { id: 'reception-orientation-agent', role: 'receptionist', name: 'Orientation', position: [-0.55, 0, -0.34], lookAt: 0.12 },
    { id: 'reception-orientation-visitor', role: 'patient', name: 'Visiteur', position: [0.58, 0, -0.24], lookAt: -0.14 },
  ],
  'reception-appointments': [
    { id: 'reception-appointments-agent', role: 'receptionist', name: 'Rendez-vous', position: [-0.58, 0, -0.38], lookAt: 0.14 },
    { id: 'reception-appointments-patient', role: 'patient', name: 'Patient', position: [0.55, 0, -0.22], lookAt: -0.2 },
  ],
  'patient-checkin': [
    { id: 'patient-checkin-self', role: 'patient', name: 'Moi', position: [-0.44, 0, -0.3], lookAt: 0.2 },
    { id: 'patient-checkin-reception', role: 'receptionist', name: 'Accueil', position: [0.54, 0, -0.22], lookAt: -0.22 },
  ],
  'patient-waiting': [
    { id: 'patient-waiting-self', role: 'patient', name: 'Attente', position: [-0.28, 0, -0.18], lookAt: 0.12 },
    { id: 'patient-waiting-peer', role: 'patient', name: 'Autre patient', position: [0.42, 0, -0.26], lookAt: -0.16 },
  ],
  'patient-consult-room': [
    { id: 'patient-consult-self', role: 'patient', name: 'Patient', position: [-0.46, 0, -0.34], lookAt: 0.2 },
    { id: 'patient-consult-doctor', role: 'doctor', name: 'Medecin', position: [0.58, 0, -0.28], lookAt: -0.2 },
  ],
};

const getScenePreset = (roleKey) => roleScenePresets[roleKey] || roleScenePresets.default;

const roleDetailHints = {
  fr: {
    admin: 'Contexte: gouvernance SI, securite et capacite globale.',
    directeur: 'Contexte: pilotage KPI, risque transverse et priorisation.',
    medecin: 'Contexte: acte clinique, diagnostic et prescription.',
    infirmiere: 'Contexte: surveillance continue et administration des soins.',
    receptionniste: 'Contexte: accueil, triage administratif et orientation.',
    patient: 'Contexte: parcours personnel, information et accompagnement.',
  },
  en: {
    admin: 'Context: IT governance, security, and global capacity.',
    directeur: 'Context: KPI steering, cross-risk, and prioritization.',
    medecin: 'Context: clinical act, diagnosis, and prescription.',
    infirmiere: 'Context: continuous monitoring and care administration.',
    receptionniste: 'Context: reception, administrative triage, and orientation.',
    patient: 'Context: personal journey, information, and guidance.',
  },
  ar: {
    admin: 'السياق: حوكمة رقمية وامن وسعة تشغيلية عامة.',
    directeur: 'السياق: قيادة المؤشرات والمخاطر وتحديد الاولويات.',
    medecin: 'السياق: عمل سريري وتشخيص ووصفة علاج.',
    infirmiere: 'السياق: مراقبة مستمرة وتنفيذ الرعاية.',
    receptionniste: 'السياق: استقبال وفرز اداري وتوجيه.',
    patient: 'السياق: رحلة شخصية ومعلومات ومرافقة.',
  },
};

const zoneDetailById = {
  fr: {
    'patient-checkin': [
      'Guichet: lecteur carte, scanner documents, ticket numerique actif.',
      'Confort: gel hydroalcoolique, signaletique acces PMR, file guidee.',
      'Flux: confirmation administrative avant orientation clinique.',
    ],
    'patient-waiting': [
      'Confort: assises alignees, point eau, coin information patient.',
      'Affichage: ecran appels file et numero de passage en temps reel.',
      'Services: prise charge mobile et aide orientation disponible.',
    ],
    'patient-consult-room': [
      'Salle C-12: bureau medecin avec poste informatique et dossier patient.',
      'Examen: table clinique, moniteur signes vitaux et materiel de base.',
      'Confort: espace accompagnant, point hygiene et confidentialite preservee.',
    ],
  },
  en: {
    'patient-checkin': [
      'Desk: card reader, document scanner, and active digital ticketing.',
      'Comfort: sanitizer point, accessible signage, and guided queue path.',
      'Flow: administrative confirmation before clinical orientation.',
    ],
    'patient-waiting': [
      'Comfort: aligned seats, water point, and patient info corner.',
      'Display: live queue screen with current and next call number.',
      'Service: mobile assistance and on-demand orientation support.',
    ],
    'patient-consult-room': [
      'Room C-12: physician desk with workstation and patient chart area.',
      'Examination: clinical bed, vitals monitor, and essential care setup.',
      'Comfort: companion seat, hygiene point, and preserved privacy layout.',
    ],
  },
  ar: {
    'patient-checkin': [
      'الاستقبال: قارئ بطاقة وماسح مستندات وتذكرة رقمية نشطة.',
      'الراحة: معقم يدوي ولافتات وصول ميسر ومسار طابور واضح.',
      'التدفق: تاكيد اداري قبل التوجيه السريري.',
    ],
    'patient-waiting': [
      'الراحة: مقاعد منظمة ونقطة ماء وركن معلومات للمريض.',
      'العرض: شاشة طابور حية للنداء الحالي والتالي.',
      'الخدمة: مساعدة ميدانية وتوجيه عند الطلب.',
    ],
    'patient-consult-room': [
      'الغرفة C-12: مكتب طبيب مع محطة عمل ومساحة ملف المريض.',
      'الفحص: سرير فحص سريري وشاشة مؤشرات حيوية وتجهيزات اساسية.',
      'الراحة: مقعد مرافق ونقطة نظافة وتصميم يحفظ الخصوصية.',
    ],
  },
};

const inferZoneTheme = (zone) => {
  const id = String(zone?.id || '').toLowerCase();

  if (id.includes('consult') || id.includes('doctor') || id.includes('diagnostic') || id.includes('treatment')) {
    return 'clinical';
  }

  if (id.includes('nurse') || id.includes('ward') || id.includes('patient')) {
    return 'care';
  }

  if (id.includes('checkin') || id.includes('reception') || id.includes('orientation') || id.includes('appointment') || id.includes('waiting')) {
    return 'reception';
  }

  if (id.includes('control') || id.includes('kpi') || id.includes('alerts') || id.includes('ops') || id.includes('security') || id.includes('planning')) {
    return 'ops';
  }

  return 'generic';
};

function inferPeopleForZone(zone, roleKey = 'default') {
  if (!zone) {
    return [];
  }

  if (Array.isArray(zone.people) && zone.people.length > 0) {
    return zone.people;
  }

  if (zonePeopleById[zone.id]) {
    return zonePeopleById[zone.id];
  }

  const theme = inferZoneTheme(zone);

  if (theme === 'clinical') {
    return [
      { id: 'doctor-1', role: 'doctor', name: 'Medecin', position: [-0.58, 0, -0.56], lookAt: 0.2 },
      { id: 'patient-1', role: 'patient', name: 'Patient', position: [0.56, 0, -0.42], lookAt: -0.26 },
    ];
  }

  if (theme === 'care') {
    return [
      { id: 'nurse-1', role: 'nurse', name: 'Infirmiere', position: [-0.66, 0, -0.44], lookAt: 0.22 },
      { id: 'nurse-2', role: 'nurse', name: 'Infirmier', position: [0.66, 0, -0.38], lookAt: -0.2 },
      { id: 'patient-2', role: 'patient', name: 'Patient', position: [0.08, 0, -0.08], lookAt: Math.PI },
    ];
  }

  if (theme === 'reception') {
    return [
      { id: 'reception-1', role: 'receptionist', name: 'Reception', position: [-0.44, 0, -0.34], lookAt: 0.16 },
      { id: 'visitor-1', role: 'patient', name: 'Visiteur', position: [0.52, 0, -0.24], lookAt: -0.18 },
    ];
  }

  if (theme === 'care' && roleKey === 'patient') {
    return [
      { id: 'patient-safe-1', role: 'patient', name: 'Patient', position: [-0.28, 0, -0.22], lookAt: 0.08 },
      { id: 'patient-safe-2', role: 'receptionist', name: 'Guide', position: [0.42, 0, -0.28], lookAt: -0.12 },
    ];
  }

  if (theme === 'ops') {
    return [
      { id: 'admin-1', role: 'admin', name: 'Admin', position: [-0.62, 0, -0.34], lookAt: 0.12 },
      { id: 'staff-1', role: 'staff', name: 'Operateur', position: [0.62, 0, -0.32], lookAt: -0.12 },
      { id: 'staff-2', role: 'staff', name: 'Supervision', position: [0.04, 0, -0.08], lookAt: Math.PI },
    ];
  }

  return [{ id: 'staff-0', role: 'staff', name: 'Personnel', position: [0, 0, -0.14], lookAt: Math.PI }];
}

function buildDefaultDetails(zone, people, lang = 'fr', roleKey = 'default') {
  if (!zone) {
    return [];
  }

  const theme = inferZoneTheme(zone);
  const text = uiText[lang] || uiText.fr;

  const peopleLabel =
    people.length > 0
      ? `${text.presencePrefix}: ${people.length} ${people.length > 1 ? text.personPlural : text.personSingular}`
      : `${text.presencePrefix}: ${text.unknownPresence}`;

  const roleHint = roleDetailHints[lang]?.[roleKey] || roleDetailHints.fr?.[roleKey];

  return [peopleLabel, ...(roleHint ? [roleHint] : []), ...(text.themeDetails[theme] || text.themeDetails.generic)];
}

const toZoneDetails = (zone, lang = 'fr', roleKey = 'default') => {
  if (!zone) {
    return [];
  }

  const people = inferPeopleForZone(zone, roleKey);
  const defaultDetails = buildDefaultDetails(zone, people, lang, roleKey);
  const roleZoneDetails = zoneDetailById[lang]?.[zone.id] || zoneDetailById.fr?.[zone.id] || [];

  if (Array.isArray(zone.details) && zone.details.length > 0) {
    return [...zone.details, ...roleZoneDetails, ...defaultDetails];
  }

  return [...(zone.panelRows || []).map((row) => `${row.label}: ${row.value}`), ...roleZoneDetails, ...defaultDetails];
};

const toVector3 = (triplet) => new THREE.Vector3(triplet[0], triplet[1], triplet[2]);

const blendColor = (hex, amount) => {
  const color = new THREE.Color(hex);
  color.offsetHSL(0, 0, amount);
  return `#${color.getHexString()}`;
};

function CameraRig({ controlsRef, focus, resetSignal }) {
  const fromPosition = useRef(toVector3(BASE_CAMERA.position));
  const fromTarget = useRef(toVector3(BASE_CAMERA.target));
  const toPosition = useRef(toVector3(BASE_CAMERA.position));
  const toTarget = useRef(toVector3(BASE_CAMERA.target));
  const progress = useRef(1);
  const duration = useRef(0.65);

  useEffect(() => {
    if (!focus) {
      return;
    }

    const controls = controlsRef.current;
    const camera = controls?.object;

    if (!camera) {
      return;
    }

    fromPosition.current.copy(camera.position);
    fromTarget.current.copy(controls.target);
    toPosition.current.copy(toVector3(focus.position || BASE_CAMERA.position));
    toTarget.current.copy(toVector3(focus.target || BASE_CAMERA.target));
    progress.current = 0;
    duration.current = resetSignal > 0 ? 0.38 : 0.7;
  }, [controlsRef, focus, resetSignal]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    const camera = controls?.object;

    if (!controls || !camera || progress.current >= 1) {
      return;
    }

    progress.current = Math.min(1, progress.current + delta / duration.current);
    const t = progress.current;
    const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

    camera.position.lerpVectors(fromPosition.current, toPosition.current, eased);
    controls.target.lerpVectors(fromTarget.current, toTarget.current, eased);
    controls.update();
  });

  return null;
}

function CameraSafetyRig({ controlsRef, selectedZone, isInsideSelectedZone }) {
  useFrame(() => {
    const controls = controlsRef.current;
    const camera = controls?.object;

    if (!controls || !camera || !selectedZone || !isInsideSelectedZone) {
      return;
    }

    const [zoneX, , zoneZ] = selectedZone.position;
    const [zoneWidth, zoneHeight, zoneDepth] = selectedZone.size;

    const marginX = 0.12;
    const marginZ = 0.14;

    const minX = zoneX - zoneWidth * 0.5 + marginX;
    const maxX = zoneX + zoneWidth * 0.5 - marginX;
    const minZ = zoneZ - zoneDepth * 0.5 + marginZ;
    const maxZ = zoneZ + zoneDepth * 0.5 - marginZ;

    const minY = 0.98;
    const maxY = Math.max(3.2, zoneHeight + 2.4);

    camera.position.x = THREE.MathUtils.clamp(camera.position.x, minX, maxX);
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, minZ, maxZ);
    camera.position.y = THREE.MathUtils.clamp(camera.position.y, minY, maxY);

    controls.target.x = THREE.MathUtils.clamp(controls.target.x, minX + 0.02, maxX - 0.02);
    controls.target.z = THREE.MathUtils.clamp(controls.target.z, minZ + 0.02, maxZ - 0.02);
    controls.target.y = THREE.MathUtils.clamp(controls.target.y, 0.72, Math.max(2.15, zoneHeight + 0.95));
  });

  return null;
}

function InstancedPillars({ count, spreadX, spreadZ, color = '#cbd5e1' }) {
  const meshRef = useRef(null);
  const helper = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    const mesh = meshRef.current;

    if (!mesh) {
      return;
    }

    const halfX = spreadX * 0.5;
    const halfZ = spreadZ * 0.5;

    for (let i = 0; i < count; i += 1) {
      const rx = i % 2 === 0 ? -1 : 1;
      const rz = i % 3 === 0 ? -1 : 1;
      const xJitter = ((i % 5) - 2) * 0.22;
      const zJitter = ((i % 7) - 3) * 0.18;

      helper.position.set(rx * halfX + xJitter, 1.5, rz * halfZ + zJitter);
      helper.updateMatrix();
      mesh.setMatrixAt(i, helper.matrix);
    }

    mesh.instanceMatrix.needsUpdate = true;
  }, [count, helper, spreadX, spreadZ]);

  return (
    <instancedMesh ref={meshRef} args={[null, null, count]} castShadow receiveShadow>
      <boxGeometry args={[0.26, 3, 0.26]} />
      <meshStandardMaterial color={color} roughness={0.85} metalness={0.08} />
    </instancedMesh>
  );
}

function InstancedCeilingLights({ count, spreadX, spreadZ }) {
  const meshRef = useRef(null);
  const helper = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    const mesh = meshRef.current;

    if (!mesh) {
      return;
    }

    const columns = Math.max(3, Math.round(Math.sqrt(count)));
    const rows = Math.max(3, Math.ceil(count / columns));
    const stepX = spreadX / columns;
    const stepZ = spreadZ / rows;

    for (let i = 0; i < count; i += 1) {
      const row = Math.floor(i / columns);
      const column = i % columns;
      helper.position.set(
        -spreadX * 0.5 + stepX * 0.5 + column * stepX,
        3.2,
        -spreadZ * 0.5 + stepZ * 0.5 + row * stepZ
      );
      helper.updateMatrix();
      mesh.setMatrixAt(i, helper.matrix);
    }

    mesh.instanceMatrix.needsUpdate = true;
  }, [count, helper, spreadX, spreadZ]);

  return (
    <instancedMesh ref={meshRef} args={[null, null, count]}>
      <boxGeometry args={[0.32, 0.04, 0.32]} />
      <meshStandardMaterial color="#f8fafc" emissive="#f8fafc" emissiveIntensity={0.45} roughness={0.18} metalness={0.06} />
    </instancedMesh>
  );
}

function RoomPerson({ person, accentColor }) {
  const groupRef = useRef(null);
  const roleColor = personPalette[person.role] || accentColor;
  const skinColor = '#f1c27d';
  const position = person.position || [0, 0, 0];
  const scale = person.scale || 0.72;
  const swaySeed = (person.id || person.name || 'p').length * 0.39;

  useFrame(({ clock }) => {
    if (!groupRef.current) {
      return;
    }

    const t = clock.elapsedTime + swaySeed;
    groupRef.current.position.y = position[1] + Math.sin(t * 1.5) * 0.018;
    groupRef.current.rotation.y = (person.lookAt ?? 0) + Math.sin(t * 0.7) * 0.04;
  });

  return (
    <group ref={groupRef} position={position} scale={[scale, scale, scale]}>
      <mesh position={[0, 1.62, 0]} castShadow receiveShadow>
        <sphereGeometry args={[0.12, 12, 12]} />
        <meshStandardMaterial color={skinColor} roughness={0.56} metalness={0.02} />
      </mesh>

      <mesh position={[0, 1.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.28, 0.52, 0.16]} />
        <meshStandardMaterial color={roleColor} roughness={0.62} metalness={0.08} />
      </mesh>

      <mesh position={[0, 0.86, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.24, 0.2, 0.14]} />
        <meshStandardMaterial color="#1f2937" roughness={0.7} metalness={0.06} />
      </mesh>

      <mesh position={[-0.08, 0.56, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.1, 0.44, 0.1]} />
        <meshStandardMaterial color="#334155" roughness={0.72} metalness={0.05} />
      </mesh>
      <mesh position={[0.08, 0.56, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.1, 0.44, 0.1]} />
        <meshStandardMaterial color="#334155" roughness={0.72} metalness={0.05} />
      </mesh>

      <mesh position={[-0.2, 1.17, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.08, 0.36, 0.08]} />
        <meshStandardMaterial color={roleColor} roughness={0.62} metalness={0.08} />
      </mesh>
      <mesh position={[0.2, 1.17, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.08, 0.36, 0.08]} />
        <meshStandardMaterial color={roleColor} roughness={0.62} metalness={0.08} />
      </mesh>

      {person.role !== 'patient' ? (
        <mesh position={[0.08, 1.22, 0.09]} castShadow receiveShadow>
          <boxGeometry args={[0.08, 0.11, 0.02]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.28} metalness={0.08} />
        </mesh>
      ) : null}
    </group>
  );
}

function RoomPeople({ zone, accentColor, roleKey }) {
  const people = useMemo(() => inferPeopleForZone(zone, roleKey), [roleKey, zone]);

  return (
    <group>
      {people.map((person) => (
        <RoomPerson key={person.id || `${person.role}-${person.name}`} person={person} accentColor={accentColor} />
      ))}
    </group>
  );
}

function HospitalBed({ position = [0, 0, 0], accentColor = '#0ea5e9' }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.28, 0.16, 2.2]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.84} metalness={0.02} />
      </mesh>
      <mesh position={[0, 0.45, -0.62]} castShadow receiveShadow>
        <boxGeometry args={[1.14, 0.08, 0.68]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.5} metalness={0.02} />
      </mesh>
      <mesh position={[0, 0.66, -1.07]} castShadow receiveShadow>
        <boxGeometry args={[1.22, 0.74, 0.08]} />
        <meshStandardMaterial color={accentColor} roughness={0.64} metalness={0.12} />
      </mesh>
      <mesh position={[0, 0.68, 1.07]} castShadow receiveShadow>
        <boxGeometry args={[1.22, 0.58, 0.08]} />
        <meshStandardMaterial color="#475569" roughness={0.72} metalness={0.1} />
      </mesh>
    </group>
  );
}

function PottedPlant({ position = [0, 0, 0], scale = 1 }) {
  return (
    <group position={position} scale={[scale, scale, scale]}>
      <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.15, 0.18, 0.28, 20]} />
        <meshStandardMaterial color="#7c5a42" roughness={0.86} metalness={0.03} />
      </mesh>
      <mesh position={[0, 0.46, 0]} castShadow receiveShadow>
        <coneGeometry args={[0.22, 0.34, 10]} />
        <meshStandardMaterial color="#1f7a3f" roughness={0.72} metalness={0.02} />
      </mesh>
      <mesh position={[0.08, 0.56, 0.06]} castShadow receiveShadow>
        <coneGeometry args={[0.14, 0.26, 10]} />
        <meshStandardMaterial color="#2f9e44" roughness={0.72} metalness={0.02} />
      </mesh>
      <mesh position={[-0.07, 0.53, -0.05]} castShadow receiveShadow>
        <coneGeometry args={[0.12, 0.24, 10]} />
        <meshStandardMaterial color="#238636" roughness={0.72} metalness={0.02} />
      </mesh>
    </group>
  );
}

function QueueBarrier({ position = [0, 0, 0], width = 0.68 }) {
  return (
    <group position={position}>
      <mesh position={[-width * 0.5, 0.36, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.04, 0.04, 0.72, 18]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.52} metalness={0.32} />
      </mesh>
      <mesh position={[width * 0.5, 0.36, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.04, 0.04, 0.72, 18]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.52} metalness={0.32} />
      </mesh>
      <mesh position={[0, 0.54, 0]} castShadow receiveShadow>
        <boxGeometry args={[Math.max(0.18, width - 0.08), 0.08, 0.04]} />
        <meshStandardMaterial color="#f59e0b" roughness={0.45} metalness={0.2} />
      </mesh>
    </group>
  );
}

function WaitingSeatRow({ position = [0, 0, 0], seatCount = 3 }) {
  return (
    <group position={position}>
      {Array.from({ length: seatCount }).map((_, index) => {
        const offset = (index - (seatCount - 1) * 0.5) * 0.52;
        return (
          <group key={`seat-${index}`} position={[offset, 0, 0]}>
            <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.42, 0.16, 0.36]} />
              <meshStandardMaterial color="#64748b" roughness={0.68} metalness={0.12} />
            </mesh>
            <mesh position={[0, 0.58, -0.1]} castShadow receiveShadow>
              <boxGeometry args={[0.42, 0.42, 0.1]} />
              <meshStandardMaterial color="#475569" roughness={0.68} metalness={0.1} />
            </mesh>
            <mesh position={[-0.15, 0.14, 0.11]} castShadow receiveShadow>
              <boxGeometry args={[0.05, 0.26, 0.05]} />
              <meshStandardMaterial color="#334155" roughness={0.76} metalness={0.08} />
            </mesh>
            <mesh position={[0.15, 0.14, 0.11]} castShadow receiveShadow>
              <boxGeometry args={[0.05, 0.26, 0.05]} />
              <meshStandardMaterial color="#334155" roughness={0.76} metalness={0.08} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function WaterDispenser({ position = [0, 0, 0] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.24, 0.96, 0.24]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.72} metalness={0.08} />
      </mesh>
      <mesh position={[0, 1.02, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.1, 0.1, 0.2, 18]} />
        <meshStandardMaterial color="#93c5fd" transparent opacity={0.85} roughness={0.2} metalness={0.04} />
      </mesh>
      <mesh position={[0.05, 0.62, 0.13]} castShadow receiveShadow>
        <boxGeometry args={[0.04, 0.08, 0.04]} />
        <meshStandardMaterial color="#0ea5e9" roughness={0.4} metalness={0.22} />
      </mesh>
    </group>
  );
}

function WheelchairProp({ position = [0, 0, 0], rotationY = 0 }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.52, 0.08, 0.42]} />
        <meshStandardMaterial color="#2563eb" roughness={0.58} metalness={0.14} />
      </mesh>
      <mesh position={[0, 0.64, -0.16]} castShadow receiveShadow>
        <boxGeometry args={[0.52, 0.56, 0.08]} />
        <meshStandardMaterial color="#1e40af" roughness={0.6} metalness={0.16} />
      </mesh>
      <mesh position={[-0.3, 0.28, 0]} rotation={[Math.PI * 0.5, 0, 0]} castShadow receiveShadow>
        <torusGeometry args={[0.2, 0.04, 12, 18]} />
        <meshStandardMaterial color="#1f2937" roughness={0.72} metalness={0.08} />
      </mesh>
      <mesh position={[0.3, 0.28, 0]} rotation={[Math.PI * 0.5, 0, 0]} castShadow receiveShadow>
        <torusGeometry args={[0.2, 0.04, 12, 18]} />
        <meshStandardMaterial color="#1f2937" roughness={0.72} metalness={0.08} />
      </mesh>
      <mesh position={[-0.17, 0.12, 0.19]} rotation={[Math.PI * 0.5, 0, 0]} castShadow receiveShadow>
        <torusGeometry args={[0.08, 0.03, 10, 16]} />
        <meshStandardMaterial color="#111827" roughness={0.72} metalness={0.08} />
      </mesh>
      <mesh position={[0.17, 0.12, 0.19]} rotation={[Math.PI * 0.5, 0, 0]} castShadow receiveShadow>
        <torusGeometry args={[0.08, 0.03, 10, 16]} />
        <meshStandardMaterial color="#111827" roughness={0.72} metalness={0.08} />
      </mesh>
    </group>
  );
}

function ReceptionTerminal({ position = [0, 0, 0], accentColor = '#0ea5e9' }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.7, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.42, 1.12, 0.52]} />
        <meshStandardMaterial color="#64748b" roughness={0.66} metalness={0.1} />
      </mesh>
      <mesh position={[0, 1.28, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.46, 0.08, 0.56]} />
        <meshStandardMaterial color={accentColor} roughness={0.3} metalness={0.22} />
      </mesh>

      <mesh position={[-0.34, 1.46, -0.08]} castShadow receiveShadow>
        <boxGeometry args={[0.46, 0.28, 0.03]} />
        <meshStandardMaterial color="#0f172a" roughness={0.3} metalness={0.2} />
      </mesh>
      <mesh position={[-0.34, 1.46, -0.06]}>
        <boxGeometry args={[0.42, 0.24, 0.008]} />
        <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={0.3} roughness={0.22} metalness={0.08} />
      </mesh>

      <mesh position={[-0.02, 1.33, 0.04]} castShadow receiveShadow>
        <boxGeometry args={[0.34, 0.03, 0.16]} />
        <meshStandardMaterial color="#1f2937" roughness={0.5} metalness={0.26} />
      </mesh>

      <mesh position={[0.34, 1.36, -0.07]} castShadow receiveShadow>
        <boxGeometry args={[0.14, 0.1, 0.1]} />
        <meshStandardMaterial color="#475569" roughness={0.62} metalness={0.14} />
      </mesh>
      <mesh position={[0.34, 1.36, -0.01]} castShadow receiveShadow>
        <boxGeometry args={[0.1, 0.03, 0.03]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.34} metalness={0.1} />
      </mesh>
    </group>
  );
}

function InteriorProfileProps({ profileId, width, depth, accentColor, lang = 'fr' }) {
  const labels = {
    fr: {
      checkin: 'Accueil patient',
      waiting: 'Ecran file',
      consult: 'Salle C-12',
      consultLive: 'Consultation en cours',
    },
    en: {
      checkin: 'Patient check-in',
      waiting: 'Queue screen',
      consult: 'Room C-12',
      consultLive: 'Consultation in progress',
    },
    ar: {
      checkin: 'استقبال المريض',
      waiting: 'شاشة الطابور',
      consult: 'الغرفة C-12',
      consultLive: 'الاستشارة جارية',
    },
  };
  const text = labels[lang] || labels.fr;

  if (['command', 'kpi', 'alerts', 'planning', 'security'].includes(profileId)) {
    return (
      <group>
        <mesh position={[0, 1.34, -depth * 0.42]} castShadow receiveShadow>
          <boxGeometry args={[Math.min(width * 0.56, 1.8), 0.72, 0.18]} />
          <meshStandardMaterial color="#1e293b" roughness={0.34} metalness={0.2} />
        </mesh>
        <mesh position={[-width * 0.22, 0.78, -depth * 0.34]} castShadow receiveShadow>
          <boxGeometry args={[0.58, 0.2, 0.56]} />
          <meshStandardMaterial color={accentColor} roughness={0.45} metalness={0.16} />
        </mesh>
        <mesh position={[width * 0.22, 0.78, -depth * 0.34]} castShadow receiveShadow>
          <boxGeometry args={[0.58, 0.2, 0.56]} />
          <meshStandardMaterial color={accentColor} roughness={0.45} metalness={0.16} />
        </mesh>
      </group>
    );
  }

  if (profileId === 'consult') {
    return (
      <group>
        <HospitalBed position={[0, 0, -depth * 0.05]} accentColor={accentColor} />
        <mesh position={[width * 0.24, 0.8, -depth * 0.28]} castShadow receiveShadow>
          <boxGeometry args={[0.46, 0.34, 0.46]} />
          <meshStandardMaterial color="#475569" roughness={0.66} metalness={0.12} />
        </mesh>
      </group>
    );
  }

  if (profileId === 'patient-consult') {
    const deskX = width * 0.28;
    const deskZ = -depth * 0.26;

    return (
      <group>
        <HospitalBed position={[-width * 0.2, 0, -depth * 0.04]} accentColor={accentColor} />

        <mesh position={[deskX, 0.74, deskZ]} castShadow receiveShadow>
          <boxGeometry args={[1.22, 0.78, 0.56]} />
          <meshStandardMaterial color="#64748b" roughness={0.68} metalness={0.12} />
        </mesh>
        <mesh position={[deskX, 1.16, deskZ]} castShadow receiveShadow>
          <boxGeometry args={[1.26, 0.08, 0.6]} />
          <meshStandardMaterial color={accentColor} roughness={0.34} metalness={0.2} />
        </mesh>

        <mesh position={[deskX + 0.16, 1.34, deskZ - 0.1]} castShadow receiveShadow>
          <boxGeometry args={[0.42, 0.26, 0.03]} />
          <meshStandardMaterial color="#0f172a" roughness={0.3} metalness={0.2} />
        </mesh>
        <mesh position={[deskX + 0.16, 1.34, deskZ - 0.08]}>
          <boxGeometry args={[0.38, 0.22, 0.008]} />
          <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={0.24} roughness={0.24} metalness={0.08} />
        </mesh>
        <mesh position={[deskX - 0.12, 1.21, deskZ + 0.08]} castShadow receiveShadow>
          <boxGeometry args={[0.3, 0.03, 0.14]} />
          <meshStandardMaterial color="#1f2937" roughness={0.52} metalness={0.18} />
        </mesh>

        <mesh position={[deskX + 0.48, 0.86, deskZ + 0.24]} castShadow receiveShadow>
          <boxGeometry args={[0.28, 0.48, 0.28]} />
          <meshStandardMaterial color="#334155" roughness={0.72} metalness={0.1} />
        </mesh>
        <mesh position={[deskX + 0.48, 1.2, deskZ + 0.24]} castShadow receiveShadow>
          <boxGeometry args={[0.28, 0.2, 0.28]} />
          <meshStandardMaterial color="#475569" roughness={0.72} metalness={0.1} />
        </mesh>

        <mesh position={[-width * 0.42, 1.12, -depth * 0.3]} castShadow receiveShadow>
          <boxGeometry args={[0.18, 1.86, 0.18]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.58} metalness={0.22} />
        </mesh>
        <mesh position={[-width * 0.42, 1.56, -depth * 0.26]} castShadow receiveShadow>
          <boxGeometry args={[0.46, 0.56, 0.04]} />
          <meshStandardMaterial color="#0f172a" roughness={0.34} metalness={0.16} />
        </mesh>
        <mesh position={[-width * 0.42, 1.56, -depth * 0.24]}>
          <boxGeometry args={[0.42, 0.5, 0.01]} />
          <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={0.24} roughness={0.24} metalness={0.06} />
        </mesh>

        <mesh position={[-width * 0.03, 1.06, depth * 0.16]} castShadow receiveShadow>
          <boxGeometry args={[0.14, 1.94, 0.14]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.62} metalness={0.2} />
        </mesh>
        <mesh position={[width * 0.34, 1.06, depth * 0.16]} castShadow receiveShadow>
          <boxGeometry args={[0.14, 1.94, 0.14]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.62} metalness={0.2} />
        </mesh>
        <mesh position={[width * 0.16, 1.06, depth * 0.18]} castShadow receiveShadow>
          <boxGeometry args={[Math.max(0.72, width * 0.36), 1.84, 0.05]} />
          <meshStandardMaterial color="#e2e8f0" transparent opacity={0.84} roughness={0.7} metalness={0.02} />
        </mesh>

        <mesh position={[width * 0.34, 0.58, depth * 0.04]} castShadow receiveShadow>
          <boxGeometry args={[0.4, 1.14, 0.3]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.72} metalness={0.08} />
        </mesh>
        <mesh position={[width * 0.34, 1.22, depth * 0.04]} castShadow receiveShadow>
          <boxGeometry args={[0.44, 0.1, 0.34]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.28} metalness={0.04} />
        </mesh>
        <mesh position={[width * 0.34, 1.26, depth * 0.18]} castShadow receiveShadow>
          <boxGeometry args={[0.08, 0.08, 0.08]} />
          <meshStandardMaterial color="#475569" roughness={0.42} metalness={0.26} />
        </mesh>

        <mesh position={[-width * 0.02, 0.58, -depth * 0.34]} castShadow receiveShadow>
          <boxGeometry args={[0.64, 0.48, 0.24]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.64} metalness={0.06} />
        </mesh>
        <mesh position={[-width * 0.18, 0.66, -depth * 0.32]} castShadow receiveShadow>
          <boxGeometry args={[0.14, 0.24, 0.14]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.56} metalness={0.12} />
        </mesh>
        <mesh position={[width * 0.14, 0.74, -depth * 0.34]} castShadow receiveShadow>
          <cylinderGeometry args={[0.12, 0.12, 0.12, 16]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.6} metalness={0.16} />
        </mesh>

        <PottedPlant position={[-width * 0.38, 0, depth * 0.22]} scale={0.92} />

        <mesh position={[0, 1.72, -depth * 0.48]}>
          <boxGeometry args={[Math.min(width * 0.46, 1.66), 0.2, 0.02]} />
          <meshStandardMaterial color="#0f172a" roughness={0.36} metalness={0.18} />
        </mesh>
        <Html position={[0, 1.72, -depth * 0.44]} center transform distanceFactor={7}>
          <div
            style={{
              pointerEvents: 'none',
              background: 'rgba(15,23,42,0.88)',
              color: '#e2e8f0',
              border: '1px solid rgba(148,163,184,0.35)',
              borderRadius: 6,
              fontSize: 10,
              fontWeight: 700,
              letterSpacing: '0.05em',
              padding: '3px 6px',
              whiteSpace: 'nowrap',
            }}
          >
            {text.consultLive}
          </div>
        </Html>
      </group>
    );
  }

  if (profileId === 'diagnostic') {
    return (
      <group>
        <mesh position={[-width * 0.24, 0.64, -depth * 0.28]} castShadow receiveShadow>
          <cylinderGeometry args={[0.22, 0.22, 0.9, 20]} />
          <meshStandardMaterial color="#334155" roughness={0.58} metalness={0.2} />
        </mesh>
        <mesh position={[width * 0.24, 0.64, -depth * 0.28]} castShadow receiveShadow>
          <cylinderGeometry args={[0.22, 0.22, 0.9, 20]} />
          <meshStandardMaterial color="#334155" roughness={0.58} metalness={0.2} />
        </mesh>
      </group>
    );
  }

  if (profileId === 'treatment' || profileId === 'med-prep') {
    return (
      <group>
        <mesh position={[0, 0.62, -depth * 0.24]} castShadow receiveShadow>
          <boxGeometry args={[1.2, 1.02, 0.56]} />
          <meshStandardMaterial color="#4b5563" roughness={0.68} metalness={0.12} />
        </mesh>
        <mesh position={[0, 1.18, -depth * 0.24]} castShadow receiveShadow>
          <boxGeometry args={[1.22, 0.08, 0.58]} />
          <meshStandardMaterial color={accentColor} roughness={0.36} metalness={0.2} />
        </mesh>
      </group>
    );
  }

  if (profileId === 'patient-checkin') {
    return (
      <group>
        <ReceptionTerminal position={[0, 0.02, -depth * 0.26]} accentColor={accentColor} />

        <mesh position={[0.88, 0.72, -depth * 0.06]} castShadow receiveShadow>
          <boxGeometry args={[0.28, 1.1, 0.28]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.68} metalness={0.08} />
        </mesh>
        <mesh position={[0.88, 1.32, -depth * 0.06]} castShadow receiveShadow>
          <boxGeometry args={[0.2, 0.06, 0.2]} />
          <meshStandardMaterial color="#22d3ee" roughness={0.36} metalness={0.18} />
        </mesh>

        <QueueBarrier position={[-0.46, 0, 0.4]} width={0.74} />
        <QueueBarrier position={[0.44, 0, 0.4]} width={0.74} />

        <PottedPlant position={[-width * 0.34, 0, depth * 0.18]} scale={1.08} />
        <PottedPlant position={[width * 0.34, 0, depth * 0.18]} scale={1.08} />

        <mesh position={[0, 1.62, -depth * 0.47]}>
          <boxGeometry args={[1.2, 0.16, 0.03]} />
          <meshStandardMaterial color="#1e293b" roughness={0.42} metalness={0.16} />
        </mesh>
        <Html position={[0, 1.62, -depth * 0.44]} center transform distanceFactor={7}>
          <div
            style={{
              pointerEvents: 'none',
              background: 'rgba(15,23,42,0.86)',
              color: '#e2e8f0',
              border: '1px solid rgba(148,163,184,0.35)',
              borderRadius: 6,
              fontSize: 10,
              fontWeight: 700,
              letterSpacing: '0.04em',
              padding: '3px 6px',
              whiteSpace: 'nowrap',
            }}
          >
            {text.checkin}
          </div>
        </Html>
      </group>
    );
  }

  if (profileId === 'lounge') {
    return (
      <group>
        <WaitingSeatRow position={[0, 0, -depth * 0.24]} seatCount={4} />
        <WaitingSeatRow position={[0, 0, depth * 0.04]} seatCount={4} />

        <mesh position={[0, 0.22, -depth * 0.1]} castShadow receiveShadow>
          <boxGeometry args={[0.48, 0.12, 0.34]} />
          <meshStandardMaterial color="#475569" roughness={0.68} metalness={0.1} />
        </mesh>
        <mesh position={[0, 0.29, -depth * 0.1]} castShadow receiveShadow>
          <boxGeometry args={[0.36, 0.02, 0.22]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.26} metalness={0.08} />
        </mesh>

        <WaterDispenser position={[width * 0.36, 0, -depth * 0.04]} />
        <PottedPlant position={[-width * 0.38, 0, depth * 0.16]} scale={1.02} />

        <mesh position={[0, 1.4, -depth * 0.42]} castShadow receiveShadow>
          <boxGeometry args={[1.18, 0.56, 0.03]} />
          <meshStandardMaterial color="#0f172a" roughness={0.34} metalness={0.16} />
        </mesh>
        <mesh position={[0, 1.4, -depth * 0.4]}>
          <boxGeometry args={[1.12, 0.5, 0.01]} />
          <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={0.24} roughness={0.28} metalness={0.06} />
        </mesh>
        <Html position={[0, 1.4, -depth * 0.37]} center transform distanceFactor={7}>
          <div
            style={{
              pointerEvents: 'none',
              background: 'rgba(8,47,73,0.84)',
              color: '#e0f2fe',
              border: '1px solid rgba(34,211,238,0.35)',
              borderRadius: 6,
              fontSize: 10,
              fontWeight: 700,
              letterSpacing: '0.04em',
              padding: '3px 6px',
              whiteSpace: 'nowrap',
            }}
          >
            {text.waiting}
          </div>
        </Html>
      </group>
    );
  }

  if (profileId === 'wayfinding') {
    return (
      <group>
        <mesh position={[0, 1.02, -depth * 0.22]} castShadow receiveShadow>
          <boxGeometry args={[1.34, 2.04, 0.12]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.72} metalness={0.08} />
        </mesh>
        <mesh position={[0, 1.02, -depth * 0.15]} castShadow receiveShadow>
          <boxGeometry args={[0.76, 1.82, 0.03]} />
          <meshStandardMaterial color="#334155" roughness={0.62} metalness={0.16} />
        </mesh>

        <mesh position={[0, 1.9, -depth * 0.15]}>
          <boxGeometry args={[0.62, 0.18, 0.02]} />
          <meshStandardMaterial color={accentColor} roughness={0.3} metalness={0.18} />
        </mesh>
        <Html position={[0, 1.9, -depth * 0.13]} center transform distanceFactor={7}>
          <div
            style={{
              pointerEvents: 'none',
              background: 'rgba(30,41,59,0.88)',
              color: '#f8fafc',
              borderRadius: 6,
              fontSize: 10,
              fontWeight: 700,
              letterSpacing: '0.05em',
              padding: '3px 6px',
              whiteSpace: 'nowrap',
            }}
          >
            {text.consult}
          </div>
        </Html>

        <WheelchairProp position={[-width * 0.28, 0, 0.04]} rotationY={0.24} />
        <PottedPlant position={[width * 0.32, 0, 0.1]} scale={1.02} />

        <mesh position={[0, 0.86, depth * 0.26]} castShadow receiveShadow>
          <boxGeometry args={[1.34, 0.12, 0.08]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.62} metalness={0.24} />
        </mesh>
      </group>
    );
  }

  if (['checkin', 'orientation', 'appointments'].includes(profileId)) {
    return (
      <group>
        <mesh position={[0, 0.7, -depth * 0.26]} castShadow receiveShadow>
          <boxGeometry args={[1.5, 1.16, 0.52]} />
          <meshStandardMaterial color="#64748b" roughness={0.66} metalness={0.1} />
        </mesh>
        <mesh position={[0, 1.3, -depth * 0.26]} castShadow receiveShadow>
          <boxGeometry args={[1.52, 0.08, 0.54]} />
          <meshStandardMaterial color={accentColor} roughness={0.34} metalness={0.18} />
        </mesh>
      </group>
    );
  }

  return null;
}

function ZoneInteriorProps({ zone, color, lang, roleKey }) {
  const [width, , depth] = zone.size;
  const theme = inferZoneTheme(zone);
  const isCareRoom = theme === 'care';
  const isOpsRoom = theme === 'ops';
  const isReceptionRoom = theme === 'reception';
  const profileId = zone.interiorProfile || zoneInteriorProfileById[zone.id] || theme;
  const accentColor = blendColor(color, 0.08);
  const floorColor = isCareRoom ? '#f8fafc' : isOpsRoom ? '#e2e8f0' : '#f1f5f9';
  const chairOffset = isReceptionRoom ? 0.44 : 0;

  const text = uiText[lang] || uiText.fr;

  return (
    <group>
      <mesh position={[0, 0.42, -depth * 0.22]} castShadow receiveShadow>
        <boxGeometry args={[Math.min(1.95, width * 0.72), 0.12, 0.72]} />
        <meshStandardMaterial color={floorColor} roughness={0.82} metalness={0.04} />
      </mesh>

      <mesh position={[0, 0.82, -depth * 0.22]} castShadow receiveShadow>
        <boxGeometry args={[Math.min(1.2, width * 0.45), 0.38, 0.12]} />
        <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={0.22} roughness={0.3} metalness={0.12} />
      </mesh>

      <mesh position={[-width * 0.26, 0.3, chairOffset]} castShadow receiveShadow>
        <boxGeometry args={[0.36, 0.6, 0.36]} />
        <meshStandardMaterial color="#64748b" roughness={0.72} metalness={0.1} />
      </mesh>

      <mesh position={[width * 0.26, 0.3, chairOffset]} castShadow receiveShadow>
        <boxGeometry args={[0.36, 0.6, 0.36]} />
        <meshStandardMaterial color="#64748b" roughness={0.72} metalness={0.1} />
      </mesh>

      <mesh position={[0, 0.06, depth * 0.22]} receiveShadow>
        <cylinderGeometry args={[0.68, 0.68, 0.08, 20]} />
        <meshStandardMaterial color={blendColor(color, 0.14)} roughness={0.88} metalness={0.03} />
      </mesh>

      <mesh position={[0, 1.72, -depth * 0.48]}>
        <boxGeometry args={[Math.min(width * 0.64, 2.1), 0.03, 0.28]} />
        <meshStandardMaterial color="#f8fafc" emissive="#f8fafc" emissiveIntensity={0.4} roughness={0.2} metalness={0.05} />
      </mesh>

      <mesh position={[0, 1.56, -depth * 0.48]}>
        <boxGeometry args={[Math.min(width * 0.58, 1.9), 0.2, 0.02]} />
        <meshStandardMaterial color="#0f172a" roughness={0.35} metalness={0.18} />
      </mesh>

      <Html position={[0, 1.57, -depth * 0.44]} center transform distanceFactor={7}>
        <div
          style={{
            pointerEvents: 'none',
            background: 'rgba(15,23,42,0.88)',
            color: '#22d3ee',
            border: '1px solid rgba(34,211,238,0.35)',
            borderRadius: 6,
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: '0.06em',
            padding: '3px 6px',
            whiteSpace: 'nowrap',
          }}
        >
          {text.liveRoomData}
        </div>
      </Html>

      {isCareRoom && profileId === 'ward' ? <HospitalBed position={[0, 0, -depth * 0.04]} accentColor={accentColor} /> : null}

      <InteriorProfileProps profileId={profileId} width={width} depth={depth} accentColor={accentColor} lang={lang} />

      <RoomPeople zone={zone} accentColor={accentColor} roleKey={roleKey} />
    </group>
  );
}

function ZoneRoom({ zone, selected, hovered, entered, onHover, onSelect, onDoorToggle, lang, roleKey }) {
  const [width, height, depth] = zone.size;
  const wallThickness = 0.12;
  const doorWidth = Math.min(1.35, width * 0.52);
  const doorHeight = 2;
  const sideSegmentWidth = Math.max(0.36, (width - doorWidth) * 0.5);
  const doorX = entered ? doorWidth * 0.34 : 0;

  const zoneColor = selected
    ? zone.activeColor || blendColor(zone.color || '#38bdf8', 0.1)
    : hovered
      ? blendColor(zone.color || '#38bdf8', 0.08)
      : zone.color || '#38bdf8';

  const wallColor = blendColor(zoneColor, -0.12);
  const roofColor = blendColor(zoneColor, -0.16);
  const frontAccent = blendColor(zoneColor, 0.04);
  const doorColor = entered ? '#bae6fd' : selected ? '#f8fafc' : '#e2e8f0';

  const text = uiText[lang] || uiText.fr;

  return (
    <group
      position={zone.position}
      onPointerOver={(event) => {
        event.stopPropagation();
        onHover(zone.id);
      }}
      onPointerOut={(event) => {
        event.stopPropagation();
        onHover(null);
      }}
      onClick={(event) => {
        event.stopPropagation();
        onSelect(zone.id);
      }}
    >
      <mesh position={[0, 0.04, 0]} receiveShadow>
        <boxGeometry args={[width + 0.2, 0.08, depth + 0.2]} />
        <meshStandardMaterial color={blendColor(zoneColor, 0.16)} roughness={0.92} metalness={0.02} />
      </mesh>

      <mesh position={[0, 0.06, 0]} receiveShadow>
        <boxGeometry args={[width - 0.14, 0.1, depth - 0.14]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.9} metalness={0.02} />
      </mesh>

      <mesh position={[0, height * 0.5, -depth * 0.5 + wallThickness * 0.5]} castShadow receiveShadow>
        <boxGeometry args={[width, height, wallThickness]} />
        <meshStandardMaterial color={wallColor} roughness={0.66} metalness={0.15} />
      </mesh>

      <mesh position={[-width * 0.5 + wallThickness * 0.5, height * 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[wallThickness, height, depth]} />
        <meshStandardMaterial color={wallColor} roughness={0.66} metalness={0.15} />
      </mesh>

      <mesh position={[width * 0.5 - wallThickness * 0.5, height * 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[wallThickness, height, depth]} />
        <meshStandardMaterial color={wallColor} roughness={0.66} metalness={0.15} />
      </mesh>

      {!entered ? (
        <mesh position={[0, height + 0.05, 0]} receiveShadow>
          <boxGeometry args={[width, 0.1, depth]} />
          <meshStandardMaterial color={roofColor} roughness={0.8} metalness={0.12} />
        </mesh>
      ) : null}

      <mesh
        position={[-doorWidth * 0.5 - sideSegmentWidth * 0.5, height * 0.5, depth * 0.5 - wallThickness * 0.5]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[sideSegmentWidth, height, wallThickness]} />
        <meshStandardMaterial color={frontAccent} roughness={0.62} metalness={0.18} />
      </mesh>

      <mesh
        position={[doorWidth * 0.5 + sideSegmentWidth * 0.5, height * 0.5, depth * 0.5 - wallThickness * 0.5]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[sideSegmentWidth, height, wallThickness]} />
        <meshStandardMaterial color={frontAccent} roughness={0.62} metalness={0.18} />
      </mesh>

      <mesh
        position={[0, doorHeight + (height - doorHeight) * 0.5, depth * 0.5 - wallThickness * 0.5]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[doorWidth, Math.max(0.18, height - doorHeight), wallThickness]} />
        <meshStandardMaterial color={frontAccent} roughness={0.62} metalness={0.18} />
      </mesh>

      <mesh
        position={[doorX, 1.04, depth * 0.5 + 0.03]}
        castShadow
        receiveShadow
        onClick={(event) => {
          event.stopPropagation();
          onDoorToggle(zone.id);
        }}
      >
        <boxGeometry args={[doorWidth * 0.94, doorHeight * 0.94, 0.08]} />
        <meshStandardMaterial color={doorColor} roughness={0.24} metalness={0.05} />
      </mesh>

      {entered ? <ZoneInteriorProps zone={zone} color={zoneColor} lang={lang} roleKey={roleKey} /> : null}

      <Html position={[0, height + 0.24, depth * 0.5 + 0.08]} center transform distanceFactor={8}>
        <div
          style={{
            pointerEvents: 'none',
            background: 'rgba(255,255,255,0.9)',
            color: '#0f172a',
            border: '1px solid rgba(148,163,184,0.55)',
            borderRadius: 8,
            fontSize: 12,
            fontWeight: 700,
            padding: '4px 8px',
            whiteSpace: 'nowrap',
          }}
        >
          {zone.label}
        </div>
      </Html>

      {(selected || hovered) && !entered ? (
        <Html position={[0, 2.28, depth * 0.5 + 0.2]} center transform distanceFactor={8}>
          <div
            style={{
              pointerEvents: 'none',
              background: 'rgba(34,211,238,0.16)',
              color: '#0f172a',
              border: '1px solid rgba(8,145,178,0.4)',
              borderRadius: 8,
              fontSize: 11,
              fontWeight: 700,
              padding: '3px 7px',
              whiteSpace: 'nowrap',
            }}
          >
            {text.clickDoorToEnter}
          </div>
        </Html>
      ) : null}
    </group>
  );
}

function WorkspaceScene({ zones, selectedZone, hoveredZoneId, enteredZoneId, onHover, onSelect, onDoorToggle, resetSignal, lang, roleKey }) {
  const controlsRef = useRef(null);
  const isInsideSelectedZone = selectedZone && enteredZoneId === selectedZone.id;
  const scenePreset = getScenePreset(roleKey);

  const focus = useMemo(() => {
    if (!selectedZone) {
      return BASE_CAMERA;
    }

    if (isInsideSelectedZone) {
      return selectedZone.insideFocus || buildInsideFocus(selectedZone);
    }

    return selectedZone.focus || buildOutsideFocus(selectedZone);
  }, [isInsideSelectedZone, selectedZone]);

  const spread = useMemo(() => {
    if (!zones.length) {
      return { x: 14, z: 14 };
    }

    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;

    zones.forEach((zone) => {
      const [x, , z] = zone.position;
      const [width, , depth] = zone.size;
      minX = Math.min(minX, x - width * 0.6);
      maxX = Math.max(maxX, x + width * 0.6);
      minZ = Math.min(minZ, z - depth * 0.6);
      maxZ = Math.max(maxZ, z + depth * 0.6);
    });

    return {
      x: Math.max(12, maxX - minX + 6),
      z: Math.max(10, maxZ - minZ + 6),
    };
  }, [zones]);

  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{ position: BASE_CAMERA.position, fov: 48, near: 0.1, far: 120 }}
      onPointerMissed={() => onHover(null)}
    >
      <color attach="background" args={[scenePreset.background]} />
      <ambientLight intensity={scenePreset.ambient} />
      <hemisphereLight intensity={0.34} groundColor="#94a3b8" />
      <directionalLight
        position={[9, 14, 8]}
        intensity={scenePreset.directional}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[spread.x + 8, spread.z + 8]} />
        <meshStandardMaterial color={scenePreset.ground} roughness={0.96} metalness={0.01} />
      </mesh>

      <InstancedPillars count={Math.max(8, zones.length * 4)} spreadX={spread.x + 2} spreadZ={spread.z + 1} color={scenePreset.pillar} />
      <InstancedCeilingLights count={Math.max(12, zones.length * 6)} spreadX={spread.x} spreadZ={spread.z} />

      {zones.map((zone) => (
        <ZoneRoom
          key={zone.id}
          zone={zone}
          selected={selectedZone?.id === zone.id}
          hovered={hoveredZoneId === zone.id}
          entered={enteredZoneId === zone.id}
          onHover={onHover}
          onSelect={onSelect}
          onDoorToggle={onDoorToggle}
          lang={lang}
          roleKey={roleKey}
        />
      ))}

      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.08}
        minDistance={isInsideSelectedZone ? 1.25 : 2.8}
        maxDistance={isInsideSelectedZone ? 14 : 24}
        minPolarAngle={isInsideSelectedZone ? 0.16 : 0.22}
        maxPolarAngle={isInsideSelectedZone ? Math.PI - 0.08 : Math.PI - 0.14}
        rotateSpeed={0.9}
        zoomSpeed={0.92}
        panSpeed={1.05}
      />
      <CameraRig controlsRef={controlsRef} focus={focus} resetSignal={resetSignal} />
      <CameraSafetyRig controlsRef={controlsRef} selectedZone={selectedZone} isInsideSelectedZone={isInsideSelectedZone} />
    </Canvas>
  );
}

const WorkspaceSceneShell = ({ title, roleLabel, summary, zones, backPath = '/', roleKey = 'default' }) => {
  const { lang } = useLanguage();
  const text = uiText[lang] || uiText.fr;
  const [selectedZoneId, setSelectedZoneId] = useState(zones[0]?.id || null);
  const [enteredZoneId, setEnteredZoneId] = useState(null);
  const [hoveredZoneId, setHoveredZoneId] = useState(null);
  const [resetSignal, setResetSignal] = useState(0);

  const selectedZone = useMemo(
    () => zones.find((zone) => zone.id === selectedZoneId) || zones[0] || null,
    [selectedZoneId, zones]
  );

  const panelRows = selectedZone?.panelRows || [];
  const selectedZonePeople = useMemo(() => inferPeopleForZone(selectedZone, roleKey), [roleKey, selectedZone]);
  const zoneDetails = toZoneDetails(selectedZone, lang, roleKey);
  const isInsideSelectedZone = selectedZone && enteredZoneId === selectedZone.id;

  useEffect(() => {
    if (!selectedZone) {
      setEnteredZoneId(null);
      return;
    }

    if (enteredZoneId && enteredZoneId !== selectedZone.id) {
      setEnteredZoneId(null);
    }
  }, [enteredZoneId, selectedZone]);

  const handleSelectZone = (zoneId) => {
    setSelectedZoneId(zoneId);
    if (enteredZoneId && enteredZoneId !== zoneId) {
      setEnteredZoneId(null);
    }
  };

  const handleDoorToggle = (zoneId) => {
    setSelectedZoneId(zoneId);
    setEnteredZoneId((current) => (current === zoneId ? null : zoneId));
  };

  return (
    <div className="app-page pb-8">
      <div className="px-4 pt-6 sm:px-8">
        <div className="app-shell grid gap-6 lg:grid-cols-[340px_1fr]">
          <section className="app-panel-strong p-5">
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-cyan-700">{text.roleWorkspace}</p>
            <h1 className="mt-2 text-2xl font-bold text-slate-950">{title}</h1>
            <p className="mt-2 inline-flex rounded-full bg-cyan-100 px-3 py-1 text-xs font-semibold text-cyan-800">
              {text.activeRole}: {roleLabel}
            </p>
            <p className="mt-3 text-sm text-slate-600">{summary}</p>
            <p className="mt-2 text-xs font-semibold text-slate-500">
              {text.clickDoorDetails}
            </p>

            <div className="mt-4 grid gap-2">
              {zones.map((zone) => (
                <button
                  key={zone.id}
                  type="button"
                  onClick={() => handleSelectZone(zone.id)}
                  className={`rounded-xl border px-3 py-2 text-left text-sm transition ${
                    selectedZone?.id === zone.id
                      ? 'border-cyan-300 bg-cyan-50 text-cyan-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-cyan-200'
                  }`}
                >
                  <p className="font-semibold">{zone.label}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{zone.description}</p>
                </button>
              ))}
            </div>

            <div className="mt-4 rounded-xl border border-slate-200 bg-white p-3">
              <p className="text-sm font-semibold text-slate-900">{selectedZone?.label || text.zone}</p>
              <p className="mt-1 text-xs text-slate-600">{selectedZone?.description}</p>
              <p className="mt-2 text-xs font-semibold text-cyan-800">
                {isInsideSelectedZone ? text.insideRoom : text.outsideRoom}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {text.occupants}: {selectedZonePeople.length}
              </p>
              <dl className="mt-3 grid gap-2">
                {panelRows.map((row) => (
                  <div key={row.label} className="flex items-center justify-between text-xs">
                    <dt className="text-slate-500">{row.label}</dt>
                    <dd className="font-semibold text-slate-800">{row.value}</dd>
                  </div>
                ))}
              </dl>

              {zoneDetails.length > 0 ? (
                <div className="mt-3 rounded-lg border border-slate-100 bg-slate-50 p-2.5">
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-500">{text.roomDetails}</p>
                  <ul className="mt-2 space-y-1 text-xs text-slate-700">
                    {zoneDetails.map((detail) => (
                      <li key={detail}>- {detail}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <Link to={backPath} className="app-button-secondary">
                {text.backToDashboard}
              </Link>
              {selectedZone ? (
                <button
                  type="button"
                  onClick={() => handleDoorToggle(selectedZone.id)}
                  className="app-button-secondary"
                >
                  {isInsideSelectedZone ? text.exitRoom : text.enterRoom}
                </button>
              ) : null}
              <button type="button" onClick={() => setResetSignal((value) => value + 1)} className="app-button-primary">
                {text.resetCamera}
              </button>
            </div>
          </section>

          <section className="app-panel-strong p-4">
            <div className="relative h-[72vh] overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
              <WorkspaceScene
                zones={zones}
                selectedZone={selectedZone}
                hoveredZoneId={hoveredZoneId}
                enteredZoneId={enteredZoneId}
                onHover={setHoveredZoneId}
                onSelect={handleSelectZone}
                onDoorToggle={handleDoorToggle}
                resetSignal={resetSignal}
                lang={lang}
                roleKey={roleKey}
              />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default WorkspaceSceneShell;
