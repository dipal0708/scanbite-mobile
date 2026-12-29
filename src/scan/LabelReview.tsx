import { useState } from 'react';
import { Image, ScrollView, View } from 'react-native';
import { ImagePlus, ScanBarcode } from 'lucide-react-native';
import type { ScanSession } from '@scanbite/contracts/session';
import type { Source } from '../api';
import {
  Action,
  Card,
  Copy,
  Field,
  Notice,
  Pill,
  Row,
  Screen,
  Skeleton,
  Title,
  useAction,
} from '../ui';
import { gallery, type Photo } from './CaptureControls';

export type Details = {
  name?: string;
  brand?: string;
  category?: string;
  source: Source;
  images: string[];
};
type ReviewProps = {
  scan: ScanSession;
  details: Details;
  update: (value: Details) => void;
  back: () => void;
  submit: () => void;
  busy: boolean;
  add: (item: Photo, source: Source) => void;
};
export function Manual({
  scan,
  back,
  submit,
  initial,
}: {
  scan: ScanSession;
  back: () => void;
  submit: (value: string) => void;
  initial: string;
}) {
  const [code, setCode] = useState(initial);
  return (
    <Screen title="Enter manually" back={back}>
      <Card>
        <ScanBarcode size={40} color="#69A13B" />
        <Field
          label="Barcode"
          placeholder="Type the digits under the bars"
          keyboardType="number-pad"
          maxLength={14}
          value={code}
          onChangeText={setCode}
        />
        <Notice text={scan.error} />
        <Action label="Look up" disabled={!code.trim()} onPress={() => submit(code.trim())} />
      </Card>
      <Action
        label="Enter label text"
        kind="green"
        onPress={() => {
          scan.setError('');
          scan.setStage('review');
        }}
      />
      {__DEV__ ? (
        <Card>
          <Title size={17}>Development fixtures</Title>
          {(['match', 'unknown', 'conflict', 'unreadable'] as const).map((kind) => (
            <Action
              key={kind}
              label={'Try a sample · ' + kind}
              kind="link"
              onPress={() => scan.startSample(kind)}
            />
          ))}
        </Card>
      ) : null}
    </Screen>
  );
}
export function LabelReview({ scan, details, update, back, submit, busy, add }: ReviewProps) {
  const task = useAction();
  function attach(source: Source) {
    void task.run(async () => {
      const item = await gallery();
      if (item) add(item, source);
    });
  }
  const reading = scan.progress !== null;
  return (
    <Screen title="Review label" back={back}>
      {scan.busy ? <Skeleton /> : null}
      {scan.barcode ? <Copy muted>Barcode · {scan.barcode}</Copy> : null}
      <Notice text={scan.catalogStatus} />
      {scan.catalog ? (
        <Card>
          <Row>
            {scan.catalog.imageUrl ? (
              <Image
                source={{ uri: scan.catalog.imageUrl }}
                style={{ width: 62, height: 70 }}
                resizeMode="contain"
              />
            ) : null}
            <View style={{ flex: 1 }}>
              <Title size={20}>{scan.catalog.name}</Title>
              <Copy muted size={13}>
                {scan.catalog.source} · {String(scan.catalog.retrievedAt).slice(0, 10)}
              </Copy>
            </View>
          </Row>
          {scan.useCatalog ? (
            <>
              <Copy>{scan.catalog.ingredients}</Copy>
              {scan.catalog.nutrition.map((item, i) => (
                <Copy size={13} key={i}>
                  {item.key} · {item.value} {item.unit} per {item.basis}
                </Copy>
              ))}
            </>
          ) : null}
          <Action
            label={scan.useCatalog ? 'Exclude catalog values' : 'Include catalog values'}
            kind="ghost"
            onPress={() => scan.setUseCatalog(!scan.useCatalog)}
          />
        </Card>
      ) : null}
      {details.images.length > 0 && scan.catalog ? (
        <Notice text="Product matched by barcode. Compare the package text below with the catalog values before continuing." />
      ) : null}
      {details.images.length > 0 && !scan.catalog ? (
        <Notice text="Text was read from this photo, but the product is not identified yet. Scan or enter the barcode from the same package for a catalog match, then check the recognized values." />
      ) : null}
      {details.source === 'photo' ? (
        <Notice text="Estimated from a food photo. Check the portion and calories before continuing." />
      ) : null}
      {details.images.length ? (
        <ScrollView horizontal contentContainerStyle={{ gap: 12 }}>
          {details.images.map((uri, i) => (
            <Image
              key={i}
              source={{ uri }}
              style={{ height: 150, width: 130, borderRadius: 18 }}
              resizeMode="contain"
              accessibilityLabel={'Selected photo ' + (i + 1)}
            />
          ))}
        </ScrollView>
      ) : null}
      {reading ? (
        <Card>
          <Copy strong>Reading label…</Copy>
          <Action label="Cancel OCR" onPress={scan.cancelPhoto} kind="link" />
        </Card>
      ) : null}
      {scan.pending ? (
        <Card>
          <Title size={17}>New text found</Title>
          <Copy>{scan.pending}</Copy>
          <Action
            label="Append to label"
            onPress={() => {
              scan.setLabel([scan.label, scan.pending].join('\n'));
              scan.setPending('');
            }}
          />
          <Action label="Use new OCR text" onPress={scan.acceptPhotoText} kind="ghost" />
          <Action label="Keep edited text" onPress={() => scan.setPending('')} kind="link" />
        </Card>
      ) : null}
      <Card>
        <Field
          label="Food name"
          autoCapitalize="words"
          maxLength={200}
          value={details.name ?? scan.catalog?.name ?? ''}
          onChangeText={(name) => update({ ...details, name })}
          placeholder="Name your food"
        />
        <Field
          label="Brand"
          maxLength={160}
          value={details.brand ?? scan.catalog?.brand ?? ''}
          onChangeText={(brand) => update({ ...details, brand })}
        />
        <Field
          label="Category"
          maxLength={120}
          value={details.category ?? scan.catalog?.category ?? ''}
          onChangeText={(category) => update({ ...details, category })}
        />
        <Field
          label="Package text"
          multiline
          maxLength={12000}
          value={scan.label}
          onChangeText={scan.setLabel}
          placeholder={'Ingredients: …\nServing size: … g\nPer serving\n… kcal\nProtein … g'}
        />
        <Copy muted size={13}>
          Check ingredients, serving size and units. Put “Per serving”, “Per 100 g” or “Per 100 ml”
          above each column. Keep total sugar and added sugar separate. Leave unknowns blank.
        </Copy>
        {scan.original ? (
          <Action
            kind="link"
            label="Restore original OCR text"
            onPress={() => {
              scan.setLabel(scan.original);
              scan.setPending('');
            }}
          />
        ) : null}
        {!scan.pending && !reading && details.images.length < 6 ? (
          <>
            <Row>
              <ImagePlus color="#669646" size={19} />
              <Copy strong size={14}>
                Add a photo from gallery
              </Copy>
            </Row>
            <Row wrap>
              {(['Front', 'Ingredients', 'Nutrition label'] as const).map((s) => (
                <Pill
                  key={s}
                  label={s}
                  onPress={() => attach(s === 'Ingredients' ? 'ingredients' : 'label')}
                />
              ))}
            </Row>
          </>
        ) : null}
        {task.feedback}
      </Card>
      <Title size={19}>Check diet fit</Title>
      <Row wrap>
        {(['none', 'vegetarian', 'vegan'] as const).map((diet) => (
          <Pill
            key={diet}
            label={diet === 'none' ? 'No preference' : diet[0].toUpperCase() + diet.slice(1)}
            active={scan.diet === diet}
            onPress={() => scan.setDiet(diet)}
          />
        ))}
      </Row>
      <Notice text={scan.error} />
      <Copy muted size={13}>
        Reviewing a scan does not add it to your diary.
      </Copy>
      <Action
        label="See results"
        loading={busy}
        disabled={reading || scan.busy || !!scan.pending || task.busy}
        onPress={submit}
      />
    </Screen>
  );
}
