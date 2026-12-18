import { useRef, useState } from 'react';
import { useCameraPermissions } from 'expo-camera';
import { validBarcode } from '@scanbite/contracts';
import type { ScanSession } from '@scanbite/contracts/session';

const permissionError = 'Camera access is unavailable. Type the barcode instead.';

export function useBarcodeScanner(scan: ScanSession) {
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraOpen, setCameraOpen] = useState(false);
  const [inputVisible, setInputVisible] = useState(false);
  const [input, setInput] = useState('');
  const acceptingScans = useRef(false);

  async function openCamera() {
    setInputVisible(true);
    try {
      const access = permission?.granted ? permission : await requestPermission();
      if (!access.granted) {
        scan.setError(permissionError);
        return;
      }
      acceptingScans.current = true;
      setCameraOpen(true);
    } catch {
      scan.setError(permissionError);
    }
  }

  function closeCamera() {
    // Several frames can arrive before React unmounts the camera.
    acceptingScans.current = false;
    setCameraOpen(false);
  }

  function readBarcode(data: string) {
    if (!acceptingScans.current || !validBarcode(data)) return;
    closeCamera();
    setInput(data);
    void scan.lookup(data);
  }

  function reset() {
    closeCamera();
    setInputVisible(false);
    setInput('');
  }

  return {
    cameraOpen,
    openCamera,
    closeCamera,
    readBarcode,
    inputVisible,
    setInputVisible,
    input,
    setInput,
    reset,
  };
}
