import axios from 'axios';

const DATA_CHANGED_EVENT = 'erp:data-changed';
const DATA_CHANGED_STORAGE_KEY = 'erp_data_changed';

const resolveApiBaseUrl = () => {
  const configured = (import.meta.env.VITE_API_URL || '').trim();
  if (configured) {
    return configured;
  }

  if (typeof globalThis !== 'undefined' && globalThis.window?.location?.hostname) {
    return `http://${globalThis.window.location.hostname}:8000/api`;
  }

  return 'http://127.0.0.1:8000/api';
};

const api = axios.create({
  baseURL: resolveApiBaseUrl(),
  timeout: 12000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

api.interceptors.response.use((response) => {
  const method = String(response?.config?.method || '').toLowerCase();

  if (['post', 'put', 'patch', 'delete'].includes(method)) {
    const payload = {
      method,
      url: response?.config?.url || '',
      ts: Date.now(),
    };

    if (typeof globalThis !== 'undefined' && globalThis.window) {
      globalThis.window.dispatchEvent(new CustomEvent(DATA_CHANGED_EVENT, { detail: payload }));
      globalThis.window.localStorage.setItem(DATA_CHANGED_STORAGE_KEY, JSON.stringify(payload));
    }
  }

  return response;
});

export default api;

export const authApi = {
  login: (payload) => api.post('/login', payload),
  register: (payload) => api.post('/register', payload),
  me: () => api.get('/user'),
  logout: () => api.post('/logout'),
};

export const patientApi = {
  list: (params = {}) => api.get('/patients', { params }),
  show: (id) => api.get(`/patients/${id}`),
  create: (payload) => api.post('/patients', payload),
  update: (id, payload) => api.put(`/patients/${id}`, payload),
  remove: (id) => api.delete(`/patients/${id}`),
  updateMedicalRecord: (id, payload) => api.patch(`/patients/${id}/medical-record`, payload),
  uploadAnalysisScan: (id, formData) => api.post(`/patients/${id}/analyses`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  updateAnalysisScan: (patientId, analysisId, formData) => api.patch(`/patients/${patientId}/analyses/${analysisId}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  deleteAnalysisScan: (patientId, analysisId) => api.delete(`/patients/${patientId}/analyses/${analysisId}`),
  createAdmission: (payload) => api.post('/admissions', payload),
  dischargeAdmission: (id) => api.patch(`/admissions/${id}/discharge`),
};

export const doctorApi = {
  getPatients: (params = {}) => api.get('/doctor/patients', { params }),
  getPatientDetails: (patientId) => api.get(`/doctor/patients/${patientId}`),
  getDoctorNotifications: () => api.get('/doctor/notifications'),
  markDoctorNotificationRead: (id) => api.patch(`/doctor/notifications/${id}/read`),
  markAllDoctorNotificationsRead: () => api.patch('/doctor/notifications/read-all'),
  createConsultation: (payload) => api.post('/consultations', payload),
  getConsultationsByPatient: (patientId) => api.get(`/consultations/patient/${patientId}`),
  getAppointments: (params = {}) => api.get('/appointments', { params }),
  createAppointment: (payload) => api.post('/appointments', payload),
  updateAppointment: (appointmentId, payload) => api.put(`/appointments/${appointmentId}`, payload),
  cancelAppointment: (appointmentId) => api.delete(`/appointments/${appointmentId}`),
};

export const adminApi = {
  getDashboard: () => api.get('/admin/dashboard'),
  listUsers: (params = {}) => api.get('/admin/users', { params }),
  createUser: (payload) => api.post('/admin/users', payload),
  updateUser: (id, payload) => api.put(`/admin/users/${id}`, payload),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  toggleUserActive: (id) => api.patch(`/admin/users/${id}/toggle-active`),
  listRoles: () => api.get('/admin/roles'),
  createRole: (payload) => api.post('/admin/roles', payload),
  assignRole: (userId, roleId) => api.post(`/admin/roles/assign/${userId}`, { role_id: roleId }),
  listLogs: (params = {}) => api.get('/admin/logs', { params }),
  listNotifications: (params = {}) => api.get('/admin/notifications', { params }),
  createNotification: (payload) => api.post('/admin/notifications', payload),
  markNotificationRead: (id) => api.patch(`/admin/notifications/${id}/read`),
};

export const userNotificationApi = {
  listMine: (params = {}) => api.get('/notifications/me', { params }),
  markMineRead: (id) => api.patch(`/notifications/me/${id}/read`),
  markAllMineRead: () => api.patch('/notifications/me/read-all'),
};

export const directorApi = {
  getDashboard: () => api.get('/directeur/dashboard'),
};

export const receptionistApi = {
  listPatients: (params = {}) => api.get('/patients', { params }),
  getPatientDetails: (patientId) => api.get(`/patients/${patientId}`),
  updatePatient: (patientId, payload) => api.put(`/patients/${patientId}`, payload),
  listAppointments: (params = {}) => api.get('/appointments', { params }),
  createAppointment: (payload) => api.post('/appointments', payload),
  updateAppointment: (appointmentId, payload) => api.put(`/appointments/${appointmentId}`, payload),
  updateAppointmentStatus: (appointmentId, payload) => api.patch(`/appointments/${appointmentId}/status`, payload),
  cancelAppointment: (appointmentId) => api.delete(`/appointments/${appointmentId}`),
  createPatient: (payload) => api.post('/patients', payload),
  listAdmissions: (params = {}) => api.get('/admissions', { params }),
  createAdmission: (payload) => api.post('/admissions', payload),
  updateAdmissionStatus: (id, payload) => api.patch(`/admissions/${id}/status`, payload),
  listOrientations: (params = {}) => api.get('/reception/orientations', { params }),
  createOrientation: (payload) => api.post('/reception/orientations', payload),
  updateOrientationStatus: (id, payload) => api.patch(`/reception/orientations/${id}/status`, payload),
  getAvailabilities: () => api.get('/reception/availabilities'),
};

export const hospitalizationApi = {
  listServices: () => api.get('/services'),
  getService: (serviceId) => api.get(`/services/${serviceId}`),
  getServiceOccupancy: (serviceId) => api.get(`/services/${serviceId}/occupancy`),

  listRooms: (params = {}) => api.get('/rooms', { params }),
  listRoomsByService: (serviceId) => api.get(`/services/${serviceId}/rooms`),

  listBeds: (params = {}) => api.get('/beds', { params }),
  listAvailableBedsByRoom: (roomId) => api.get(`/beds/available/by-room/${roomId}`),
  listAvailableBedsByService: (serviceId) => api.get(`/beds/available/by-service/${serviceId}`),

  createService: (payload) => api.post('/services', payload),
  updateService: (id, payload) => api.patch(`/services/${id}`, payload),
  deleteService: (id) => api.delete(`/services/${id}`),

  createRoom: (payload) => api.post('/rooms', payload),
  updateRoom: (id, payload) => api.patch(`/rooms/${id}`, payload),
  deleteRoom: (id) => api.delete(`/rooms/${id}`),

  createBed: (payload) => api.post('/beds', payload),
  updateBed: (id, payload) => api.patch(`/beds/${id}`, payload),
  updateBedStatus: (id, status) => api.patch(`/beds/${id}/status`, { status }),
  deleteBed: (id) => api.delete(`/beds/${id}`),
};

export const ordonnanceApi = {
  list: (params = {}) => api.get('/ordonnances', { params }),
  create: (payload) => api.post('/ordonnances', payload),
  show: (id) => api.get(`/ordonnances/${id}`),
};

export const pharmacyApi = {
  listProducts: (params = {}) => api.get('/pharmacy/products', { params }),
  listExpiredProducts: (params = {}) => api.get('/pharmacy/products/expired', { params }),
  createProduct: (payload) => api.post('/pharmacy/products', payload),
  updateProduct: (id, payload) => api.put(`/pharmacy/products/${id}`, payload),
  stockIn: (payload) => api.post('/pharmacy/stock/in', payload),
  stockOut: (payload) => api.post('/pharmacy/stock/out', payload),
  dispense: (payload) => api.post('/pharmacy/dispense', payload),

  listMovements: (params = {}) => api.get('/pharmacy/movements', { params }),
  createMovement: (payload) => api.post('/pharmacy/movements', payload),

  listLowStockAlerts: () => api.get('/pharmacy/alerts/low-stock'),
};

export const messagingApi = {
  listConversations: () => api.get('/conversations'),
  getConversation: (conversationId) => api.get(`/conversations/${conversationId}`),
  listMessages: (conversationId) => api.get(`/messages/${conversationId}`),
  sendMessage: (payload) => api.post('/messages', payload),
};
