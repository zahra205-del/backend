import { useEffect, useMemo, useState } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { enrollRegistrationFace, refreshEnrolledFace } from '../services/biometricApi';
import AuthFaceCapture from './auth/AuthFaceCapture';

const UserFaceBadge = ({ user, fallbackLetter = 'U', compact = false }) => {
  const { refreshUser } = useAuth();
  const [facePreviewFailed, setFacePreviewFailed] = useState(false);
  const [isRefreshFaceOpen, setIsRefreshFaceOpen] = useState(false);
  const [refreshProbe, setRefreshProbe] = useState(null);
  const [refreshBusy, setRefreshBusy] = useState(false);
  const [refreshMessage, setRefreshMessage] = useState('');
  const [refreshError, setRefreshError] = useState('');

  const hasFaceIdEnabled = [true, 1, '1'].includes(user?.biometric_enabled);

  const faceImageUrl = useMemo(() => {
    const storedPath = user?.biometric_face_image_path;

    if (!storedPath || typeof storedPath !== 'string') {
      return null;
    }

    if (/^https?:\/\//i.test(storedPath) || storedPath.startsWith('data:image/')) {
      return storedPath;
    }

    const apiBaseUrl = api?.defaults?.baseURL || '';
    const backendOrigin = apiBaseUrl.replace(/\/api\/?$/, '');
    const normalizedPath = storedPath.startsWith('/') ? storedPath : `/storage/${storedPath}`;

    return backendOrigin ? `${backendOrigin}${normalizedPath}` : normalizedPath;
  }, [user?.biometric_face_image_path]);

  useEffect(() => {
    setFacePreviewFailed(false);
  }, [faceImageUrl]);

  const showEnrolledFacePreview = Boolean(faceImageUrl) && !facePreviewFailed;
  const showBiometricFallbackBadge = hasFaceIdEnabled && !showEnrolledFacePreview;
  const isEnrollmentFlow = !hasFaceIdEnabled;
  const canManageFace = true;
  const refreshActionLabel = isEnrollmentFlow
    ? 'Activer Face ID'
    : (showEnrolledFacePreview ? 'Mettre a jour' : 'Actualiser Face ID');

  const handleRefreshFace = async () => {
    if (!refreshProbe) {
      setRefreshError('Capture du visage requise.');
      return;
    }

    setRefreshBusy(true);
    setRefreshError('');
    setRefreshMessage('');

    try {
      const result = isEnrollmentFlow
        ? await enrollRegistrationFace(refreshProbe)
        : await refreshEnrolledFace(refreshProbe);

      if (!result?.user?.biometric_face_image_path && !result?.face_image_path && !result?.face_image_url) {
        throw new Error('Image du visage non enregistree.');
      }

      await refreshUser();
      setRefreshMessage(isEnrollmentFlow ? 'Face ID active avec succes.' : 'Visage actualise avec succes.');
      setIsRefreshFaceOpen(false);
      setRefreshProbe(null);
    } catch (error) {
      setRefreshError(error?.response?.data?.message || error?.message || 'Echec de la mise a jour Face ID.');
    } finally {
      setRefreshBusy(false);
    }
  };

  return (
    <div className="flex flex-col items-end">
      <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-cyan-600 to-emerald-500 text-sm font-black text-white shadow-lg shadow-cyan-500/20">
        {showEnrolledFacePreview ? (
          <img
            src={faceImageUrl}
            alt="Visage enrole"
            className="h-full w-full object-cover"
            onError={() => setFacePreviewFailed(true)}
          />
        ) : (
          (user?.name || fallbackLetter).slice(0, 1).toUpperCase()
        )}
      </div>

      {!compact && showBiometricFallbackBadge ? (
        <span className="mt-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
          Biometrie active
        </span>
      ) : null}

      {!compact && canManageFace ? (
        <button
          type="button"
          onClick={() => {
            setIsRefreshFaceOpen((open) => !open);
            setRefreshError('');
            setRefreshMessage('');
          }}
          className={`mt-1 text-[10px] font-semibold ${showEnrolledFacePreview ? 'text-slate-500 hover:text-cyan-700' : 'text-cyan-700'} hover:underline`}
        >
          {refreshActionLabel}
        </button>
      ) : null}

      {!compact && refreshMessage ? <p className="mt-1 text-[10px] text-emerald-700">{refreshMessage}</p> : null}
      {!compact && refreshError ? <p className="mt-1 text-[10px] text-rose-700">{refreshError}</p> : null}

      {!compact && canManageFace && isRefreshFaceOpen ? (
        <div className="mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
          <AuthFaceCapture onCapture={setRefreshProbe} busy={refreshBusy} />
          <button
            type="button"
            onClick={handleRefreshFace}
            disabled={refreshBusy}
            className="app-button-primary mt-3 w-full disabled:cursor-not-allowed disabled:opacity-70"
          >
            {refreshBusy ? 'Traitement...' : (isEnrollmentFlow ? 'Activer Face ID' : 'Mettre a jour le visage')}
          </button>
        </div>
      ) : null}
    </div>
  );
};

export default UserFaceBadge;
