import { useEffect, useRef } from 'react';

const DATA_CHANGED_EVENT = 'erp:data-changed';
const STORAGE_KEY = 'erp_data_changed';

const useDataSync = (loader, options = {}) => {
  const {
    deps = [],
    intervalMs = 20000,
    enabled = true,
    runImmediately = true,
  } = options;

  const loaderRef = useRef(loader);
  const inFlightRef = useRef(false);
  const pendingRef = useRef(false);

  useEffect(() => {
    loaderRef.current = loader;
  }, [loader]);

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    let disposed = false;

    const runLoader = () => {
      if (inFlightRef.current) {
        pendingRef.current = true;
        return;
      }

      inFlightRef.current = true;

      Promise.resolve(loaderRef.current?.())
        .catch(() => undefined)
        .finally(() => {
          inFlightRef.current = false;

          if (disposed) {
            pendingRef.current = false;
            return;
          }

          if (pendingRef.current) {
            pendingRef.current = false;
            runLoader();
          }
        });
    };

    if (runImmediately) {
      runLoader();
    }

    const onFocus = () => runLoader();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        runLoader();
      }
    };

    const onDataChanged = () => runLoader();
    const onStorage = (event) => {
      if (event.key === STORAGE_KEY) {
        runLoader();
      }
    };

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        runLoader();
      }
    }, intervalMs);

    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener(DATA_CHANGED_EVENT, onDataChanged);
    window.addEventListener('storage', onStorage);

    return () => {
      disposed = true;
      pendingRef.current = false;
      window.clearInterval(intervalId);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener(DATA_CHANGED_EVENT, onDataChanged);
      window.removeEventListener('storage', onStorage);
    };
  }, [enabled, intervalMs, runImmediately, ...deps]);
};

export default useDataSync;
