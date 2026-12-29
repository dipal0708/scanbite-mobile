import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react-native';
import { Alert, AppState } from 'react-native';
import { QueryClientProvider } from '@tanstack/react-query';
import { ScanResults } from '../src/scan/ScanResults';
import * as Storage from 'expo-secure-store';
import { Auth } from '../src/Auth';
import { Edit, ProfileScreen } from '../src/Profile';
import { DailyIntake, ReportSettings } from '../src/Progress';
import { useBarcodeScanner } from '../src/scan/useBarcodeScanner';
import {
  api,
  bootstrap,
  clearSession,
  login,
  queries,
  type SavedScan,
  toggleBiometrics,
  unlock,
  useAccount,
} from '../src/api';
import { useLabel } from '../contracts/use-label';
import { Manual } from '../src/scan/LabelReview';
import { useScan } from '../contracts/session';

const mockRequest = jest.fn();
let mockGranted = true;
jest.mock(
  'lucide-react-native',
  () => new Proxy({}, { get: () => jest.requireActual('react-native').View }),
);
jest.mock('../src/scan/AnatomyViewer3D', () => ({ AnatomyViewer3D: () => null }));
jest.mock('expo-camera', () => ({
  useCameraPermissions: () => [{ granted: mockGranted, canAskAgain: true }, mockRequest, jest.fn()],
}));
jest.mock('expo-haptics', () => ({ selectionAsync: jest.fn(async () => undefined) }));
jest.mock('expo-crypto', () => ({ randomUUID: jest.requireActual('node:crypto').randomUUID }));
jest.mock('expo-local-authentication', () => ({
  hasHardwareAsync: async () => true,
  isEnrolledAsync: async () => true,
}));
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  canUseBiometricAuthentication: () => true,
}));
jest.mock('../src/scan/CaptureControls', () => ({ gallery: jest.fn() }));
jest.mock('react-native-reanimated', () => jest.requireActual('react-native-reanimated/mock'));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('expo-linear-gradient', () => ({
  LinearGradient: jest.requireActual('react-native').View,
}));

beforeEach(async () => {
  AppState.currentState = 'active';
  mockGranted = true;
  await clearSession();
  jest.clearAllMocks();
});
const original = global.fetch;
afterEach(() => {
  global.fetch = original;
});
function response(data: unknown, status = 200) {
  return { ok: status === 200, status, json: async () => data } as Response;
}
const tokens = {
  user: { id: 'demo', preferences: {} },
  accessToken: 'short',
  refreshToken: 'rotating',
};
test('login form blocks empty credentials before making a request', async () => {
  global.fetch = jest.fn();
  render(<Auth />);
  fireEvent.press(screen.getByText('Log in'));
  expect(await screen.findByText('Enter your password')).toBeTruthy();
  expect(global.fetch).not.toHaveBeenCalled();
});
test.each([undefined, 'Hindi'])(
  'app language stays English with saved language %s',
  async (language) => {
    const user = {
      id: 'demo',
      fullName: 'Test User',
      username: 'demo',
      email: 'demo@example.test',
      emailVerified: true,
      profile: {},
      preferences: { dietary: [], goals: [], allergies: [], language },
    };
    const calls = jest.fn().mockResolvedValue(response(user));
    global.fetch = calls;
    if (language) {
      render(<ProfileScreen user={user} back={jest.fn()} />);
      expect(screen.getByText('English')).toBeTruthy();
      fireEvent.press(screen.getByText('Edit details & goals'));
    } else {
      render(<Edit user={user} onboarding done={jest.fn()} />);
    }
    fireEvent.press(screen.getByText('Save & next'));
    expect(await screen.findByText('App language')).toBeTruthy();
    expect(screen.getByText('English')).toBeTruthy();
    expect(screen.queryByDisplayValue('Hindi')).toBeNull();
    fireEvent.press(screen.getByText('Save & next'));
    await screen.findByText('Finish');
    const [url, request] = calls.mock.calls[1];
    expect(url).toMatch(/\/users\/me\/preferences$/);
    expect(JSON.parse(request.body).language).toBe(language ? undefined : 'English');
  },
);
test('daily tracker distinguishes incomplete and measured sugar and highlights a personal limit', () => {
  render(
    <DailyIntake
      data={{
        waterMl: 0,
        weekly: [],
        weights: [],
        totals: {},
        bmi: 23.8,
        intake: [
          {
            key: 'addedSugar',
            name: 'Added sugar',
            amount: null,
            unit: 'g',
            limit: 50,
            percent: null,
            missing: 1,
            source: null,
            message: 'Check the label.',
          },
          {
            key: 'sugar',
            name: 'Total sugar',
            amount: 12,
            unit: 'g',
            limit: 10,
            percent: 120,
            missing: 0,
            source: { name: 'Your daily limit', url: '' },
            message: '2 g over the limit.',
          },
        ],
      }}
    />,
  );
  expect(screen.getByText('— / 50 g')).toBeTruthy();
  expect(screen.getByText('12 g / 10 g')).toBeTruthy();
  expect(screen.getByText('2 g over the limit.')).toBeTruthy();
  expect(screen.getByText(/BMI 23.8/)).toBeTruthy();
});
test('report notifications are opt-in and do not request push permission when enabled', async () => {
  const user = {
    id: 'demo',
    username: 'demo',
    email: 'demo@example.test',
    fullName: 'Demo',
    profile: {},
    emailVerified: true,
    preferences: { dietary: [], allergies: [], goals: [] },
  };
  const calls = jest.fn().mockResolvedValue(response(user));
  global.fetch = calls;
  render(<ReportSettings user={user} />);
  expect(calls).not.toHaveBeenCalled();
  await act(async () => fireEvent.press(screen.getByText('Enable reports')));
  expect(calls).toHaveBeenCalledTimes(1);
  expect(JSON.parse(calls.mock.calls[0][1].body)).toMatchObject({
    notifications: true,
    reportSchedule: { periods: ['weekly'], hour: 20 },
  });
});
test('manual entry remains interactive when no camera is available', () => {
  const submit = jest.fn();
  const { result } = renderHook(() => useScan('http://localhost'));
  render(<Manual scan={result.current} back={jest.fn()} submit={submit} initial="" />);
  fireEvent.changeText(screen.getByLabelText('Barcode'), '4006381333931');
  fireEvent.press(screen.getByText('Look up'));
  expect(submit).toHaveBeenCalledWith('4006381333931');
});
test('denied camera blocks scans', async () => {
  mockGranted = false;
  mockRequest.mockResolvedValue({ granted: false });
  const read = jest.fn();
  const { result } = renderHook(() => useBarcodeScanner(true, read));
  await act(async () => result.current.request());
  expect(result.current.cameraOpen).toBe(false);
  result.current.readBarcode('4006381333931');
  expect(read).not.toHaveBeenCalled();
});
test('camera mount failure can be retried without another permission prompt', async () => {
  const { result } = renderHook(() => useBarcodeScanner(true, jest.fn()));
  act(() => result.current.setError('Camera unavailable'));
  expect(result.current.cameraOpen).toBe(false);
  await act(async () => result.current.request());
  expect(mockRequest).not.toHaveBeenCalled();
  expect(result.current.cameraOpen).toBe(true);
});
test('duplicate frames are ignored and dashboard pauses scanning', () => {
  const read = jest.fn();
  const { result, rerender } = renderHook((active: boolean) => useBarcodeScanner(active, read), {
    initialProps: true,
  });
  expect(result.current.cameraOpen).toBe(true);
  act(() => {
    result.current.readBarcode('000');
    result.current.readBarcode('4006381333931');
    result.current.readBarcode('4006381333931');
  });
  expect(read).toHaveBeenCalledTimes(1);
  rerender(false);
  expect(result.current.cameraOpen).toBe(false);
  rerender(true);
  expect(result.current.cameraOpen).toBe(true);
});
test('failed OCR leaves manual text in place and marks the photo unreadable', async () => {
  const error = jest.fn();
  const { result } = renderHook(() => useLabel(error));
  act(() => result.current.setLabel('edited'));
  await act(async () =>
    result.current.photo('file:///one', async () => {
      throw new Error();
    }),
  );
  expect(result.current.label).toBe('edited');
  expect(error).toHaveBeenCalledWith(expect.stringMatching(/Unreadable/));
});
test('cancelled OCR ignores the late result', async () => {
  const { result } = renderHook(() => useLabel(jest.fn()));
  await act(async () => {
    const pending = result.current.photo('file:///one', async () => 'late');
    result.current.cancelPhoto();
    await pending;
  });
  expect(result.current.label).toBe('');
});
test('biometric unlock failure discards the session and requires a password', async () => {
  global.fetch = jest.fn().mockResolvedValue(response(tokens));
  await login('/auth/login', {});
  await toggleBiometrics();
  expect(Storage.setItemAsync).toHaveBeenCalledWith(
    'scanbite.refresh',
    'rotating',
    expect.objectContaining({ requireAuthentication: true }),
  );
  jest.mocked(Storage.getItemAsync).mockResolvedValueOnce(null);
  await expect(unlock()).rejects.toThrow(/password/);
  expect(useAccount.getState().user).toBeNull();
});
test('a bottle is logged in ml only after confirmation and a retry keeps the same request ID', async () => {
  const item: SavedScan = {
    id: 'test-drink',
    name: 'Test drink',
    source: 'manual',
    label: 'Net volume: 1 L',
    diet: 'none',
    createdAt: new Date().toISOString(),
    favourite: false,
    analysis: {
      market: 'IN',
      rulesVersion: '2.1.0',
      diet: { fit: 'Unknown', evidence: {} },
      findings: [],
      nutrition: [
        { key: 'energy', basis: '100ml', value: 40, unit: 'kcal' },
        { key: 'packageVolume', basis: 'package', value: 1000, unit: 'ml' },
      ],
    },
  };
  const calls = jest.fn().mockResolvedValueOnce(response(tokens));
  global.fetch = calls;
  await login('/auth/login', {});
  const diaryCalls = jest
    .fn()
    .mockRejectedValueOnce(new Error('connection lost'))
    .mockResolvedValue(response({}));
  const previewCalls = jest.fn().mockResolvedValue(response({ totals: { energy: null } }));
  const swapCalls = jest.fn().mockResolvedValue(response({ swaps: [], ideas: [] }));
  calls.mockReset();
  calls.mockImplementation((input, init) => {
    const url = String(input);
    if (url.includes('/recommendations/smart-swap')) return swapCalls(input, init);
    if (url.endsWith('/diary')) return diaryCalls(input, init);
    if (url.endsWith('/body-preview')) return Promise.resolve(response(null));
    return previewCalls(input, init);
  });
  const dialog = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const diary = jest.fn();
  const noop = jest.fn();
  try {
    render(
      <QueryClientProvider client={queries}>
        <ScanResults
          item={item}
          back={noop}
          edit={noop}
          another={noop}
          compare={noop}
          deleted={noop}
          diary={diary}
        />
      </QueryClientProvider>,
    );
    fireEvent.press(screen.getByText('Package'));
    const ask = () => fireEvent.press(screen.getByText('Add to food diary'));
    ask();
    expect(dialog.mock.calls[0][1]).toContain('1000 millilitres');
    expect(diaryCalls).not.toHaveBeenCalled();
    const confirm = async () => {
      const buttons = dialog.mock.calls.at(-1)?.[2];
      const add = buttons?.find((button) => button.text === 'Add to diary');
      expect(add?.onPress).toBeDefined();
      await act(async () => {
        await add?.onPress?.();
      });
    };
    await confirm();
    ask();
    await confirm();
    fireEvent.press(await screen.findByText('View food diary'));
    expect(diary).toHaveBeenCalledTimes(1);
    expect(diaryCalls).toHaveBeenCalledTimes(2);
    expect(previewCalls).toHaveBeenCalled();
    expect(diaryCalls.mock.calls[0][0]).toMatch(/\/diary$/);
    expect(JSON.parse(diaryCalls.mock.calls[0][1].body)).toMatchObject({
      scanId: item.id,
      amount: 1000,
      unit: 'millilitres',
      requestId: expect.any(String),
    });
    expect(diaryCalls.mock.calls[1][1].body).toBe(diaryCalls.mock.calls[0][1].body);
  } finally {
    dialog.mockRestore();
  }
});
test('startup never refreshes a biometric session without unlocking', async () => {
  global.fetch = jest.fn();
  jest.mocked(Storage.getItemAsync).mockResolvedValueOnce('1');
  await bootstrap();
  expect(useAccount.getState().biometric).toBe(true);
  expect(global.fetch).not.toHaveBeenCalled();
});
test('concurrent 401s share one rotating refresh and retry with the new access token', async () => {
  const calls = jest
    .fn()
    .mockResolvedValueOnce(response(tokens))
    .mockResolvedValueOnce(response({}, 401))
    .mockResolvedValueOnce(response({}, 401))
    .mockResolvedValueOnce(response({ ...tokens, accessToken: 'new', refreshToken: 'rotated' }))
    .mockResolvedValue(response({ ok: true }));
  global.fetch = calls;
  await login('/auth/login', {});
  await Promise.all([api('/users/me'), api('/users/me')]);
  await waitFor(() => expect(calls).toHaveBeenCalledTimes(6));
  expect(calls.mock.calls[3][0]).toMatch(/auth\/refresh$/);
  expect(calls.mock.calls[5][1].headers.Authorization).toEqual('Bearer new');
  expect(Storage.setItemAsync).toHaveBeenLastCalledWith(
    'scanbite.biometric-enabled',
    '0',
    expect.anything(),
  );
});
