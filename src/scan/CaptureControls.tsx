import { useRef } from 'react';
import { Button, TextInput, View } from 'react-native';
import { CameraView } from 'expo-camera';
import * as Picker from 'expo-image-picker';
import TextRecognition from '@react-native-ml-kit/text-recognition';
import type { ScanSession } from '@scanbite/contracts/session';
import type { useBarcodeScanner } from './useBarcodeScanner';
import { styles } from './styles';

const imageOptions: Picker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1 };

function useLabelPhoto(scan: ScanSession) {
  const pickerOpen = useRef(false);

  return async function pickPhoto(source: 'camera' | 'library') {
    if (pickerOpen.current) return;
    pickerOpen.current = true;
    try {
      if (source === 'camera' && !(await Picker.requestCameraPermissionsAsync()).granted) {
        scan.setError('Camera access is unavailable. Upload a photo or enter the label text.');
        return;
      }
      const response =
        source === 'camera'
          ? await Picker.launchCameraAsync(imageOptions)
          : await Picker.launchImageLibraryAsync(imageOptions);
      if (response.canceled) return;

      const { mimeType, uri } = response.assets[0];
      if (mimeType && !/^image\/(jpeg|png|heic|heif)$/.test(mimeType)) {
        scan.setError('Choose a JPEG, PNG, or supported HEIC image.');
        return;
      }
      void scan.photo(uri, async () => (await TextRecognition.recognize(uri)).text);
    } catch {
      scan.setError('Could not open the photo. Try another photo or enter the label text.');
    } finally {
      pickerOpen.current = false;
    }
  };
}

type CaptureProps = {
  scan: ScanSession;
  scanner: ReturnType<typeof useBarcodeScanner>;
};

export function CaptureControls({ scan, scanner }: CaptureProps) {
  const pickPhoto = useLabelPhoto(scan);

  function handleCameraError() {
    scanner.closeCamera();
    scan.setError('Camera unavailable. Type the barcode.');
  }

  return (
    <View style={styles.card}>
      <Button title="Scan barcode" onPress={scanner.openCamera} />
      <Button title="Type barcode" onPress={() => scanner.setInputVisible(!scanner.inputVisible)} />
      <Button title="Take label photo" onPress={() => pickPhoto('camera')} />
      <Button title="Upload label photo" onPress={() => pickPhoto('library')} />
      {scanner.inputVisible && (
        <>
          <TextInput
            style={styles.input}
            accessibilityLabel="Barcode"
            placeholder="Barcode"
            keyboardType="number-pad"
            maxLength={14}
            value={scanner.input}
            onChangeText={scanner.setInput}
          />
          <Button
            title="Look up"
            disabled={scan.busy}
            onPress={() => scan.lookup(scanner.input.trim())}
          />
        </>
      )}
      {scanner.cameraOpen && (
        <>
          <CameraView
            style={styles.camera}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['ean8', 'ean13', 'upc_a', 'itf14'] }}
            onMountError={handleCameraError}
            onBarcodeScanned={({ data }) => scanner.readBarcode(data)}
          />
          <Button title="Close camera" onPress={scanner.closeCamera} />
        </>
      )}
    </View>
  );
}
