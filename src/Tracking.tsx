import { useEffect, useState } from 'react';
import { Alert, Image, Pressable, View } from 'react-native';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import {
  Bell,
  ChevronRight,
  Droplet,
  Heart,
  ScanLine,
  Trash2,
  Utensils,
} from 'lucide-react-native';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';
import type { BodyPreview } from '@scanbite/contracts';
import {
  api,
  invalidate,
  localDay,
  type User,
  type SavedScan,
  type Summary,
  type DiaryEntry,
  type HistoryPage,
} from './api';
import {
  Action,
  Avatar,
  Card,
  CircleButton,
  Copy,
  Field,
  Notice,
  Pill,
  Progress,
  Row,
  Screen,
  Skeleton,
  Title,
  forest,
  lime,
  useAction,
  usePalette,
} from './ui';
import { macros } from './Profile';
import { DailyIntake, HabitProgress, Inbox } from './Progress';
import { BodyGraph, Comparison, serving, SmartSwap } from './scan/ScanResults';
import { replacementPreviewReady } from './scan/bodyGraph';
import { bodyGraphCopy as bodyCopy } from './locales/en';

export type Page =
  | 'scan'
  | 'dashboard'
  | 'manual'
  | 'profile'
  | 'history'
  | 'favourites'
  | 'diary'
  | 'detail'
  | 'compare';
function Entry({ item, open }: { item: SavedScan; open: (item: SavedScan) => void }) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => open(item)}
      className="active:opacity-60"
      style={{ paddingVertical: 7 }}
    >
      <Row>
        {item.imageUrl ? (
          <Image
            source={{ uri: item.imageUrl }}
            style={{ width: 54, height: 62, borderRadius: 13 }}
            resizeMode="contain"
          />
        ) : (
          <View
            style={{
              width: 54,
              height: 60,
              borderRadius: 16,
              justifyContent: 'center',
              alignItems: 'center',
              backgroundColor: p.tint,
            }}
          >
            <ScanLine color={p.accent} />
          </View>
        )}
        <View style={{ flex: 1, gap: 2 }}>
          <Copy strong lines={1}>
            {item.name}
          </Copy>
          <Copy muted size={12} lines={1}>
            {[item.brand, item.source, new Date(item.createdAt).toLocaleString()]
              .filter(Boolean)
              .join(' · ')}
          </Copy>
          <Copy size={13}>{serving(item)}</Copy>
        </View>
        {item.favourite ? <Heart color="#E94C56" size={15} fill="#E94C56" /> : null}
        {item.analysis.healthScore != null ? <Copy strong>{item.analysis.healthScore}</Copy> : null}
        <ChevronRight color={p.sub} size={17} />
      </Row>
    </Pressable>
  );
}
function Counter({ number }: { number: number }) {
  const [count, set] = useState(0),
    reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) {
      set(Math.round(number));
      return;
    }
    const start = Date.now(),
      timer = setInterval(() => {
        const progress = Math.min((Date.now() - start) / 550, 1);
        set(Math.round(progress * number));
        if (progress === 1) clearInterval(timer);
      }, 25);
    return () => clearInterval(timer);
  }, [number, reduce]);
  return (
    <Title size={41} color="white">
      {count}
    </Title>
  );
}
export function Dashboard({
  user,
  go,
  open,
}: {
  user: User;
  go: (p: Page) => void;
  open: (item: SavedScan) => void;
}) {
  const date = localDay(),
    hour = new Date().getHours(),
    p = usePalette(),
    task = useAction(),
    [weight, setWeight] = useState(''),
    [inbox, setInbox] = useState(false),
    [track, setTrack] = useState(false);
  const summary = useQuery({
    queryKey: ['summary', date],
    queryFn: () => api<Summary & { missing: string[] }>('/dashboard/summary?date=' + date),
    refetchInterval: 60000,
  });
  const recent = useQuery({
    queryKey: ['recent'],
    queryFn: () => api<HistoryPage>('/scans/history?limit=5'),
    refetchInterval: 60000,
  });
  const data = summary.data,
    items = recent.data?.items;
  const visible = Object.entries(macros).filter(
    ([k]) => !data?.intake?.some((row) => row.key === k),
  );
  const goal = user.preferences.calorieTarget,
    kcal = data?.totals.energy,
    percentage = goal && kcal != null ? Math.round((kcal * 100) / goal) : 0;
  const imperial = user.preferences.units?.toLowerCase() === 'imperial';
  return (
    <>
      <Row>
        <View style={{ flex: 1 }}>
          <Copy muted>Good {hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'}</Copy>
          <Title size={30}>Hi, {user.fullName.split(' ')[0]}</Title>
        </View>
        <CircleButton icon={Bell} label="Notifications" onPress={() => setInbox(!inbox)} />
        <Avatar onPress={() => go('profile')} />
      </Row>
      <Copy muted size={14}>
        {new Date().toLocaleDateString(undefined, {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
        })}
      </Copy>
      {inbox ? <Inbox settings={() => go('profile')} /> : null}
      <Notice text={summary.error?.message ?? recent.error?.message} />
      {summary.isError || recent.isError ? (
        <Action label="Retry" kind="ghost" onPress={invalidate} />
      ) : null}
      {data && kcal != null ? (
        <Animated.View entering={FadeInDown.duration(280)}>
          <Card style={{ backgroundColor: forest, gap: 12, paddingVertical: 22 }}>
            <Image
              source={require('../assets/food.jpg')}
              style={{
                position: 'absolute',
                right: -3,
                top: -14,
                width: 116,
                height: 116,
                borderRadius: 150,
                borderWidth: 4,
                borderColor: forest,
              }}
            />
            <View style={{ width: '63%' }}>
              <Copy strong style={{ color: lime }}>
                Daily calories
              </Copy>
              <Counter number={kcal} />
              <Copy style={{ color: 'white' }}>
                {goal ? 'of ' + goal + ' kcal' : 'kcal consumed'}
              </Copy>
            </View>
            {goal ? (
              <>
                <Progress percent={percentage} track="#396346" />
                <Row style={{ justifyContent: 'space-between' }}>
                  <Copy style={{ color: 'white' }}>
                    {Math.abs(Math.round(goal - kcal))} kcal{' '}
                    {goal >= kcal ? 'remaining' : 'over target'}
                  </Copy>
                  <Copy strong style={{ color: lime }}>
                    {percentage}%
                  </Copy>
                </Row>
              </>
            ) : (
              <Action label="Set a daily target" onPress={() => go('profile')} />
            )}
          </Card>
        </Animated.View>
      ) : summary.isLoading ? (
        <Skeleton />
      ) : null}
      <Row>
        <Action
          label="Food diary"
          icon={Utensils}
          style={{ flex: 1 }}
          onPress={() => go('diary')}
        />
        <Action
          label="Favourites"
          icon={Heart}
          kind="ghost"
          style={{ flex: 1 }}
          onPress={() => go('favourites')}
        />
      </Row>
      {data ? <DailyIntake data={data} /> : null}
      <HabitProgress />
      {data ? (
        <Card>
          <Title size={20}>Today’s nutrition</Title>
          <Row wrap style={{ justifyContent: 'space-between', rowGap: 16 }}>
            {visible.map(([key, name], i) => {
              const actual = data.totals[key],
                target = user.preferences.nutritionTargets?.[key];
              return (
                <View key={key} style={{ width: '46%', gap: 5 }}>
                  <Copy muted size={13}>
                    {name}
                  </Copy>
                  <Copy strong>
                    {actual == null ? '—' : Number(actual.toFixed(1))}
                    {data.missing?.includes(key) ? '*' : ''}
                    {target != null ? ' / ' + target : ''} {key === 'sodium' ? 'mg' : 'g'}
                  </Copy>
                  {target && actual != null && !data.missing?.includes(key) ? (
                    <Progress
                      percent={(100 * actual) / target}
                      fill={['#77B65E', '#DB974D', '#9180DC', '#4BA89B', '#DD799C', '#B2995D'][i]}
                    />
                  ) : null}
                </View>
              );
            })}
          </Row>
          {visible.some(([key]) => data.missing?.includes(key)) ? (
            <Copy muted size={12}>
              * Some logged foods lack this value. — means unknown.
            </Copy>
          ) : null}
        </Card>
      ) : null}
      <Row style={{ justifyContent: 'space-between' }}>
        <Title size={22}>Recent scans</Title>
        <Action label="See all" kind="link" onPress={() => go('history')} />
      </Row>
      {items ? (
        <Card>
          {items.length ? (
            items.map((item) => <Entry key={item.id} item={item} open={open} />)
          ) : (
            <>
              <Copy muted>Review your first label to start your history.</Copy>
              <Action label="Scan food" onPress={() => go('scan')} />
            </>
          )}
        </Card>
      ) : recent.isLoading ? (
        <Skeleton />
      ) : null}
      {items?.[0] ? <SmartSwap key={items[0].id} item={items[0]} /> : null}
      {data ? (
        <>
          <Card>
            <Row>
              <Droplet color={p.accent} />
              <View style={{ flex: 1 }}>
                <Copy muted>Water today</Copy>
                <Title size={23}>{data.waterMl} ml</Title>
              </View>
              <Action
                label="+ 250 ml"
                loading={task.busy}
                onPress={() =>
                  task.run(async () => {
                    await api('/water', { date, ml: 250 });
                    invalidate();
                  })
                }
              />
            </Row>
          </Card>
          <Action
            kind="ghost"
            label={track ? 'Hide weekly progress' : 'Weekly progress & weight'}
            onPress={() => setTrack(!track)}
          />
          {track ? (
            <Card>
              <Title size={20}>Calories this week</Title>
              {data.weekly.map((d) => (
                <Row key={d.date}>
                  <Copy size={13}>{d.date.slice(5)}</Copy>
                  <View style={{ flex: 1 }}>
                    <Progress
                      fill="#83AE46"
                      percent={(d.kcal * 100) / Math.max(1, ...data.weekly.map((day) => day.kcal))}
                    />
                  </View>
                  <Copy strong>{Math.round(d.kcal)} kcal</Copy>
                </Row>
              ))}
              <Title size={19}>Weight</Title>
              {data.weights.slice(0, 7).map((w) => (
                <Copy key={w.date}>
                  {w.date} ·{' '}
                  {imperial ? (w.weight * 2.20462262).toFixed(1) + ' lb' : w.weight + ' kg'}
                </Copy>
              ))}
              <Field
                label={imperial ? 'Weight (lb)' : 'Weight (kg)'}
                value={weight}
                keyboardType="decimal-pad"
                onChangeText={setWeight}
              />
              <Action
                label="Save today’s weight"
                disabled={!Number(weight)}
                onPress={() =>
                  task.run(async () => {
                    await api('/weight', {
                      date,
                      weight: Number(weight) / (imperial ? 2.20462262 : 1),
                    });
                    setWeight('');
                    invalidate();
                  })
                }
              />
            </Card>
          ) : null}
        </>
      ) : null}
      {task.feedback}
    </>
  );
}
function DiaryRow({ item }: { item: DiaryEntry & { estimated?: boolean } }) {
  const [edit, setEdit] = useState(false),
    [amount, setAmount] = useState(String(item.amount)),
    [unit, setUnit] = useState(item.unit),
    task = useAction();
  const previewAmount = Number(amount);
  const preview = useQuery({
    queryKey: ['diary-body-preview', item.id, amount, unit],
    queryFn: () =>
      api<BodyPreview>('/scans/history/' + item.scanId + '/body-preview', {
        date: item.date,
        amount: previewAmount,
        unit,
        replaceDiaryId: item.id,
      }),
    enabled: edit && Number.isFinite(previewAmount) && previewAmount > 0 && previewAmount <= 100000,
  });
  async function change(remove: boolean) {
    await api(
      '/diary/' + item.id,
      remove ? undefined : { amount: Number(amount), unit },
      remove ? 'DELETE' : 'PATCH',
    );
    setEdit(false);
    invalidate();
  }
  return (
    <Card>
      <Row>
        <View style={{ flex: 1 }}>
          <Title size={19}>{item.name}</Title>
          <Copy muted>
            {item.amount} {item.unit} · {item.estimated ? '≈ ' : ''}
            {item.kcal == null ? 'Unknown' : Math.round(item.kcal) + ' kcal'}
          </Copy>
        </View>
        <Action label={edit ? 'Cancel' : 'Edit'} kind="link" onPress={() => setEdit(!edit)} />
      </Row>
      {edit ? (
        <>
          <Field
            label="Amount"
            keyboardType="decimal-pad"
            value={amount}
            onChangeText={setAmount}
          />
          <Row wrap>
            {(['servings', 'grams', 'millilitres'] as const).map((u) => (
              <Pill key={u} active={unit === u} label={u} onPress={() => setUnit(u)} />
            ))}
          </Row>
          <Notice text={preview.error?.message} />
          {preview.data && replacementPreviewReady(preview.data, item.id) ? (
            <BodyGraph data={preview.data} replacingExisting />
          ) : preview.data ? (
            <Notice text={bodyCopy.editPreviewNeedsApi} />
          ) : null}
          <Action
            label="Save portion"
            loading={task.busy}
            onPress={() => task.run(() => change(false))}
          />
          <Action
            label="Remove entry"
            kind="danger"
            onPress={() =>
              Alert.alert('Remove this meal?', 'Your intake will update.', [
                { text: 'Cancel' },
                { text: 'Remove', onPress: () => task.run(() => change(true)) },
              ])
            }
          />
        </>
      ) : null}
      {task.feedback}
    </Card>
  );
}
export function Diary({ back, scan }: { back: () => void; scan: () => void }) {
  const [offset, setOffset] = useState(0),
    date = localDay(offset);
  const summary = useQuery({
    queryKey: ['summary', date],
    queryFn: () => api<Summary>('/dashboard/summary?date=' + date),
  });
  const diary = useQuery({
    queryKey: ['diary', date],
    queryFn: () => api<DiaryEntry[]>('/diary?date=' + date),
  });
  return (
    <Screen title="Food diary" back={back}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Action label="Previous" kind="link" onPress={() => setOffset(offset - 1)} />
        <Copy strong>{offset ? date : 'Today'}</Copy>
        <Action label="Next" kind="link" disabled={!offset} onPress={() => setOffset(offset + 1)} />
      </Row>
      <Notice text={diary.error?.message} />
      {diary.isLoading ? <Skeleton /> : null}
      {diary.data?.map((item) => (
        <DiaryRow key={item.id} item={item} />
      ))}
      {diary.data?.length === 0 ? (
        <Card>
          <Copy muted>No confirmed meals for this day.</Copy>
        </Card>
      ) : null}
      <Action icon={ScanLine} label="Scan food" onPress={scan} />
      <Notice text={summary.error?.message} />
      {summary.data ? <DailyIntake data={summary.data} date={offset ? date : undefined} /> : null}
    </Screen>
  );
}
export function History({
  favourites,
  open,
  back,
  first,
}: {
  favourites: boolean;
  open: (item: SavedScan) => void;
  back: () => void;
  first?: SavedScan;
}) {
  const [filters, setFilters] = useState({
      q: '',
      category: '',
      minScore: '',
      maxScore: '',
      from: '',
      to: '',
    }),
    [applied, setApplied] = useState(''),
    [range, setRange] = useState('All'),
    [expanded, setExpanded] = useState(false),
    [fav, setFav] = useState(favourites);
  const [second, setSecond] = useState<SavedScan>(),
    task = useAction();
  const history = useInfiniteQuery({
    queryKey: ['history', applied, fav],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      api<HistoryPage>(
        '/scans/history?limit=20&page=' +
          pageParam +
          '&offsetMinutes=' +
          -new Date().getTimezoneOffset() +
          (fav ? '&favourite=true' : '') +
          applied,
      ),
    getNextPageParam: (last, pages) =>
      last.total > pages.length * 20 ? pages.length + 1 : undefined,
  });
  const items = history.data?.pages.flatMap((p) => p.items).filter((i) => i.id !== first?.id);
  function apply() {
    const offset =
      range === 'Today'
        ? 0
        : range === 'Yesterday'
          ? -1
          : range === '7 days'
            ? -6
            : range === '30 days'
              ? -29
              : null;
    const days =
      range === 'Custom'
        ? { from: filters.from, to: filters.to }
        : offset == null
          ? { from: '', to: '' }
          : { from: localDay(offset), to: localDay(offset === -1 ? -1 : 0) };
    setApplied(
      Object.entries({ ...filters, ...days })
        .map(([k, v]) => (v.trim() ? '&' + k + '=' + encodeURIComponent(v.trim()) : ''))
        .join(''),
    );
    setExpanded(false);
  }
  const field = (k: keyof typeof filters, label: string) => (
    <Field
      key={k}
      label={label}
      value={filters[k]}
      onChangeText={(v) => setFilters({ ...filters, [k]: v })}
      onSubmitEditing={apply}
    />
  );
  if (first && second)
    return (
      <Screen title="Comparison" back={() => setSecond(undefined)}>
        <Comparison
          first={first}
          second={{ name: second.name, nutrition: second.analysis.nutrition }}
        />
      </Screen>
    );
  return (
    <Screen title={first ? 'Choose another scan' : fav ? 'Favourites' : 'Scan history'} back={back}>
      {field('q', 'Product or brand')}
      <Row>
        <Pill label="Favourites" active={fav} onPress={() => setFav(!fav)} />
        <Action kind="link" label="Filters" onPress={() => setExpanded(!expanded)} />
        <Action label="Search" onPress={apply} style={{ flex: 1 }} />
      </Row>
      {expanded ? (
        <Card>
          <Row wrap>
            {['All', 'Today', 'Yesterday', '7 days', '30 days', 'Custom'].map((d) => (
              <Pill key={d} label={d} active={range === d} onPress={() => setRange(d)} />
            ))}
          </Row>
          {range === 'Custom' ? (
            <>
              {field('from', 'From (YYYY-MM-DD)')}
              {field('to', 'To (YYYY-MM-DD)')}
            </>
          ) : null}
          {field('category', 'Category')}
          {field('minScore', 'Minimum score')}
          {field('maxScore', 'Maximum score')}
          <Action label="Apply filters" onPress={apply} />
        </Card>
      ) : null}
      <Notice text={history.error?.message} />
      {history.isLoading ? <Skeleton /> : null}
      {items?.length === 0 ? <Copy muted>No matching scans.</Copy> : null}
      {items?.map((item, i) => {
        const date = new Date(item.createdAt).toLocaleDateString();
        return (
          <View key={item.id} style={{ gap: 8 }}>
            {!i || date !== new Date(items[i - 1].createdAt).toLocaleDateString() ? (
              <Title size={17}>{date}</Title>
            ) : null}
            <Entry item={item} open={first ? setSecond : open} />
          </View>
        );
      })}
      {history.hasNextPage ? (
        <Action
          label="Load more"
          loading={history.isFetchingNextPage}
          onPress={() => void history.fetchNextPage()}
        />
      ) : null}
      {!first && !fav && !!items?.length ? (
        <Action
          label="Clear all history"
          kind="danger"
          icon={Trash2}
          onPress={() =>
            Alert.alert(
              'Clear all scan history?',
              'This deletes all scans and favourites, including hidden results. Confirmed meals remain.',
              [
                { text: 'Cancel' },
                {
                  text: 'Clear all',
                  style: 'destructive',
                  onPress: () =>
                    task.run(async () => {
                      await api('/scans/history', undefined, 'DELETE');
                      invalidate();
                    }),
                },
              ],
            )
          }
        />
      ) : null}
      {task.feedback}
    </Screen>
  );
}
