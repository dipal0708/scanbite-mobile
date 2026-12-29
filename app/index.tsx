import { useEffect, useRef, useState } from 'react';
import { BackHandler, Image, Pressable, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans/800ExtraBold';
import { LayoutDashboard, LogIn, ScanLine as ScanIcon, UserRound } from 'lucide-react-native';
import { useScan } from '@scanbite/contracts/session';
import { randomUUID } from 'expo-crypto';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { File } from 'expo-file-system';
import TextRecognition from '@react-native-ml-kit/text-recognition';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import {
  api,
  apiUrl,
  bootstrap,
  invalidate,
  message,
  queries,
  useAccount,
  type SavedScan,
  type Source,
} from '../src/api';
import {
  Action,
  Card,
  Copy,
  Logo,
  Row,
  ScanLine,
  Screen,
  Title,
  cream,
  forest,
  haptic,
  lime,
  usePalette,
} from '../src/ui';
import { Auth } from '../src/Auth';
import { Edit, ProfileScreen } from '../src/Profile';
import { CaptureControls, type Photo } from '../src/scan/CaptureControls';
import { LabelReview, Manual, type Details } from '../src/scan/LabelReview';
import { ScanResults } from '../src/scan/ScanResults';
import { Dashboard, Diary, History, type Page } from '../src/Tracking';

function Splash() {
  return (
    <View
      style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: cream }}
    >
      <Animated.View entering={ZoomIn.duration(560)}>
        <Logo size={112} />
        <View style={{ position: 'absolute', left: 10, right: 10, top: 41 }}>
          <ScanLine height={47} />
        </View>
      </Animated.View>
      <Title size={43} color={forest}>
        ScanBite
      </Title>
      <Animated.View entering={FadeIn.delay(180)}>
        <Copy style={{ color: forest }}>Scan Smart. Eat Better.</Copy>
      </Animated.View>
    </View>
  );
}
export default function Home() {
  const [fonts, error] = useFonts({
    Inter_400Regular,
    Inter_600SemiBold,
    PlusJakartaSans_800ExtraBold,
  });
  const { user, guest, ready } = useAccount(),
    [delay, setDelay] = useState(true);
  useEffect(() => {
    void bootstrap();
    const timer = setTimeout(() => setDelay(false), 1050);
    return () => clearTimeout(timer);
  }, []);
  const p = usePalette();
  if ((!fonts && !error) || !ready || delay) return <Splash />;
  return (
    <>
      <StatusBar style={p.dark ? 'light' : 'dark'} />
      {user || guest ? <Workspace key={user?.id ?? 'guest'} /> : <Auth />}
    </>
  );
}
function Nav({ page, go }: { page: Page; go: (p: Page) => void }) {
  const safe = useSafeAreaInsets();
  const user = useAccount((state) => state.user);
  return (
    <Row
      style={{
        position: 'absolute',
        bottom: Math.max(safe.bottom, 12),
        alignSelf: 'center',
        height: 70,
        width: '89%',
        maxWidth: 398,
        borderRadius: 38,
        backgroundColor: forest,
        justifyContent: 'space-around',
        paddingHorizontal: 12,
        boxShadow: '0 5px 18px #061B1429',
      }}
    >
      {(
        [
          ['dashboard', 'Dashboard', LayoutDashboard],
          ['scan', 'Scan', ScanIcon],
          ['profile', user ? 'Profile' : 'Log in', user ? UserRound : LogIn],
        ] as const
      ).map(([target, name, Icon]) => {
        const central = target === 'scan',
          color = central ? forest : page === target ? lime : 'white';
        return (
          <Pressable
            key={target}
            accessibilityRole="button"
            accessibilityLabel={name}
            accessibilityState={{ selected: page === target }}
            style={{ alignItems: 'center', minWidth: 72, gap: 3 }}
            onPress={() => {
              haptic();
              if (target === 'profile' && !user) {
                useAccount.setState({ guest: false });
                return;
              }
              go(target);
            }}
          >
            <Animated.View
              key={String(target === page)}
              entering={ZoomIn.duration(180)}
              style={
                central
                  ? {
                      width: 63,
                      height: 63,
                      borderRadius: 36,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: lime,
                      marginTop: -19,
                      borderWidth: 4,
                      borderColor: forest,
                    }
                  : undefined
              }
            >
              <Icon color={color} size={central ? 32 : 22} />
            </Animated.View>
            {!central ? (
              <Copy strong size={11} style={{ color }}>
                {name}
              </Copy>
            ) : null}
          </Pressable>
        );
      })}
    </Row>
  );
}
const empty = (): Details => ({ source: 'manual', images: [] });
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});
function Workspace() {
  const user = useAccount((s) => s.user),
    scan = useScan(apiUrl),
    [page, go] = useState<Page>('scan'),
    [code, setCode] = useState(''),
    [details, setDetails] = useState<Details>(empty);
  const [saved, setSaved] = useState<SavedScan>(),
    [origin, setOrigin] = useState<Page>('scan'),
    [busy, setBusy] = useState(false),
    [refreshing, setRefreshing] = useState(false);
  const [pendingPhoto, setPhoto] = useState<Photo>(),
    [photoError, setPhotoError] = useState('');
  const request = useRef({ key: '', id: '' }),
    lock = useRef(false);
  const preferred = user?.preferences.dietary.map((v) => v.toLowerCase()) ?? [];
  const diet = preferred.includes('vegan')
    ? 'vegan'
    : preferred.includes('vegetarian')
      ? 'vegetarian'
      : 'none';
  const setDiet = scan.setDiet;
  useEffect(() => {
    if (!user?.id) return;
    function openReport(response: Notifications.NotificationResponse | null) {
      if (response?.notification.request.content.data?.screen !== 'progress') return;
      go('dashboard');
      invalidate();
      Notifications.clearLastNotificationResponse();
    }
    const subscription = Notifications.addNotificationResponseReceivedListener(openReport);
    openReport(Notifications.getLastNotificationResponse());
    return () => subscription.remove();
  }, [user?.id]);
  useEffect(() => setDiet(diet), [diet, setDiet]);
  function start(next: Page = 'scan', initial = '') {
    scan.reset();
    scan.setDiet(diet);
    setDetails(empty());
    setCode(initial);
    setOrigin('scan');
    setSaved(undefined);
    request.current = { key: '', id: '' };
    go(next);
  }
  function lookup(barcode: string) {
    setDetails({ ...empty(), source: 'barcode' });
    void scan.lookup(barcode);
  }
  function attach(photo: Photo, mode: Source) {
    if (mode === 'photo') {
      setPhoto(photo);
      setPhotoError('');
      return;
    }
    setDetails((old) => ({
      ...old,
      source: old.source === 'manual' ? mode : old.source,
      images: [...old.images, photo.uri],
    }));
    void scan.photo(photo.uri, async () => {
      const result = await TextRecognition.recognize(photo.uri);
      return result.text.slice(0, 12000);
    });
  }
  async function estimate() {
    if (!pendingPhoto || lock.current) return;
    setBusy(true);
    lock.current = true;
    setPhotoError('');
    try {
      const { uri, width, height } = pendingPhoto;
      const photo = await manipulateAsync(
        uri,
        Math.max(width, height) > 1280
          ? [{ resize: width > height ? { width: 1280 } : { height: 1280 } }]
          : [],
        { format: SaveFormat.JPEG, compress: 0.8, base64: true },
      );
      new File(photo.uri).delete();
      if (!photo.base64 || photo.base64.length > 4000000)
        throw new Error('Choose a smaller image.');
      const result = await api<{ label: string; name: string }>('/scans/upload', {
        image: photo.base64,
      });
      setPhoto(undefined);
      setDetails({ name: result.name, source: 'photo', images: [uri] });
      scan.setLabel(result.label);
      scan.setStage('review');
    } catch (e) {
      setPhotoError(message(e));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function submit() {
    if (lock.current) return;
    const product = {
      source: details.source,
      name: details.name?.trim() || scan.catalog?.name || 'Food label',
      brand: details.brand ?? scan.catalog?.brand,
      category: details.category ?? scan.catalog?.category,
      label: scan.label,
      barcode: scan.useCatalog && scan.catalog ? scan.barcode : undefined,
      diet: scan.diet,
    };
    lock.current = true;
    setBusy(true);
    scan.setError('');
    try {
      const key = JSON.stringify(product);
      if (key !== request.current.key) request.current = { key, id: randomUUID() };
      const item: SavedScan = user
        ? await api<SavedScan>('/scans/review', { ...product, requestId: request.current.id })
        : {
            ...product,
            createdAt: new Date().toISOString(),
            id: '',
            favourite: false,
            imageUrl: scan.catalog?.imageUrl,
            analysis: await api('/analysis', {
              label: product.label,
              barcode: product.barcode,
              diet: product.diet,
            }),
          };
      setSaved(item);
      scan.setStage('results');
      go('detail');
      invalidate();
    } catch (e) {
      scan.setError(message(e));
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }
  function open(item: SavedScan) {
    setSaved(item);
    setOrigin(page);
    go('detail');
  }
  function edit() {
    if (!saved) return;
    if (origin !== 'scan') {
      scan.reset();
      scan.setLabel(saved.label);
      scan.setDiet(saved.diet);
      setDetails({
        name: saved.name,
        brand: saved.brand,
        category: saved.category,
        source: saved.source,
        images: [],
      });
      if (saved.barcode) void scan.lookup(saved.barcode);
      setOrigin('scan');
    }
    scan.setStage('review');
    go('scan');
  }
  function back() {
    if (lock.current) return;
    if (pendingPhoto) setPhoto(undefined);
    else if (page === 'compare') go('detail');
    else if (page === 'detail' || scan.stage === 'review') start(origin);
    else if (page === 'dashboard' || page === 'manual' || page === 'profile') start();
    else go('dashboard');
  }
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (page === 'scan' && !pendingPhoto && scan.stage === 'home') return false;
      back();
      return true;
    });
    return () => sub.remove();
  });
  if (user && !user.preferences.onboarded)
    return <Edit user={user} onboarding done={() => go('scan')} />;
  if (pendingPhoto)
    return (
      <Screen title="Food photo" back={back}>
        <Image source={{ uri: pendingPhoto.uri }} style={{ height: 260, borderRadius: 24 }} />
        <Copy>
          For an estimate, ScanBite sends a compressed photo to the API and Google Gemini. Avoid
          personal details. Check the portion and calories before saving.
        </Copy>
        {photoError ? <Copy strong>{photoError}</Copy> : null}
        {user ? (
          <Action loading={busy} label="Send for an estimate" onPress={estimate} />
        ) : (
          <Copy strong>Log in to use food photo estimates.</Copy>
        )}
        <Action
          kind="ghost"
          label="Enter known values"
          disabled={busy}
          onPress={() => {
            setPhoto(undefined);
            scan.setStage('review');
          }}
        />
      </Screen>
    );
  if (scan.stage === 'review')
    return (
      <LabelReview
        scan={scan}
        details={details}
        update={setDetails}
        add={attach}
        back={back}
        submit={submit}
        busy={busy}
      />
    );
  if (page === 'manual') return <Manual scan={scan} back={back} initial={code} submit={lookup} />;
  if (page === 'detail' && saved)
    return (
      <ScanResults
        item={saved}
        image={details.images[0]}
        back={back}
        edit={edit}
        another={(v, camera) => start(camera ? 'scan' : 'manual', v)}
        diary={() => start('diary')}
        compare={() => go('compare')}
        deleted={() => start('history')}
      />
    );
  if (page === 'diary') return <Diary back={back} scan={() => start()} />;
  if (page === 'history' || page === 'favourites' || page === 'compare')
    return (
      <History
        favourites={page === 'favourites'}
        open={open}
        back={back}
        first={page === 'compare' ? saved : undefined}
      />
    );
  const guest = (
    <Card>
      <Title>Scanning as a guest</Title>
      <Copy muted>Sign in for your dashboard, recommendations, scan history and diary.</Copy>
      <Action label="Log in" onPress={() => useAccount.setState({ guest: false })} />
    </Card>
  );
  if (page === 'profile')
    return user ? (
      <ProfileScreen user={user} back={back} />
    ) : (
      <Screen title="My Profile" back={back}>
        {guest}
      </Screen>
    );
  const dashboard = page === 'dashboard';
  return (
    <>
      <StatusBar style="light" />
      <CaptureControls
        dashboard={dashboard}
        setDashboard={(open) => go(open ? 'dashboard' : 'scan')}
        read={lookup}
        photo={attach}
        manual={() => go('manual')}
        profile={() => go('profile')}
        refreshing={refreshing}
        refresh={() => {
          setRefreshing(true);
          void queries.refetchQueries({ type: 'active' }).finally(() => setRefreshing(false));
        }}
      >
        {user ? <Dashboard user={user} go={go} open={open} /> : guest}
      </CaptureControls>
      {dashboard ? <Nav page={page} go={go} /> : null}
    </>
  );
}
