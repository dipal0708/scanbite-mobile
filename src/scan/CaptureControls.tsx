import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { CameraView, Camera, type BarcodeType } from 'expo-camera';
import * as Picker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Camera as CameraIcon,
  ChevronUp,
  ImagePlus,
  Keyboard,
  ScanLine as Focus,
  Zap,
  ZapOff,
} from 'lucide-react-native';
import BottomSheet, { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { validBarcode } from '@scanbite/contracts';
import { useBarcodeScanner } from './useBarcodeScanner';
import {
  Action,
  Avatar,
  CircleButton,
  Copy,
  Row,
  ScanLine,
  Title,
  forest,
  lime,
  haptic,
  useAction,
  usePalette,
} from '../ui';
import type { Source } from '../api';

const types: BarcodeType[] = ['ean8', 'ean13', 'upc_a', 'itf14'];
const modes: Record<Exclude<Source, 'manual'>, string> = {
  barcode: 'Barcode',
  photo: 'Food photo',
  label: 'Nutrition label',
  ingredients: 'Ingredients',
};
export type Photo = { uri: string; width: number; height: number };
export async function gallery() {
  const picked = await Picker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.93 });
  if (picked.canceled) return;
  const item = picked.assets[0];
  if (
    (item.mimeType && !/^image\/(jpeg|png|heic|heif)$/i.test(item.mimeType)) ||
    (item.fileSize ?? 0) > 20000000 ||
    item.width * item.height > 50000000
  )
    throw new Error('Choose a JPEG, PNG or HEIC image up to 20 MB and 50 megapixels.');
  return item;
}
type Props = {
  profile: () => void;
  dashboard: boolean;
  setDashboard: (open: boolean) => void;
  manual: () => void;
  read: (code: string) => void;
  photo: (item: Photo, mode: Source) => void;
  children: ReactNode;
  refreshing: boolean;
  refresh: () => void;
};
function Handle({ open, toggle }: { open: boolean; toggle: () => void }) {
  const p = usePalette(),
    up = useSharedValue(0),
    reduce = useReducedMotion();
  useEffect(() => {
    if (!reduce) up.value = withRepeat(withTiming(-4, { duration: 660 }), -1, true);
  }, [reduce, up]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: up.value }] }));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={open ? 'Return to scanner' : 'Open dashboard'}
      onPress={toggle}
      style={{ alignItems: 'center', paddingTop: 10, gap: 9, height: open ? 30 : 68 }}
    >
      <View
        style={{ width: 45, height: 5, borderRadius: 6, backgroundColor: p.sub, opacity: 0.36 }}
      />
      {!open ? (
        <Row>
          <Animated.View style={style}>
            <ChevronUp color={p.text} size={18} />
          </Animated.View>
          <Copy strong size={14}>
            Swipe up for dashboard
          </Copy>
        </Row>
      ) : null}
    </Pressable>
  );
}
export function CaptureControls({
  profile,
  dashboard,
  setDashboard,
  manual,
  read,
  photo,
  children,
  refreshing,
  refresh,
}: Props) {
  const [mode, setMode] = useState<keyof typeof modes>('barcode'),
    [torch, setTorch] = useState(false),
    [ready, setReady] = useState(false),
    [moving, setMoving] = useState(false);
  const camera = useRef<CameraView>(null),
    sheet = useRef<BottomSheet>(null);
  const task = useAction(),
    safe = useSafeAreaInsets(),
    p = usePalette(),
    { height, width } = useWindowDimensions();
  const scanner = useBarcodeScanner(!dashboard && !moving, read);
  const compact = height < 720;
  const box = Math.max(100, Math.min(mode === 'barcode' ? 165 : 268, height * 0.28));
  const peek = 68 + safe.bottom;
  useEffect(() => {
    if (!scanner.cameraOpen) {
      setReady(false);
      setTorch(false);
    }
  }, [scanner.cameraOpen]);
  useEffect(() => {
    if (dashboard) sheet.current?.expand();
    else sheet.current?.collapse();
  }, [dashboard]);
  function choose(fromLibrary: boolean) {
    if (!fromLibrary && !scanner.cameraOpen) {
      void scanner.request();
      return;
    }
    void task.run(async () => {
      const item = fromLibrary
        ? await gallery()
        : await camera.current?.takePictureAsync({ quality: 0.9 });
      if (!item) return;
      haptic();
      if (mode === 'barcode' && Platform.OS === 'android') {
        const code = await Camera.scanFromURLAsync(item.uri, types)
          .then((results) => results.find((r) => validBarcode(r.data))?.data)
          .catch(() => undefined);
        if (code) {
          read(code);
          return;
        }
      }
      photo(item, mode === 'barcode' ? 'label' : mode);
    });
  }
  return (
    <View style={{ flex: 1, backgroundColor: forest }}>
      {!dashboard ? (
        <View
          style={{ ...StyleSheet.absoluteFillObject, overflow: 'hidden' }}
          accessibilityElementsHidden={dashboard}
        >
          {scanner.cameraOpen ? (
            <CameraView
              ref={camera}
              style={StyleSheet.absoluteFill}
              facing="back"
              enableTorch={torch}
              barcodeScannerSettings={{ barcodeTypes: types }}
              onCameraReady={() => setReady(true)}
              onMountError={() => scanner.setError('Camera unavailable. Try another method.')}
              onBarcodeScanned={
                mode === 'barcode' && !task.busy
                  ? ({ data }) => scanner.readBarcode(data)
                  : undefined
              }
            />
          ) : (
            <Image
              source={require('../../assets/food.jpg')}
              style={[StyleSheet.absoluteFill, { width: '100%', height: '100%', opacity: 0.28 }]}
              blurRadius={6}
            />
          )}
          <LinearGradient
            colors={['#03160DBF', '#00160D1A', '#03160DF0']}
            style={{
              flex: 1,
              paddingTop: safe.top + (compact ? 8 : 20),
              paddingBottom: peek + (compact ? 8 : 20),
              gap: compact ? 6 : 14,
            }}
          >
            <Row style={{ paddingHorizontal: 22, justifyContent: 'space-between' }}>
              <Title color="white" size={compact ? 29 : 35}>
                Scan a label
              </Title>
              <Avatar onPress={profile} />
            </Row>
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 }}>
              {scanner.cameraOpen ? (
                <>
                  <View
                    style={{
                      width: Math.min(width * 0.8, 406),
                      height: box,
                      paddingHorizontal: 7,
                      paddingTop: 7,
                    }}
                  >
                    {[0, 1, 2, 3].map((i) => (
                      <View
                        key={i}
                        style={{
                          position: 'absolute',
                          width: 44,
                          height: 44,
                          left: i % 2 === 0 ? 0 : undefined,
                          right: i % 2 === 1 ? 0 : undefined,
                          top: i < 2 ? 0 : undefined,
                          bottom: i >= 2 ? 0 : undefined,
                          borderColor: 'white',
                          borderLeftWidth: 5,
                          borderTopWidth: 5,
                          borderTopLeftRadius: 24,
                          transform: [{ rotate: [0, 90, 270, 180][i] + 'deg' }],
                        }}
                      />
                    ))}
                    <ScanLine height={box - 16} />
                    <Focus
                      color="#FFFFFFBB"
                      size={26}
                      style={{ position: 'absolute', alignSelf: 'center', top: box / 2 - 13 }}
                    />
                  </View>
                  <Copy
                    style={{ color: 'white', textAlign: 'center', paddingHorizontal: 20 }}
                    size={14}
                  >
                    {mode === 'barcode'
                      ? 'Hold the barcode inside the frame'
                      : mode === 'photo'
                        ? 'Capture one serving for a photo estimate'
                        : mode === 'ingredients'
                          ? 'Fill the frame with the ingredient list. Keep the text sharp and glare-free.'
                          : 'Fill the frame with the nutrition table. Keep the phone parallel and avoid glare.'}
                  </Copy>
                </>
              ) : (
                <>
                  <CameraIcon color="white" size={34} />
                  <Copy strong style={{ color: 'white', textAlign: 'center', maxWidth: 290 }}>
                    {scanner.error ||
                      'Enable the camera to scan, or use a photo from your gallery.'}
                  </Copy>
                  <Action
                    label={
                      scanner.permission?.granted
                        ? 'Retry camera'
                        : scanner.permission?.canAskAgain === false
                          ? 'Open settings'
                          : 'Allow camera'
                    }
                    onPress={scanner.request}
                  />
                </>
              )}
            </View>
            {task.error ? (
              <Copy style={{ color: 'white', textAlign: 'center' }}>{task.error}</Copy>
            ) : null}
            <View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: 18, gap: 5, alignItems: 'center' }}
              >
                {(Object.keys(modes) as (keyof typeof modes)[]).map((key) => (
                  <Pressable
                    key={key}
                    accessibilityRole="button"
                    accessibilityState={{ selected: key === mode }}
                    onPress={() => {
                      haptic();
                      setMode(key);
                    }}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 12,
                      borderRadius: 22,
                      backgroundColor: key === mode ? lime : '#0B201A90',
                    }}
                  >
                    <Copy size={13} strong style={{ color: key === mode ? forest : 'white' }}>
                      {modes[key]}
                    </Copy>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
            <Row style={{ justifyContent: 'space-evenly' }}>
              <CircleButton
                icon={ImagePlus}
                label="Upload from gallery"
                bg="#FFFFFF25"
                color="white"
                onPress={() => choose(true)}
              />
              <Pressable
                accessibilityLabel="Capture image"
                accessibilityRole="button"
                disabled={task.busy || (!ready && scanner.cameraOpen)}
                onPress={() => choose(false)}
                className="active:opacity-70"
                style={{
                  height: compact ? 70 : 84,
                  aspectRatio: 1,
                  borderWidth: 3,
                  borderRadius: 50,
                  borderColor: lime,
                  padding: 5,
                }}
              >
                <View
                  style={{
                    flex: 1,
                    backgroundColor: lime,
                    borderRadius: 42,
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  {task.busy ? (
                    <ActivityIndicator color={forest} />
                  ) : (
                    <Focus color={forest} size={32} />
                  )}
                </View>
              </Pressable>
              <CircleButton
                icon={torch ? ZapOff : Zap}
                label="Toggle flashlight"
                bg={torch ? lime : '#FFFFFF25'}
                color={torch ? forest : 'white'}
                onPress={() => (scanner.cameraOpen ? setTorch((v) => !v) : void scanner.request())}
              />
            </Row>
            <Pressable accessibilityRole="button" onPress={manual}>
              <Row style={{ justifyContent: 'center', minHeight: 40 }}>
                <Keyboard color="white" size={20} />
                <Copy style={{ color: 'white' }} strong size={14}>
                  Enter barcode or label
                </Copy>
              </Row>
            </Pressable>
          </LinearGradient>
        </View>
      ) : null}
      <BottomSheet
        ref={sheet}
        snapPoints={[peek, '100%']}
        topInset={safe.top}
        index={dashboard ? 1 : 0}
        animateOnMount={false}
        enableDynamicSizing={false}
        backgroundStyle={{ backgroundColor: p.bg, borderRadius: 28 }}
        handleComponent={() => (
          <Handle
            open={dashboard}
            toggle={() => (dashboard ? sheet.current?.collapse() : sheet.current?.expand())}
          />
        )}
        onAnimate={(_, to) => setMoving(to === 1)}
        onChange={(i) => {
          setMoving(false);
          if (dashboard !== (i === 1)) haptic();
          setDashboard(i === 1);
        }}
      >
        <BottomSheetScrollView
          keyboardShouldPersistTaps="handled"
          refreshControl={
            dashboard ? <RefreshControl onRefresh={refresh} refreshing={refreshing} /> : undefined
          }
          contentContainerStyle={{
            padding: 20,
            gap: 18,
            paddingBottom: safe.bottom + 128,
            maxWidth: 660,
            width: '100%',
            alignSelf: 'center',
          }}
        >
          {dashboard ? children : null}
        </BottomSheetScrollView>
      </BottomSheet>
    </View>
  );
}
