import { Button, Image, Text, TextInput, View } from 'react-native';
import type { Diet } from '@scanbite/contracts';
import type { ScanSession } from '@scanbite/contracts/session';
import { styles } from './styles';

const diets: { value: Diet; name: string }[] = [
  { value: 'none', name: 'No preference' },
  { value: 'vegetarian', name: 'Vegetarian' },
  { value: 'vegan', name: 'Vegan' },
];

type ReviewProps = {
  scan: ScanSession;
  onSubmit: () => void;
};

export function LabelReview({ scan, onSubmit }: ReviewProps) {
  const hasEvidence = scan.label.trim() || (scan.useCatalog && scan.catalog);
  const readingPhoto = scan.progress !== null;

  function restoreOriginal() {
    scan.setLabel(scan.original);
    scan.setPending('');
  }

  return (
    <View style={styles.card}>
      {scan.barcode ? <Text>Barcode {scan.barcode}</Text> : null}
      {scan.catalogStatus ? <Text>{scan.catalogStatus}</Text> : null}
      {scan.catalog && (
        <>
          <Text style={styles.heading}>{scan.catalog.name}</Text>
          <Text>
            {scan.catalog.source} · {String(scan.catalog.retrievedAt).slice(0, 10)}
          </Text>
          <Button
            title={scan.useCatalog ? 'Continue without catalog' : 'Include catalog'}
            onPress={() => scan.setUseCatalog(!scan.useCatalog)}
          />
        </>
      )}

      {scan.image ? (
        <Image
          source={{ uri: scan.image }}
          style={styles.preview}
          resizeMode="contain"
          accessibilityLabel="Selected food label"
        />
      ) : null}
      {readingPhoto && (
        <>
          <Text accessibilityLiveRegion="polite">Reading label…</Text>
          <Button title="Cancel OCR" onPress={scan.cancelPhoto} />
        </>
      )}
      {scan.pending ? (
        <>
          <Text>{scan.pending}</Text>
          <Button title="Use new OCR text" onPress={scan.acceptPhotoText} />
          <Button title="Keep edited text" onPress={() => scan.setPending('')} />
        </>
      ) : null}

      <Text style={styles.heading}>Package text</Text>
      <TextInput
        style={[styles.input, styles.label]}
        accessibilityLabel="Package text"
        multiline
        maxLength={12000}
        value={scan.label}
        onChangeText={scan.setLabel}
      />
      {scan.original ? (
        <Button title="Restore original OCR text" onPress={restoreOriginal} />
      ) : null}
      <Text style={styles.heading}>Diet preference</Text>
      {diets.map(({ value, name }) => (
        <Button
          key={value}
          title={name}
          disabled={scan.diet === value}
          onPress={() => scan.setDiet(value)}
        />
      ))}
      <Button
        title={hasEvidence ? 'See results' : 'See what’s unknown'}
        disabled={scan.busy || readingPhoto || Boolean(scan.pending)}
        onPress={onSubmit}
      />
    </View>
  );
}
