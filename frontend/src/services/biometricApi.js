import api from '../api';

const BIOMETRIC_TOKEN_KEY = 'biometric_access_token';
const BIOMETRIC_REQUEST_TIMEOUT_MS = 45000;

export const getAuthToken = () => localStorage.getItem('token');
export const getBiometricToken = () => localStorage.getItem(BIOMETRIC_TOKEN_KEY);

export const setBiometricToken = (token) => {
  if (!token) {
    return;
  }

  localStorage.setItem(BIOMETRIC_TOKEN_KEY, token);
};

export const clearBiometricToken = () => {
  localStorage.removeItem(BIOMETRIC_TOKEN_KEY);
};

export const faceLogin = ({ probeImage, emailHint }) =>
  api
    .post('/biometric/face-login', {
      face_probe: probeImage,
      email_hint: emailHint || undefined,
    }, {
      timeout: BIOMETRIC_REQUEST_TIMEOUT_MS,
    })
    .then((response) => response.data);

export const enrollRegistrationFace = (probeImage) =>
  api.post('/biometric/enroll-face', { face_probe: probeImage }, { timeout: BIOMETRIC_REQUEST_TIMEOUT_MS }).then((response) => response.data);

export const refreshEnrolledFace = (probeImage) =>
  api.post('/biometric/refresh-face', { face_probe: probeImage }, { timeout: BIOMETRIC_REQUEST_TIMEOUT_MS }).then((response) => response.data);

export const verifyPatientMedicalAccess = (probeImage) =>
  api.post('/patient/medical-access/verify-face', { face_probe: probeImage }, { timeout: BIOMETRIC_REQUEST_TIMEOUT_MS }).then((response) => response.data);

export const getPatientMedicalData = (unlockToken) =>
  api
    .get('/patient/medical-data', {
      headers: unlockToken ? { 'X-Sensitive-Unlock': unlockToken } : undefined,
    })
    .then((response) => response.data);

export const createQrSession = ({ requesterEmail, requesterUserId, payload }) =>
  api
    .post('/biometric/qr/sessions', {
      requester_email: requesterEmail || undefined,
      requester_user_id: requesterUserId || undefined,
      payload: payload || undefined,
    })
    .then((response) => response.data);

export const getQrSessionStatus = (sessionCode) =>
  api.get(`/biometric/qr/sessions/${sessionCode}`).then((response) => response.data);

export const approveQrSession = (sessionCode) =>
  api.post(`/biometric/qr/sessions/${sessionCode}/approve`).then((response) => response.data);

export const exchangeQrSession = (sessionCode, challenge) =>
  api.post(`/biometric/qr/sessions/${sessionCode}/exchange`, { challenge }).then((response) => response.data);

export const biometricApi = {
  enrollFace: (face_probe) => api.post('/biometric/enroll-face', { face_probe }, { timeout: BIOMETRIC_REQUEST_TIMEOUT_MS }),
  refreshFace: (face_probe) => api.post('/biometric/refresh-face', { face_probe }, { timeout: BIOMETRIC_REQUEST_TIMEOUT_MS }),
  faceLogin: (payload) => api.post('/biometric/face-login', payload, { timeout: BIOMETRIC_REQUEST_TIMEOUT_MS }),
  verifyPatientMedicalAccess: (face_probe) => api.post('/patient/medical-access/verify-face', { face_probe }, { timeout: BIOMETRIC_REQUEST_TIMEOUT_MS }),
  getPatientMedicalData: (unlockToken) =>
    api.get('/patient/medical-data', {
      headers: unlockToken ? { 'X-Sensitive-Unlock': unlockToken } : undefined,
    }),
  createQrSession: (payload) => api.post('/biometric/qr/sessions', payload),
  getQrSessionStatus: (sessionCode) => api.get(`/biometric/qr/sessions/${sessionCode}`),
  approveQrSession: (sessionCode) => api.post(`/biometric/qr/sessions/${sessionCode}/approve`),
  exchangeQrSession: (sessionCode, challenge) => api.post(`/biometric/qr/sessions/${sessionCode}/exchange`, { challenge }),
};

export default biometricApi;
