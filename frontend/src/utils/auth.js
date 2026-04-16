export const roleDashboardRoutes = {
  admin: '/admin',
  directeur: '/directeur',
  medecin: '/medecin',
  infirmiere: '/infirmiere',
  infirmier: '/infirmiere',
  patient: '/patient',
  receptionniste: '/receptionniste',
  pharmacien: '/pharmacien',
};

export const roleWorkspaceRoutes = {
  admin: '/admin/espace-3d',
  directeur: '/directeur/espace-3d',
  medecin: '/medecin/espace-3d',
  infirmiere: '/infirmiere/espace-3d',
  infirmier: '/infirmiere/espace-3d',
  patient: '/patient/espace-3d',
  receptionniste: '/receptionniste/espace-3d',
  pharmacien: '/pharmacien/espace-3d',
};

export const getDashboardPathByRole = (role) => roleDashboardRoutes[role] || '/login';
export const getClassicDashboardPathByRole = (role) => roleDashboardRoutes[role] || '/login';
export const getWorkspacePathByRole = (role) => roleWorkspaceRoutes[role] || '/login';
