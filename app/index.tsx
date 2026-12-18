import { Button, ScrollView, Text, View } from 'react-native';
import { useScan } from '@scanbite/contracts/session';
import { CaptureControls } from '../src/scan/CaptureControls';
import { LabelReview } from '../src/scan/LabelReview';
import { ScanResults } from '../src/scan/ScanResults';
import { useBarcodeScanner } from '../src/scan/useBarcodeScanner';
import { styles } from '../src/scan/styles';

const titles = {
  home: 'Read the label',
  review: 'Review the label',
  results: 'Your results',
};

export default function Home() {
  const scan = useScan(process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:4000');
  const scanner = useBarcodeScanner(scan);

  function reset() {
    scanner.reset();
    scan.reset();
  }

  function startAlternative(barcode: string, method: 'camera' | 'manual') {
    reset();
    scanner.setInput(barcode);
    if (method === 'camera') void scanner.openCamera();
    else scanner.setInputVisible(true);
  }

  function submitReview() {
    scanner.closeCamera();
    void scan.submit();
  }

  return (
    <ScrollView contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>{titles[scan.stage]}</Text>
      {scan.error ? (
        <Text accessibilityRole="alert" style={styles.notice}>
          {scan.error}
        </Text>
      ) : null}
      {scan.busy && <Text>Contacting ScanBite…</Text>}

      {scan.stage !== 'results' && <CaptureControls scan={scan} scanner={scanner} />}
      {scan.stage === 'home' && (
        <View style={styles.card}>
          <Button title="Enter label text" onPress={() => scan.setStage('review')} />
          <Button title="Try a sample" onPress={() => scan.startSample()} />
          <Button title="Unknown barcode sample" onPress={() => scan.startSample('unknown')} />
          <Button title="Unreadable photo sample" onPress={() => scan.startSample('unreadable')} />
          <Button
            title="Conflicting information sample"
            onPress={() => scan.startSample('conflict')}
          />
        </View>
      )}
      {scan.stage === 'review' && <LabelReview scan={scan} onSubmit={submitReview} />}
      <ScanResults scan={scan} onAlternative={startAlternative} />
      {scan.stage !== 'home' && <Button title="Start over" onPress={reset} />}
    </ScrollView>
  );
}
