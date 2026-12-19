import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  useColorScheme,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
  type StyleProp,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Eye, EyeOff, UserRound, type LucideIcon } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import Svg, { Path, Circle, Rect } from 'react-native-svg';
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withRepeat,
  useReducedMotion,
} from 'react-native-reanimated';
import { message, useAccount } from './api';

export const forest = '#092F20',
  lime = '#D4FF32',
  cream = '#FAF8F2',
  lavender = '#EBD5FF',
  heading = 'PlusJakartaSans_800ExtraBold',
  body = 'Inter_400Regular',
  bold = 'Inter_600SemiBold';
export function usePalette() {
  const system = useColorScheme(),
    theme = useAccount((s) => s.user?.preferences.theme);
  const dark = theme === 'dark' || ((!theme || theme === 'system') && system === 'dark');
  return dark
    ? {
        dark,
        bg: '#0F211B',
        paper: '#1B3329',
        text: '#FAF8F2',
        sub: '#BFCEC5',
        line: '#385347',
        tint: '#2B4838',
        accent: lime,
        danger: '#FFA09E',
      }
    : {
        dark,
        bg: cream,
        paper: '#FFFFFF',
        text: '#081F16',
        sub: '#5A6D62',
        line: '#DEE5DA',
        tint: '#E8F0DD',
        accent: forest,
        danger: '#B52424',
      };
}
export function haptic() {
  void Haptics.selectionAsync().catch(() => undefined);
}
export function useAction() {
  const lock = useRef(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [success, setSuccess] = useState('');
  async function run(task: () => Promise<unknown>, ok = '') {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      await task();
      setSuccess(ok);
    } catch (e) {
      setError(message(e));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return {
    busy,
    error,
    setError,
    run,
    feedback: (
      <>
        <Notice text={error} />
        {success ? <Copy strong>{success}</Copy> : null}
      </>
    ),
  };
}
export function Copy({
  children,
  style,
  muted,
  strong,
  size = 15,
  lines,
}: {
  children: ReactNode;
  style?: StyleProp<TextStyle>;
  muted?: boolean;
  strong?: boolean;
  size?: number;
  lines?: number;
}) {
  const p = usePalette();
  return (
    <Text
      numberOfLines={lines}
      style={[
        {
          fontSize: size,
          lineHeight: Math.ceil(size * 1.42),
          fontFamily: strong ? bold : body,
          color: muted ? p.sub : p.text,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
export function Title({
  children,
  size = 25,
  color,
  style,
}: {
  children: ReactNode;
  size?: number;
  color?: string;
  style?: StyleProp<TextStyle>;
}) {
  const p = usePalette();
  return (
    <Text
      accessibilityRole="header"
      style={[
        {
          fontSize: size,
          fontFamily: heading,
          color: color ?? p.text,
          letterSpacing: -size * 0.04,
          lineHeight: size * 1.32,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
export function Notice({ text }: { text?: string | null }) {
  if (!text) return null;
  return (
    <Text
      accessibilityRole="alert"
      style={{
        backgroundColor: '#FFECCA',
        color: '#783A09',
        padding: 14,
        borderRadius: 16,
        fontFamily: bold,
        lineHeight: 20,
      }}
    >
      {text}
    </Text>
  );
}
export function Row({
  children,
  wrap = false,
  style,
}: {
  children: ReactNode;
  wrap?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View
      className="flex-row items-center gap-3"
      style={[{ flexWrap: wrap ? 'wrap' : 'nowrap' }, style]}
    >
      {children}
    </View>
  );
}
export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const p = usePalette();
  return (
    <View
      style={[
        {
          backgroundColor: p.paper,
          borderRadius: 24,
          padding: 18,
          gap: 14,
          boxShadow: '0 4px 16px rgba(9,47,32,.04)',
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
type ActionProps = {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  icon?: LucideIcon;
  kind?: 'lime' | 'green' | 'ghost' | 'link' | 'danger';
  style?: StyleProp<ViewStyle>;
};
export function Action({
  label,
  onPress,
  loading,
  disabled,
  icon: Icon,
  kind = 'lime',
  style,
}: ActionProps) {
  const p = usePalette(),
    link = kind === 'link';
  const bg = { green: forest, lime, ghost: p.paper, link: 'transparent', danger: '#FFE6E3' }[kind],
    color = { green: lime, lime: forest, ghost: p.text, link: p.accent, danger: '#A51F22' }[kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled || loading}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      onPress={() => {
        haptic();
        onPress();
      }}
      className="active:opacity-70"
      style={[
        {
          minHeight: link ? 40 : 52,
          paddingHorizontal: link ? 0 : 17,
          paddingVertical: 9,
          borderRadius: 28,
          backgroundColor: bg,
          borderWidth: kind === 'ghost' ? 1 : 0,
          borderColor: p.line,
          flexDirection: 'row',
          gap: 9,
          alignItems: 'center',
          justifyContent: 'center',
          ...(disabled ? { opacity: 0.48 } : {}),
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={color} />
      ) : Icon ? (
        <Icon color={color} size={20} />
      ) : null}
      <Text
        style={{
          flexShrink: 1,
          textAlign: 'center',
          fontFamily: bold,
          color,
          fontSize: link ? 14 : 16,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
export function CircleButton({
  icon: Icon,
  label,
  onPress,
  color,
  bg,
  selected = false,
}: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  color?: string;
  bg?: string;
  selected?: boolean;
}) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={() => {
        haptic();
        onPress();
      }}
      className="active:opacity-70"
      style={{
        height: 46,
        width: 46,
        borderRadius: 23,
        backgroundColor: bg ?? p.paper,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon size={22} color={color ?? p.text} fill={selected ? (color ?? p.text) : 'transparent'} />
    </Pressable>
  );
}
export function Pill({
  label,
  onPress,
  active = false,
}: {
  label: string;
  onPress: () => void;
  active?: boolean;
}) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={() => {
        haptic();
        onPress();
      }}
      style={{
        paddingHorizontal: 14,
        minHeight: 44,
        justifyContent: 'center',
        borderRadius: 22,
        borderWidth: 1,
        borderColor: active ? lime : p.line,
        backgroundColor: active ? lime : p.paper,
      }}
    >
      <Copy strong size={14} style={{ color: active ? forest : p.text }}>
        {label}
      </Copy>
    </Pressable>
  );
}
export function Field({
  label,
  error,
  secureTextEntry,
  lightLabel,
  ...props
}: TextInputProps & { label: string; error?: string; lightLabel?: boolean }) {
  const p = usePalette(),
    [reveal, setReveal] = useState(false),
    [focus, setFocus] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Copy size={14} strong style={lightLabel ? { color: 'white' } : undefined}>
        {label}
      </Copy>
      <Row
        style={{
          backgroundColor: p.paper,
          borderRadius: 16,
          paddingHorizontal: 14,
          borderWidth: 1,
          borderColor: error ? p.danger : focus ? p.accent : p.line,
          gap: 0,
        }}
      >
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={p.sub}
          autoCapitalize="none"
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          secureTextEntry={secureTextEntry && !reveal}
          {...props}
          style={[
            {
              color: p.text,
              fontFamily: body,
              flex: 1,
              fontSize: 16,
              minHeight: props.multiline ? 128 : 50,
              textAlignVertical: props.multiline ? 'top' : 'center',
              paddingVertical: 12,
            },
            props.style,
          ]}
        />
        {secureTextEntry ? (
          <CircleButton
            icon={reveal ? EyeOff : Eye}
            label={reveal ? 'Hide password' : 'Show password'}
            onPress={() => setReveal(!reveal)}
          />
        ) : null}
      </Row>
      {error ? (
        <Copy style={{ color: p.danger }} size={13}>
          {error}
        </Copy>
      ) : null}
    </View>
  );
}
export function Screen({
  children,
  title,
  back,
  extra,
  padding = 20,
}: {
  children: ReactNode;
  title?: string;
  back?: () => void;
  extra?: ReactNode;
  padding?: number;
}) {
  const p = usePalette(),
    safe = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: p.bg, paddingTop: safe.top }}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={{ flexGrow: 1, paddingBottom: safe.bottom + 32 }}
      >
        <Animated.View
          entering={FadeIn.duration(200)}
          style={{ padding, gap: 18, width: '100%', maxWidth: 640, alignSelf: 'center' }}
        >
          {title ? (
            <Row>
              {back ? <CircleButton icon={ArrowLeft} label="Go back" onPress={back} /> : null}
              <Title style={{ flex: 1 }}>{title}</Title>
              {extra}
            </Row>
          ) : null}
          {children}
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
export function Avatar({
  onPress,
  size = 48,
  source,
}: {
  onPress: () => void;
  size?: number;
  source?: string;
}) {
  const user = useAccount((s) => s.user),
    uri = source ?? user?.profile.avatar;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="My profile"
      onPress={onPress}
      style={{
        height: size,
        width: size,
        borderRadius: size / 2,
        borderColor: '#FFFFFF99',
        borderWidth: 2,
        backgroundColor: lime,
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
      }}
    >
      {uri ? (
        <Image style={{ width: size, height: size }} source={{ uri }} />
      ) : user ? (
        <Title size={size * 0.4} color={forest}>
          {user.fullName.charAt(0).toUpperCase()}
        </Title>
      ) : (
        <UserRound color={forest} />
      )}
    </Pressable>
  );
}
export function Logo({ size = 46 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 72 72">
      <Path d="M34 20 Q34 2 58 3 Q57 21 34 20" fill="#4E9A4B" />
      <Path
        d="M33 21 Q31 10 20 9"
        fill="none"
        stroke={forest}
        strokeWidth="4"
        strokeLinecap="round"
      />
      <Circle cx="35" cy="42" r="27" fill={lime} stroke={forest} strokeWidth="3" />
      {[16, 20, 25, 29, 35, 39, 46, 50, 54].map((x, i) => (
        <Rect
          key={x}
          x={x}
          width={i % 3 === 1 ? 3.6 : 1.8}
          y={x === 16 || x === 54 ? 34 : 29}
          height={x === 16 || x === 54 ? 16 : 26}
          fill={forest}
        />
      ))}
    </Svg>
  );
}
export function ScanLine({ height }: { height: number }) {
  const y = useSharedValue(0),
    reduced = useReducedMotion();
  useEffect(() => {
    y.value = reduced ? height / 2 : withRepeat(withTiming(height, { duration: 1650 }), -1, true);
  }, [height, y, reduced]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return (
    <Animated.View
      style={[
        { height: 3, borderRadius: 4, backgroundColor: lime, boxShadow: '0 0 12px #D4FF32CC' },
        style,
      ]}
    />
  );
}
export function Progress({
  percent,
  track,
  fill = lime,
}: {
  percent: number;
  track?: string;
  fill?: string;
}) {
  const p = usePalette(),
    value = useSharedValue(0);
  useEffect(() => {
    value.value = withTiming(Math.max(0, Math.min(100, percent)), { duration: 680 });
  }, [percent, value]);
  const style = useAnimatedStyle(() => ({ width: (value.value + '%') as `${number}%` }));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ text: Math.round(percent) + '%' }}
      style={{ backgroundColor: track ?? p.line, borderRadius: 5, height: 9 }}
    >
      <Animated.View style={[style, { height: 9, borderRadius: 5, backgroundColor: fill }]} />
    </View>
  );
}
export function Skeleton() {
  const pulse = useSharedValue(1),
    p = usePalette(),
    reduce = useReducedMotion();
  useEffect(() => {
    if (!reduce) pulse.value = withRepeat(withTiming(0.4, { duration: 650 }), -1, true);
  }, [pulse, reduce]);
  const style = useAnimatedStyle(() => ({ opacity: pulse.value }));
  return (
    <Animated.View
      accessibilityLabel="Loading"
      style={[{ height: 116, borderRadius: 22, backgroundColor: p.line }, style]}
    />
  );
}
