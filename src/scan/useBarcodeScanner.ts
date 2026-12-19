import { useEffect, useRef, useState } from 'react';
import { AppState, Linking } from 'react-native';
import { useCameraPermissions } from 'expo-camera';
import { validBarcode } from '@scanbite/contracts';
import { haptic } from '../ui';

export function useBarcodeScanner(active: boolean, onRead: (code: string) => void) {
  const [permission, requestPermission, checkPermission] = useCameraPermissions();
  const [foreground, setForeground] = useState(AppState.currentState === 'active');
  const [error, setError] = useState('');
  const accepting = useRef(false);
  const cameraOpen = Boolean(active && foreground && permission?.granted && !error);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      setForeground(state === 'active');
      if (state === 'active')
        void checkPermission().catch(() => setError('Could not check camera access.'));
      else accepting.current = false;
    });
    return () => sub.remove();
  }, [checkPermission]);
  useEffect(() => {
    accepting.current = cameraOpen;
    return () => {
      accepting.current = false;
    };
  }, [cameraOpen]);
  function readBarcode(data: string) {
    if (!accepting.current || !validBarcode(data)) return;
    accepting.current = false;
    haptic();
    onRead(data);
  }
  async function request() {
    setError('');
    try {
      if (permission?.granted) await checkPermission();
      else if (permission?.canAskAgain === false) await Linking.openSettings();
      else await requestPermission();
    } catch {
      setError('Camera unavailable. Upload a photo or enter a barcode.');
    }
  }
  return { cameraOpen, readBarcode, request, error, setError, permission };
}
