import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'wms_device_mode';

const DevicePreferenceContext = createContext(null);

export function DevicePreferenceProvider({ children }) {
  const [deviceMode, setDeviceModeState] = useState(() => {
    try {
      const v = localStorage.getItem(STORAGE_KEY);
      return v === 'desktop' || v === 'mobile' ? v : null;
    } catch {
      return null;
    }
  });

  const setDeviceMode = (mode) => {
    if (mode !== 'desktop' && mode !== 'mobile') return;
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      /* ignore */
    }
    document.documentElement.setAttribute('data-wms-device', mode);
    setDeviceModeState(mode);
  };

  useEffect(() => {
    if (deviceMode) {
      document.documentElement.setAttribute('data-wms-device', deviceMode);
    } else {
      document.documentElement.removeAttribute('data-wms-device');
    }
  }, [deviceMode]);

  const value = useMemo(
    () => ({
      deviceMode,
      setDeviceMode,
      hasChosenDevice: deviceMode !== null,
      isMobileLayout: deviceMode === 'mobile',
      isDesktopLayout: deviceMode === 'desktop',
    }),
    [deviceMode]
  );

  return (
    <DevicePreferenceContext.Provider value={value}>
      {children}
    </DevicePreferenceContext.Provider>
  );
}

export function useDevicePreference() {
  const ctx = useContext(DevicePreferenceContext);
  if (!ctx) {
    throw new Error('useDevicePreference must be used within DevicePreferenceProvider');
  }
  return ctx;
}
