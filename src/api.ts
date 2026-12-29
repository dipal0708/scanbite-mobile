import { QueryClient } from '@tanstack/react-query';
import * as Device from 'expo-local-authentication';
import * as Storage from 'expo-secure-store';
import { create } from 'zustand';
import type { Analysis, Diet, Swap } from '@scanbite/contracts';

export const apiUrl = (
  process.env.EXPO_PUBLIC_API_URL?.trim() || 'https://scanbite-api-n1ay.onrender.com'
).replace(/\/+$/, '');
export const queries = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30_000, refetchOnWindowFocus: true } },
});
export type Preferences = {
  dietary: string[];
  allergies: string[];
  goals: string[];
  language?: string;
  units?: string;
  notifications?: boolean;
  reportSchedule?: import('@scanbite/contracts').ReportSchedule;
  theme?: 'light' | 'dark' | 'system';
  calorieTarget?: number;
  nutritionTargets?: Record<string, number>;
  onboarded?: boolean;
};
export type Profile = {
  age?: number;
  gender?: string;
  height?: number;
  weight?: number;
  targetWeight?: number;
  activityLevel?: string;
  avatar?: string;
};
export type User = {
  id: string;
  fullName: string;
  username: string;
  email: string;
  emailVerified: boolean;
  profile: Profile;
  preferences: Preferences;
};
export type Source = 'barcode' | 'photo' | 'label' | 'ingredients' | 'manual';
export type SavedScan = {
  servingKcal?: number | null;
  id: string;
  name: string;
  brand?: string;
  imageUrl?: string;
  source: Source;
  category?: string;
  barcode?: string;
  label: string;
  diet: Diet;
  createdAt: string;
  analysis: Analysis;
  favourite: boolean;
};
export type Swaps = { swaps: Swap[]; ideas: string[] };
export type HistoryPage = { items: SavedScan[]; total: number };
export type DiaryEntry = {
  id: string;
  scanId: string;
  name: string;
  amount: number;
  unit: 'grams' | 'servings' | 'millilitres';
  kcal: number | null;
  date: string;
};
export type Summary = {
  intake?: import('@scanbite/contracts').IntakeLine[];
  bmi?: number | null;
  estimated?: number;
  totals: Record<string, number>;
  waterMl: number;
  weights: { weight: number; date: string }[];
  weekly: { date: string; kcal: number }[];
};
type TokenSet = { accessToken: string; refreshToken: string; user: User };
type Account = {
  user: User | null;
  guest: boolean;
  biometric: boolean;
  ready: boolean;
  warning: string;
};
export const useAccount = create<Account>(() => ({
  user: null,
  guest: false,
  biometric: false,
  ready: false,
  warning: '',
}));

const plain = { keychainAccessible: Storage.WHEN_UNLOCKED_THIS_DEVICE_ONLY };
const secured = {
  ...plain,
  keychainService: 'scanbite.biometric',
  requireAuthentication: true,
  authenticationPrompt: 'Unlock ScanBite',
};
const biometricKey = 'scanbite.biometric-enabled';
const tokenKey = 'scanbite.refresh';
let tokens: TokenSet | undefined;
let refreshing: Promise<void> | undefined;
let generation = 0;

export class ApiFailure extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export function message(e: unknown) {
  return e instanceof Error ? e.message : 'Please try again.';
}

async function request<T>(
  path: string,
  body?: object,
  method = body ? 'POST' : 'GET',
  access?: string,
): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), path === '/scans/upload' ? 65_000 : 30_000);
  try {
    const response = await fetch(apiUrl + path, {
      method,
      credentials: 'omit',
      signal: controller.signal,
      headers: {
        ...(access ? { Authorization: 'Bearer ' + access } : {}),
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const value = await response.json().catch(() => null);
    if (!response.ok) {
      const detail = value?.message;
      throw new ApiFailure(
        response.status,
        response.status === 429
          ? 'Too many attempts. Please try again later.'
          : typeof detail === 'string'
            ? detail
            : Array.isArray(detail)
              ? detail.join(' ')
              : 'Could not complete your request.',
      );
    }
    return value;
  } catch (error) {
    if (error instanceof ApiFailure) throw error;
    throw new Error('Could not reach ScanBite. Check your connection and try again.');
  } finally {
    clearTimeout(timeout);
  }
}
async function save(next: TokenSet, biometric: boolean) {
  if (!next?.refreshToken || !next?.accessToken || !next?.user)
    throw new Error('Sign in again to continue.');
  await Storage.setItemAsync(tokenKey, next.refreshToken, biometric ? secured : plain);
  if (biometric) await Storage.deleteItemAsync(tokenKey, plain);
  else await Storage.deleteItemAsync(tokenKey, secured);
  await Storage.setItemAsync(biometricKey, biometric ? '1' : '0', plain);
  tokens = next;
  useAccount.setState({ user: next.user, guest: false, biometric, warning: '' });
}
export async function clearSession(warning = '') {
  generation++;
  tokens = undefined;
  refreshing = undefined;
  queries.clear();
  useAccount.setState({ user: null, guest: false, biometric: false, warning });
  await Promise.all([
    Storage.deleteItemAsync(tokenKey, plain),
    Storage.deleteItemAsync(tokenKey, secured),
    Storage.deleteItemAsync(biometricKey, plain),
  ]);
}
export async function login(path: '/auth/register' | '/auth/login', body: object) {
  const next = await request<TokenSet>(path, body);
  await save(next, false);
}
async function rotate(refreshToken: string, biometric: boolean) {
  const id = generation;
  try {
    const next = await request<TokenSet>('/auth/refresh', { refreshToken });
    if (id !== generation) throw new Error('Session closed.');
    await save(next, biometric);
  } catch (e) {
    if (id === generation && ((e instanceof ApiFailure && e.status === 401) || biometric))
      await clearSession('Use your password to sign in again.');
    throw e;
  }
}
export async function bootstrap() {
  try {
    const biometric = (await Storage.getItemAsync(biometricKey, plain)) === '1';
    useAccount.setState({ biometric });
    if (!biometric) {
      const refresh = await Storage.getItemAsync(tokenKey, plain);
      if (refresh) await rotate(refresh, false);
    }
  } catch (e) {
    useAccount.setState({ warning: message(e) });
  } finally {
    useAccount.setState({ ready: true });
  }
}
export async function unlock() {
  let refresh: string | null;
  try {
    refresh = await Storage.getItemAsync(tokenKey, secured);
    if (!refresh) throw new Error();
  } catch {
    await clearSession();
    throw new Error('Unlock failed or biometrics changed. Enter your password to continue.');
  }
  await rotate(refresh, true);
}
export async function toggleBiometrics() {
  if (!tokens) return;
  const enabled = useAccount.getState().biometric;
  if (
    !enabled &&
    (!(await Device.hasHardwareAsync()) ||
      !(await Device.isEnrolledAsync()) ||
      !Storage.canUseBiometricAuthentication())
  )
    throw new Error('Set up Face ID or a supported strong biometric in device settings first.');
  if (enabled) {
    if (!(await Storage.getItemAsync(tokenKey, secured)))
      throw new Error('Use your password to sign in again.');
  }
  await save({ ...tokens, user: useAccount.getState().user! }, !enabled);
}
export async function api<T>(path: string, body?: object, method?: string): Promise<T> {
  const current = tokens;
  try {
    return await request<T>(path, body, method, current?.accessToken);
  } catch (e) {
    if (
      !(e instanceof ApiFailure) ||
      e.status !== 401 ||
      !current ||
      !tokens ||
      current.user.id !== tokens.user.id
    )
      throw e;
    if (current === tokens) {
      refreshing ??= rotate(current.refreshToken, useAccount.getState().biometric).finally(() => {
        refreshing = undefined;
      });
      await refreshing;
    }
    if (!tokens || current.user.id !== tokens.user.id) throw e;
    return request<T>(path, body, method, tokens.accessToken);
  }
}
export async function logout() {
  const refreshToken = tokens?.refreshToken;
  await clearSession();
  if (refreshToken) await request('/auth/logout', { refreshToken }).catch(() => undefined);
}
export async function updateUser(body: object, preferences = false) {
  const user = await api<User>(preferences ? '/users/me/preferences' : '/users/me', body, 'PATCH');
  if (tokens && tokens.user.id === user.id) useAccount.setState({ user });
}
export function invalidate() {
  void queries.invalidateQueries();
}
export function localDay(offset = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}
