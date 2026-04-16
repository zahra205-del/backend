export const specialites = [
  'Cardiologie',
  'Dermatologie',
  'Endocrinologie',
  'Neurologie',
  'Pediatrie',
  'Pneumologie',
];

export const medecins = [
  {
    id: 1,
    nom: 'Dr. Sara Benali',
    specialite: 'Cardiologie',
    disponibilites: ['Lundi 09:00', 'Mercredi 14:00', 'Vendredi 11:00'],
  },
  {
    id: 2,
    nom: 'Dr. Nabil Farah',
    specialite: 'Dermatologie',
    disponibilites: ['Mardi 10:00', 'Jeudi 15:00'],
  },
  {
    id: 3,
    nom: 'Dr. Youssef El Amrani',
    specialite: 'Endocrinologie',
    disponibilites: ['Lundi 15:00', 'Jeudi 09:30'],
  },
  {
    id: 4,
    nom: 'Dr. Imane Othmani',
    specialite: 'Neurologie',
    disponibilites: ['Mercredi 10:30', 'Vendredi 16:00'],
  },
  {
    id: 5,
    nom: 'Dr. Karim Mansouri',
    specialite: 'Pediatrie',
    disponibilites: ['Mardi 08:30', 'Jeudi 11:30'],
  },
  {
    id: 6,
    nom: 'Dr. Hajar Boussif',
    specialite: 'Pneumologie',
    disponibilites: ['Lundi 13:00', 'Vendredi 09:00'],
  },
];

export const dossierMedical = {
  patientId: 'PAT-2026-0021',
  groupeSanguin: 'A+',
  age: 34,
  allergies: ['Penicilline', 'Arachides'],
  maladiesChroniques: ['Asthme leger'],
  antecedents: [
    'Appendicectomie (2018)',
    'Suivi cardiologique annuel depuis 2023',
  ],
  vaccins: [
    'COVID-19 rappel (2025)',
    'Grippe saisonniere (2025)',
    'Hepatite B (a jour)',
  ],
};

export const ordonnances = [
  {
    id: 'ORD-9001',
    date: '2026-03-10',
    medecin: 'Dr. Sara Benali',
    details: 'Bisoprolol 2.5mg - 1 cp/jour pendant 30 jours',
  },
  {
    id: 'ORD-8942',
    date: '2026-02-16',
    medecin: 'Dr. Youssef El Amrani',
    details: 'Bilan glycemiqe trimestriel + vitamine D',
  },
];

export const analyses = [
  {
    id: 'ANL-5520',
    date: '2026-03-12',
    type: 'Bilan lipidique',
    statut: 'Disponible',
  },
  {
    id: 'ANL-5443',
    date: '2026-02-20',
    type: 'Radiographie thoracique',
    statut: 'Disponible',
  },
  {
    id: 'ANL-5366',
    date: '2026-01-28',
    type: 'Hemoglobine glyquee (HbA1c)',
    statut: 'Disponible',
  },
];

export const rendezVousInitiaux = [
  {
    id: 'RDV-7741',
    specialite: 'Cardiologie',
    medecin: 'Dr. Sara Benali',
    date: '2026-04-08',
    heure: '09:00',
    motif: 'Controle tension arterielle',
    statut: 'Confirme',
  },
  {
    id: 'RDV-7629',
    specialite: 'Pneumologie',
    medecin: 'Dr. Hajar Boussif',
    date: '2026-04-15',
    heure: '13:00',
    motif: 'Suivi asthme saisonnier',
    statut: 'En attente',
  },
];
