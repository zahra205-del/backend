import { useState } from 'react';
import useFaceCapture from '../../hooks/useFaceCapture';

const AuthFaceCapture = ({ onCapture, busy = false }) => {
  const { videoRef, cameraActive, error, startCamera, stopCamera, captureFrame } = useFaceCapture();
  const [preview, setPreview] = useState(null);

  const handleCapture = () => {
    const shot = captureFrame();
    if (!shot) {
      return;
    }

    setPreview(shot);

    if (onCapture) {
      onCapture(shot);
    }
  };

  const handleReset = async () => {
    setPreview(null);
    await startCamera();
  };

  return (
    <div className="space-y-4">
      {error ? <p className="text-sm text-rose-700">{error}</p> : null}

      {!preview ? (
        <div className="space-y-3">
          <div className="aspect-video overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
            <video ref={videoRef} className="h-full w-full object-cover" playsInline muted />
          </div>

          <div className="flex flex-wrap gap-3">
            {!cameraActive ? (
              <button
                type="button"
                onClick={startCamera}
                className="app-button-secondary"
              >
                Activer la camera
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleCapture}
                  disabled={busy}
                  className="app-button-primary disabled:cursor-not-allowed disabled:opacity-70"
                >
                  Capturer
                </button>
                <button
                  type="button"
                  onClick={stopCamera}
                  disabled={busy}
                  className="app-button-secondary disabled:cursor-not-allowed disabled:opacity-70"
                >
                  Couper la camera
                </button>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <img src={preview} alt="Capture visage" className="rounded-2xl border border-slate-200" />
          <button
            type="button"
            onClick={handleReset}
            disabled={busy}
            className="app-button-secondary disabled:cursor-not-allowed disabled:opacity-70"
          >
            Reprendre
          </button>
        </div>
      )}
    </div>
  );
};

export default AuthFaceCapture;
