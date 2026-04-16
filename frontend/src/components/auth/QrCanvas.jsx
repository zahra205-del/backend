import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

const QrCanvas = ({ value = '' }) => {
  const [dataUrl, setDataUrl] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;

    if (!value) {
      setDataUrl('');
      setError('');
      return () => {
        mounted = false;
      };
    }

    QRCode.toDataURL(value, {
      width: 220,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (!mounted) {
          return;
        }

        setDataUrl(url);
        setError('');
      })
      .catch(() => {
        if (!mounted) {
          return;
        }

        setDataUrl('');
        setError('Generation du QR impossible.');
      });

    return () => {
      mounted = false;
    };
  }, [value]);

  if (!value) {
    return null;
  }

  return (
    <div className="inline-flex flex-col items-center gap-2 rounded-xl border border-slate-200 bg-white p-3">
      {dataUrl ? (
        <img src={dataUrl} alt="Code QR session" className="h-[220px] w-[220px] rounded-lg" />
      ) : (
        <div className="flex h-[220px] w-[220px] items-center justify-center rounded-lg bg-slate-100 text-xs text-slate-500">
          QR en cours...
        </div>
      )}
      <p className="text-xs text-slate-500">Visualisation de session</p>
      {error ? <p className="text-xs text-rose-600">{error}</p> : null}
    </div>
  );
};

export default QrCanvas;
