import { useEffect, useState } from 'react';
import { Alert, Image, View } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { useQuery } from '@tanstack/react-query';
import { Heart, Plus, ScanLine, Sparkles, Trash2 } from 'lucide-react-native';
import Animated, {
  FadeInDown,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { goals, type Goal, type Nutrition } from '@scanbite/contracts';
import { api, invalidate, localDay, type SavedScan, type Swaps } from '../api';
import {
  Action,
  Card,
  CircleButton,
  Copy,
  Field,
  Notice,
  Pill,
  Row,
  Screen,
  Title,
  forest,
  lavender,
  lime,
  useAction,
  usePalette,
} from '../ui';

const labels: Record<string, string> = {
  energy: 'Calories',
  protein: 'Protein',
  carbs: 'Carbohydrates',
  fat: 'Total fat',
  saturatedFat: 'Saturated fat',
  sugar: 'Sugar',
  addedSugar: 'Added sugar',
  fiber: 'Fibre',
  sodium: 'Sodium',
  vitaminC: 'Vitamin C',
  vitaminD: 'Vitamin D',
  fvn: 'Fruit, veg & nuts',
  servingWeight: 'Serving size',
  servingVolume: 'Serving volume',
  packageVolume: 'Package volume',
  packageWeight: 'Package size',
};
function label(key: string) {
  return labels[key] ?? key.charAt(0).toUpperCase() + key.slice(1);
}
function value(n: number | null | undefined, unit = '') {
  return n == null ? '—' : Number(n.toFixed(2)) + ' ' + unit;
}
export function serving(scan: SavedScan) {
  const n = scan.analysis.nutrition.find((v) => v.key === 'energy' && v.basis === 'serving');
  const kcal = n?.value ?? scan.servingKcal;
  const weight = scan.analysis.nutrition.find(
    (v) => v.key === 'servingWeight' && v.basis === 'serving',
  )?.value;
  if (scan.source === 'photo' && kcal != null)
    return `About ${value(kcal, 'kcal')} for pictured portion${weight ? ` (~${value(weight, 'g')})` : ''}`;
  return kcal != null ? value(kcal, 'kcal') + ' per serving' : 'Serving kcal unknown';
}
const Ring = Animated.createAnimatedComponent(Circle);
function Score({ score }: { score: number }) {
  const n = useSharedValue(0);
  useEffect(() => {
    n.value = withTiming(score, { duration: 880 });
  }, [n, score]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: Math.PI * 76 * (1 - n.value / 100) }));
  return (
    <View style={{ width: 92, height: 92, justifyContent: 'center', alignItems: 'center' }}>
      <Svg
        width={92}
        height={92}
        viewBox="0 0 92 92"
        style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}
      >
        <Circle cx={46} cy={46} r={38} stroke="#BDCCBA" strokeWidth={8} fill="none" />
        <Ring
          cx={46}
          cy={46}
          r={38}
          stroke="#57902F"
          strokeWidth={8}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={Math.PI * 76}
          animatedProps={props}
        />
      </Svg>
      <Title size={23}>{score}</Title>
      <Copy size={12} muted>
        / 100
      </Copy>
    </View>
  );
}
function BodyEffects({ item }: { item: SavedScan }) {
  const { nutrition, assessment } = item.analysis;
  const concerns = assessment?.concerns ?? [];
  const has = (text: string) => concerns.some((concern) => concern.toLowerCase().includes(text));
  const per100 = (key: string) => nutrition.find((n) => n.key === key && n.basis === '100g');
  const notes: { title: string; text: string }[] = [];
  const sodium = per100('sodium');
  const saturatedFat = per100('saturatedFat');
  const energy = per100('energy');
  const addedSugar = per100('addedSugar');
  if (has('sodium') && sodium)
    notes.push({
      title: 'Blood pressure and heart',
      text: `The label reports ${value(sodium.value, 'mg')} sodium per 100 g. Regularly eating a lot of sodium can raise blood pressure and increase heart and blood-vessel risk.`,
    });
  if (has('saturated fat') && saturatedFat)
    notes.push({
      title: 'Cholesterol and heart',
      text: `The label reports ${value(saturatedFat.value, 'g')} saturated fat per 100 g. Eating a lot of saturated fat often can raise LDL cholesterol and increase heart-disease risk.`,
    });
  if (has('energy') && energy)
    notes.push({
      title: 'Body weight over time',
      text: `This food has ${value(energy.value, 'kcal')} per 100 g. If you regularly eat more energy than your body uses, it can lead to weight gain; portion size and your overall diet matter.`,
    });
  if (has('total sugar') && addedSugar && addedSugar.value > 0)
    notes.push({
      title: 'Teeth',
      text: `The label reports ${value(addedSugar.value, 'g')} added sugar per 100 g. Frequent exposure to sugary foods can contribute to tooth decay.`,
    });
  if (!notes.length && item.source !== 'photo') return null;
  return (
    <Card>
      <Title size={20}>Possible effects over time</Title>
      <Copy>
        One serving does not predict harm to a body part. These are general effects linked to
        regularly eating a lot of certain nutrients. ScanBite only uses values it could read from
        this scan.
      </Copy>
      {notes.length ? (
        notes.map((note) => (
          <View key={note.title}>
            <Copy strong>{note.title}</Copy>
            <Copy>{note.text}</Copy>
          </View>
        ))
      ) : (
        <Copy>
          A photo estimate only includes the food, portion and calories. It cannot check sodium,
          added sugar or saturated fat. Scan the nutrition label for a clearer explanation.
        </Copy>
      )}
      <Copy size={12} muted>
        General guidance: World Health Organization and American Heart Association.
      </Copy>
    </Card>
  );
}
export function Comparison({
  first,
  second,
}: {
  first: SavedScan;
  second: { name: string; nutrition: Nutrition[] };
}) {
  const [basis, setBasis] = useState(
    first.analysis.nutrition.some((i) => i.basis === '100g') &&
      second.nutrition.some((i) => i.basis === '100g')
      ? '100g'
      : 'serving',
  );
  const facts = (a: Nutrition[], key: string) => a.find((n) => n.key === key && n.basis === basis);
  return (
    <Card>
      <Title size={19}>Compare products</Title>
      <Row wrap>
        {['100g', 'serving'].map((v) => (
          <Pill key={v} label={'Per ' + v} active={basis === v} onPress={() => setBasis(v)} />
        ))}
      </Row>
      <Row>
        <View style={{ flex: 1 }} />
        <Copy strong size={13} style={{ flex: 1 }}>
          {first.name}
        </Copy>
        <Copy strong size={13} style={{ flex: 1 }}>
          {second.name}
        </Copy>
      </Row>
      {['energy', 'protein', 'sugar', 'addedSugar', 'fat', 'fiber', 'sodium'].map((k) => {
        const a = facts(first.analysis.nutrition, k),
          b = facts(second.nutrition, k);
        return (
          <Row key={k}>
            <Copy muted size={13} style={{ flex: 1 }}>
              {label(k)}
            </Copy>
            <Copy size={13} style={{ flex: 1 }}>
              {value(a?.value, a?.unit)}
            </Copy>
            <View style={{ flex: 1 }}>
              <Copy strong size={13}>
                {value(b?.value, b?.unit)}
              </Copy>
              {a && b && a.unit === b.unit ? (
                <Copy size={12} muted>
                  {b.value > a.value ? '+' : ''}
                  {value(b.value - a.value, a.unit)}
                </Copy>
              ) : null}
            </View>
          </Row>
        );
      })}
      <Copy size={12} muted>
        — means unknown. Serving sizes can differ.
      </Copy>
    </Card>
  );
}
function payload(item: SavedScan) {
  return { label: item.label, barcode: item.barcode, diet: item.diet };
}
export function SmartSwap({
  item,
  alternative,
}: {
  item: SavedScan;
  alternative?: (code: string, camera: boolean) => void;
}) {
  const [goal, setGoal] = useState<Goal>('addedSugar'),
    [requested, setRequested] = useState(true),
    [compare, setCompare] = useState(-1);
  const swaps = useQuery({
    queryKey: ['swaps', item.id || item.createdAt, goal],
    queryFn: () =>
      item.id
        ? api<Swaps>('/recommendations/smart-swap', { scanId: item.id, goal })
        : api<Swaps>('/swaps', { ...payload(item), goal }),
    enabled: requested,
    retry: false,
  });
  return (
    <Animated.View entering={FadeInDown.duration(420)}>
      <Card style={{ backgroundColor: lavender }}>
        <Row>
          <Sparkles color={forest} />
          <Title color={forest} size={22} style={{ flex: 1 }}>
            Similar options
          </Title>
          <Image
            source={require('../../assets/swap.jpg')}
            style={{ width: 65, height: 65, borderRadius: 23 }}
          />
        </Row>
        <Copy style={{ color: forest }}>
          Suggestions to help you choose an option with {goals[goal].toLowerCase()}. Product
          comparisons use matching label data when available.
        </Copy>
        <Row wrap>
          {Object.entries(goals).map(([key, v]) => (
            <Pill
              key={key}
              label={v}
              active={key === goal}
              onPress={() => {
                setGoal(key as Goal);
                setRequested(false);
                setCompare(-1);
              }}
            />
          ))}
        </Row>
        <Action
          label={requested ? 'Refresh options' : 'Find alternatives'}
          kind="green"
          loading={swaps.isFetching}
          onPress={() => {
            if (requested) void swaps.refetch();
            else setRequested(true);
          }}
        />
        {requested ? (
          <>
            {swaps.isFetching && !swaps.data ? (
              <Copy style={{ color: forest }}>Finding options…</Copy>
            ) : null}
            <Notice text={swaps.error?.message} />
            {swaps.data && !swaps.data.swaps.length && !swaps.data.ideas.length ? (
              <Copy style={{ color: forest }}>No verified similar option found for this goal.</Copy>
            ) : null}
            {swaps.data?.ideas.map((v) => (
              <Copy key={v} style={{ color: forest }}>
                {item.source === 'photo' && /\b(?:chips?|crisps?|namkeen)\b/i.test(item.name)
                  ? `For a similar snack, try ${v}. Check the package and portion: calories, added sugar, oil and salt vary. This is an idea, not a verified nutrition comparison.`
                  : `Try ${v}. This is a general food idea, not a verified product comparison.`}
              </Copy>
            ))}
            {swaps.data?.swaps.map((s, i) => (
              <View key={s.name + i} style={{ gap: 9 }}>
                {s.imageUrl ? (
                  <Image
                    source={{ uri: s.imageUrl }}
                    style={{ height: 104, borderRadius: 12 }}
                    resizeMode="contain"
                  />
                ) : null}
                <Title color={forest} size={20}>
                  {s.name}
                </Title>
                <Copy strong style={{ color: forest }}>
                  {label(s.to.key)} · {s.from.value} → {s.to.value} {s.to.unit} per {s.to.basis}
                </Copy>
                <Copy style={{ color: forest }}>{s.explanation}</Copy>
                <Copy size={13} style={{ color: forest }}>
                  {s.source} · {String(s.retrievedAt).slice(0, 10)}
                </Copy>
                <Action
                  label={compare === i ? 'Hide comparison' : 'Compare'}
                  onPress={() => setCompare(compare === i ? -1 : i)}
                />
                {compare === i ? (
                  <Comparison
                    first={item}
                    second={{ name: s.name, nutrition: s.nutrition ?? [s.to] }}
                  />
                ) : null}
                {alternative ? (
                  <>
                    <Action
                      kind="ghost"
                      label="Scan this alternative"
                      onPress={() => alternative(s.barcode ?? '', true)}
                    />
                    <Action
                      kind="ghost"
                      label="Enter alternative barcode"
                      onPress={() => alternative(s.barcode ?? '', false)}
                    />
                  </>
                ) : null}
              </View>
            ))}
          </>
        ) : null}
        <Copy size={12} style={{ color: forest }}>
          Check the label for allergens before choosing a swap.
        </Copy>
      </Card>
    </Animated.View>
  );
}
type Props = {
  item: SavedScan;
  image?: string;
  back: () => void;
  edit: () => void;
  another: (code: string, camera: boolean) => void;
  diary: () => void;
  compare: () => void;
  deleted: () => void;
};
export function ScanResults({ item, image, back, edit, another, diary, compare, deleted }: Props) {
  const [fav, setFav] = useState(item.favourite),
    [added, setAdded] = useState(false),
    [amount, setAmount] = useState('1'),
    [unit, setUnit] = useState<'servings' | 'grams' | 'millilitres'>('servings'),
    [requestId] = useState(randomUUID);
  const p = usePalette(),
    task = useAction(),
    { nutrition, assessment, healthScore, ingredients, diet, findings } = item.analysis;
  const liquid = nutrition.some(
    (n) => n.basis === '100ml' || n.key === 'servingVolume' || n.key === 'packageVolume',
  );
  const pack = nutrition.find((n) => n.key === (liquid ? 'packageVolume' : 'packageWeight'))?.value;
  const options = [
    ['Serving', 1, 'servings'],
    liquid ? (['100 ml', 100, 'millilitres'] as const) : (['100 g', 100, 'grams'] as const),
    ...(pack ? [['Package', pack, liquid ? 'millilitres' : 'grams'] as const] : []),
  ] as const;
  const portion = { amount: Number(amount), unit };
  const valid = portion.amount >= 0.001 && portion.amount <= 100000;
  const preview = useQuery({
    queryKey: ['portion', item.id || item.createdAt, unit, amount],
    queryFn: async () => {
      if (item.id)
        return (
          await api<{ totals: Record<string, number | null> }>(
            '/scans/history/' + item.id + '/portion',
            portion,
          )
        ).totals;
      return {
        energy: (await api<{ kcal: number | null }>('/calories', { ...payload(item), ...portion }))
          .kcal,
      };
    },
    enabled: false,
    retry: false,
  });
  const pic = image || item.imageUrl;
  const [basis, setBasis] = useState(
    nutrition.some((n) => n.basis === 'serving' && !/(Weight|Volume)$/.test(n.key))
      ? 'serving'
      : liquid
        ? '100ml'
        : '100g',
  );
  const estimated = item.source === 'photo';
  return (
    <Screen
      title="Food analysis"
      back={back}
      extra={
        item.id ? (
          <CircleButton
            icon={Heart}
            selected={fav}
            label={fav ? 'Remove from favourites' : 'Save to favourites'}
            color={fav ? '#DE3849' : p.text}
            onPress={() =>
              task.run(async () => {
                const updated = fav
                  ? await api<SavedScan>('/favourites/' + item.id, undefined, 'DELETE')
                  : await api<SavedScan>('/favourites', { scanId: item.id });
                setFav(updated.favourite);
                invalidate();
              })
            }
          />
        ) : null
      }
    >
      {pic ? (
        <Image
          source={{ uri: pic }}
          accessibilityLabel={item.name}
          resizeMode="contain"
          style={{ width: '100%', height: 200, borderRadius: 24, backgroundColor: p.paper }}
        />
      ) : null}
      <Row>
        <View style={{ flex: 1 }}>
          <Title size={30}>{item.name}</Title>
          <Copy muted>{[item.brand, item.category, item.source].filter(Boolean).join(' · ')}</Copy>
        </View>
        {healthScore != null ? <Score score={healthScore} /> : null}
      </Row>
      {estimated ? (
        <Notice text="Photo estimate. Check calories and portion size before logging." />
      ) : null}
      <Animated.View entering={FadeInDown.duration(420)}>
        <Card style={{ backgroundColor: forest }}>
          <Copy style={{ color: lime }} strong>
            {serving(item)}
          </Copy>
          <Row wrap>
            {options.map(([text, n, u]) => (
              <Pill
                key={text}
                label={text}
                active={unit === u && Number(amount) === n}
                onPress={() => {
                  setAmount(String(n));
                  setUnit(u);
                }}
              />
            ))}
          </Row>
          <Row>
            <View style={{ flex: 1 }}>
              <Field
                label="Quantity"
                lightLabel
                style={{ fontSize: 19 }}
                keyboardType="decimal-pad"
                value={amount}
                onChangeText={setAmount}
              />
            </View>
            <Pill
              label={unit === 'grams' ? 'Grams' : unit === 'millilitres' ? 'ml' : 'Servings'}
              active
              onPress={() =>
                setUnit(unit === 'servings' ? (liquid ? 'millilitres' : 'grams') : 'servings')
              }
            />
          </Row>
          <Action
            label="Calculate calories"
            disabled={!valid}
            loading={preview.isFetching}
            onPress={() => void preview.refetch()}
          />
          <Notice text={preview.error?.message} />
          {preview.data ? (
            <>
              <Title color="white" size={27}>
                {preview.data.energy == null
                  ? 'Calories unknown'
                  : value(preview.data.energy, 'kcal')}
              </Title>
              {Object.entries(preview.data)
                .filter(([k, v]) => k !== 'energy' && v != null)
                .map(([k, v]) => (
                  <Copy key={k} style={{ color: 'white' }}>
                    {label(k)} · {value(v, nutrition.find((n) => n.key === k)?.unit)}
                  </Copy>
                ))}
            </>
          ) : null}
        </Card>
      </Animated.View>
      {item.id ? (
        <Action
          label={added ? 'View food diary' : 'Add to food diary'}
          icon={Plus}
          loading={task.busy}
          disabled={!valid && !added}
          onPress={() =>
            added
              ? diary()
              : Alert.alert(
                  'Confirm consumption',
                  amount + ' ' + unit + ' of ' + item.name + ' today?',
                  [
                    { text: 'Cancel' },
                    {
                      text: 'Add to diary',
                      onPress: () =>
                        task.run(async () => {
                          await api('/diary', {
                            scanId: item.id,
                            ...portion,
                            date: localDay(),
                            requestId,
                          });
                          setAdded(true);
                          invalidate();
                        }),
                    },
                  ],
                )
          }
        />
      ) : (
        <Copy muted>Guest scans are not saved. Log in to keep history and track meals.</Copy>
      )}
      {task.feedback}
      {assessment ? (
        <Card>
          <Title size={19}>What stands out</Title>
          {assessment.positives.map((v) => (
            <Copy key={v}>+ {v}</Copy>
          ))}
          {assessment.concerns.map((v) => (
            <Copy key={v}>• {v}</Copy>
          ))}
          {assessment.limitations.map((v) => (
            <Copy key={v} muted size={13}>
              {v}
            </Copy>
          ))}
          <Copy size={12} muted>
            {assessment.method}
          </Copy>
        </Card>
      ) : null}
      <BodyEffects item={item} />
      <Card>
        <Title size={20}>Nutrition facts</Title>
        <Row wrap>
          {['serving', liquid ? '100ml' : '100g'].map((b) => (
            <Pill key={b} label={'Per ' + b} active={basis === b} onPress={() => setBasis(b)} />
          ))}
        </Row>
        {findings
          .filter((f) => f.basis === basis || /(Weight|Volume)$/.test(f.key))
          .map((f) => (
            <View key={f.key + f.basis}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Copy>{label(f.key)}</Copy>
                <Copy strong>{value(f.value, f.unit)}</Copy>
              </Row>
              {f.evidence.map((e, i) => (
                <Copy key={i} muted size={12}>
                  {e.source} · {value(e.value, e.unit)} per {e.basis}
                </Copy>
              ))}
            </View>
          ))}
        <Copy muted size={13}>
          — means missing or conflicting data. Rules {item.analysis.rulesVersion} ·{' '}
          {item.analysis.market}
        </Copy>
      </Card>
      <Card>
        <Title size={20}>Ingredients</Title>
        <Copy strong>Diet fit · {diet.fit}</Copy>
        {Object.entries(diet.evidence).map(([k, v]) =>
          v ? (
            <Copy key={k}>
              {k === 'packageIngredients' ? 'Package' : 'Catalog'} · {v}
            </Copy>
          ) : null,
        )}
        {Object.entries(ingredients ?? {}).map(([key, v]) => (
          <Copy key={key}>
            {label(key)} · {Array.isArray(v) ? v.join(', ') || 'Unknown' : v}
          </Copy>
        ))}
        <Notice text="Ingredient lists may be incomplete. Check the original packaging for allergens and cross-contact." />
      </Card>
      <SmartSwap item={item} alternative={another} />
      {item.id ? <Action label="Compare with another scan" kind="ghost" onPress={compare} /> : null}
      <Action label="Edit extracted information" kind="ghost" onPress={edit} />
      <Action icon={ScanLine} label="Scan another product" onPress={() => another('', true)} />
      {item.id ? (
        <Action
          kind="danger"
          label="Delete scan"
          icon={Trash2}
          onPress={() =>
            Alert.alert('Delete this scan?', 'Confirmed diary entries will remain.', [
              { text: 'Cancel' },
              {
                text: 'Delete',
                style: 'destructive',
                onPress: () =>
                  task.run(async () => {
                    await api('/scans/history/' + item.id, undefined, 'DELETE');
                    invalidate();
                    deleted();
                  }),
              },
            ])
          }
        />
      ) : null}
    </Screen>
  );
}
