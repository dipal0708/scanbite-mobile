import { useState } from 'react';
import { Alert, View } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { heightOptions, heightParts, targetGuide } from '@scanbite/contracts';
import { useCooldown } from '../contracts/use-cooldown';
import { ReportSettings } from './Progress';
import { Download, Fingerprint, LogOut, Pencil, ShieldCheck, Trash2 } from 'lucide-react-native';
import { File, Paths } from 'expo-file-system';
import { shareAsync, isAvailableAsync } from 'expo-sharing';
import * as ImagePicker from 'expo-image-picker';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { useQuery } from '@tanstack/react-query';
import {
  api,
  clearSession,
  logout,
  toggleBiometrics,
  updateUser,
  useAccount,
  type User,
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
  Title,
  forest,
  useAction,
  usePalette,
} from './ui';
const appLanguage = 'English';
const diets = [
  'Vegetarian',
  'Vegan',
  'Non-vegetarian',
  'Jain',
  'Eggetarian',
  'Gluten-free',
  'Dairy-free',
];
const goals = ['Weight loss', 'Weight maintenance', 'Weight gain', 'Muscle gain', 'Healthy eating'];
export const macros: { [key: string]: string } = {
  protein: 'Protein',
  carbs: 'Carbs',
  fat: 'Fat',
  fiber: 'Fibre',
  sugar: 'Total sugar',
  addedSugar: 'Added sugar',
  sodium: 'Sodium',
};
function Select({
  items,
  values,
  change,
}: {
  items: string[];
  values: string[];
  change: (values: string[]) => void;
}) {
  return (
    <Row wrap>
      {items.map((item) => (
        <Pill
          key={item}
          label={item}
          active={values.includes(item)}
          onPress={() =>
            change(values.includes(item) ? values.filter((v) => v !== item) : [...values, item])
          }
        />
      ))}
    </Row>
  );
}
function MeasurementPicker({
  label,
  value,
  change,
  options,
}: {
  label: string;
  value: string;
  change: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  const p = usePalette();
  return (
    <View style={{ gap: 6 }}>
      <Copy strong size={14}>
        {label}
      </Copy>
      <View
        style={{ borderColor: p.line, borderWidth: 1, borderRadius: 16, backgroundColor: p.paper }}
      >
        <Picker
          accessibilityLabel={label}
          selectedValue={value}
          onValueChange={change}
          style={{ color: p.text }}
          dropdownIconColor={p.text}
          itemStyle={{ color: p.text }}
        >
          <Picker.Item label="Not set" value="" />
          {options.map((item) => (
            <Picker.Item key={item.value} label={item.label} value={item.value} />
          ))}
        </Picker>
      </View>
    </View>
  );
}

function Verification({ user }: { user: User }) {
  const [token, setToken] = useState('');
  const { seconds, start } = useCooldown();
  const task = useAction();
  if (user.emailVerified) return <Copy strong>Email verified</Copy>;
  return (
    <Card>
      <Title size={18}>Verify email</Title>
      <Copy muted>Check {user.email} and your spam folder. Codes expire after 24 hours.</Copy>
      <Field label="Code from email" autoCorrect={false} value={token} onChangeText={setToken} />
      <Row wrap>
        <Action
          label="Verify"
          disabled={!token.trim() || task.busy}
          onPress={() =>
            task.run(async () => {
              await api('/auth/verify-email', { token: token.trim() });
              useAccount.setState({ user: await api<User>('/users/me') });
            })
          }
        />
        <Action
          kind="link"
          label={seconds ? 'Resend in ' + seconds + 's' : 'Resend code'}
          disabled={seconds > 0 || task.busy}
          onPress={() =>
            task.run(async () => {
              const result = await api<{ retryAfter?: number }>('/auth/resend-verification', {});
              start(result.retryAfter);
            }, 'Check your inbox for the latest verification code.')
          }
        />
      </Row>
      {task.feedback}
    </Card>
  );
}

const pounds = (kg: number) => Number((kg / 0.45359237).toFixed(2));
function parseNumber(value: string) {
  if (!value.trim()) return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0)
    throw new Error('Check that every measurement is a positive number.');
  return n;
}
export function Edit({
  user,
  done,
  onboarding = false,
}: {
  user: User;
  done: () => void;
  onboarding?: boolean;
}) {
  const { profile, preferences } = user;
  const imperial = preferences.units?.toLowerCase() === 'imperial';
  const [inFeet, setInFeet] = useState(imperial);
  const [equation, setEquation] = useState(''),
    [activity, setActivity] = useState('');
  const [step, setStep] = useState(0),
    [avatar, setAvatar] = useState(profile.avatar),
    [dietary, setDietary] = useState(preferences.dietary),
    [selected, setSelected] = useState(preferences.goals);
  const [values, setValues] = useState<Record<string, string>>({
    fullName: user.fullName,
    username: user.username,
    email: user.email,
    ...Object.fromEntries(
      Object.entries(profile)
        .filter(([k]) => k !== 'avatar')
        .map(([k, v]) => [k, String(v ?? '')]),
    ),
    ...(imperial && profile.weight ? { weight: String(pounds(profile.weight)) } : {}),
    ...(imperial && profile.targetWeight
      ? { targetWeight: String(pounds(profile.targetWeight)) }
      : {}),
    allergies: preferences.allergies.join(', '),
    calorieTarget: String(preferences.calorieTarget ?? ''),
    ...Object.fromEntries(
      Object.entries(preferences.nutritionTargets ?? {}).map(([k, v]) => [k, String(v)]),
    ),
  });
  const task = useAction(),
    p = usePalette();
  const change = (k: string, v: string) => setValues((old) => ({ ...old, [k]: v }));
  const field = (key: string, label: string, numeric = false) => (
    <Field
      key={key}
      label={label}
      value={values[key] ?? ''}
      secureTextEntry={key === 'currentPassword'}
      onChangeText={(v) => change(key, v)}
      keyboardType={numeric ? 'decimal-pad' : 'default'}
    />
  );
  async function choose() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });
    if (result.canceled) return;
    const photo = await manipulateAsync(result.assets[0].uri, [{ resize: { width: 320 } }], {
      base64: true,
      format: SaveFormat.JPEG,
      compress: 0.78,
    });
    if (!photo.base64 || photo.base64.length > 400000) throw new Error('Choose a smaller picture.');
    setAvatar('data:image/jpeg;base64,' + photo.base64);
    new File(photo.uri).delete();
  }
  async function save(skip = false) {
    const num = (k: string) => parseNumber(values[k] ?? '');
    function kg(key: 'weight' | 'targetWeight') {
      const value = num(key),
        old = profile[key];
      if (!imperial || value == null) return value;
      return old && pounds(old) === value ? old : Number((value * 0.45359237).toFixed(3));
    }
    if (!skip) {
      if (step === 0)
        await updateUser({
          ...(onboarding
            ? {}
            : {
                fullName: values.fullName,
                username: values.username,
                ...(values.email !== user.email
                  ? { email: values.email, currentPassword: values.currentPassword }
                  : {}),
              }),
          profile: {
            avatar: avatar ?? null,
            age: num('age'),
            height: num('height'),
            weight: kg('weight'),
            targetWeight: kg('targetWeight'),
            gender: values.gender?.trim() || null,
            activityLevel: values.activityLevel || null,
          },
        });
      if (step === 1)
        await updateUser(
          {
            dietary,
            goals: selected,
            allergies: values.allergies
              .split(',')
              .map((a) => a.trim())
              .filter(Boolean),
            // Older saved preferences still inform regional food suggestions.
            ...(preferences.language ? {} : { language: appLanguage }),
          },
          true,
        );
    }
    if (step === 2) {
      await updateUser(
        {
          onboarded: true,
          ...(!skip
            ? {
                calorieTarget: num('calorieTarget'),
                nutritionTargets: Object.fromEntries(
                  Object.keys(macros)
                    .filter((k) => values[k]?.trim())
                    .map((k) => [k, num(k)]),
                ),
              }
            : {}),
        },
        true,
      );
      done();
    } else setStep(step + 1);
  }
  return (
    <Screen
      key={step}
      title={onboarding ? 'Make it yours' : 'Edit profile'}
      back={step > 0 ? () => setStep(step - 1) : onboarding ? undefined : done}
    >
      <Copy muted>
        Step {step + 1} of 3 · {['Your details', 'Food preferences', 'Daily targets'][step]}
      </Copy>
      <Progress percent={((step + 1) * 100) / 3} fill={p.dark ? '#D4FF32' : forest} />
      {step === 0 ? (
        <>
          <Row>
            <Avatar source={avatar ?? ''} size={80} onPress={() => task.run(choose)} />
            <Action label="Choose photo" kind="link" onPress={() => task.run(choose)} />
            {avatar ? (
              <CircleButton
                icon={Trash2}
                label="Remove photo"
                onPress={() => setAvatar(undefined)}
              />
            ) : null}
          </Row>
          {!onboarding ? (
            <>
              {field('fullName', 'Full name')}
              {field('username', 'Username')}
              {field('email', 'Email')}
              {values.email !== user.email
                ? field('currentPassword', 'Confirm current password')
                : null}
            </>
          ) : null}
          {onboarding ? <Verification user={user} /> : null}
          <MeasurementPicker
            label="Age"
            value={values.age ?? ''}
            change={(v) => change('age', v)}
            options={Array.from({ length: 130 }, (_, i) => ({
              label: String(i + 1),
              value: String(i + 1),
            }))}
          />
          {field('gender', 'Gender')}
          <Row>
            <Copy strong>Height unit</Copy>
            <Pill label="cm" active={!inFeet} onPress={() => setInFeet(false)} />
            <Pill label="ft & in" active={inFeet} onPress={() => setInFeet(true)} />
          </Row>
          <MeasurementPicker
            label="Height"
            value={values.height ?? ''}
            change={(v) => change('height', v)}
            options={heightOptions(inFeet, Number(values.height)).map((o) => ({
              label: o.label,
              value: String(o.cm),
            }))}
          />
          {field('weight', imperial ? 'Weight (lb)' : 'Weight (kg)', true)}
          {field('targetWeight', imperial ? 'Target weight (lb)' : 'Target weight (kg)', true)}
          <Title size={18}>Activity level</Title>
          <Row wrap>
            {['Sedentary', 'Light', 'Moderate', 'Active', 'Very active'].map((v) => (
              <Pill
                key={v}
                label={v}
                active={values.activityLevel === v}
                onPress={() => change('activityLevel', values.activityLevel === v ? '' : v)}
              />
            ))}
          </Row>
        </>
      ) : step === 1 ? (
        <>
          <Title size={20}>How do you eat?</Title>
          <Select items={diets} values={dietary} change={setDietary} />
          {field('allergies', 'Allergies (comma separated)')}
          <Title size={20}>Your goals</Title>
          <Select items={goals} values={selected} change={setSelected} />
          <Row wrap style={{ justifyContent: 'space-between' }}>
            <Copy muted>App language</Copy>
            <Copy strong>{appLanguage}</Copy>
          </Row>
        </>
      ) : (
        <>
          <Copy muted>Use your personal targets or leave these optional fields blank.</Copy>
          <Copy muted size={13}>
            {targetGuide}
          </Copy>
          {profile.age && profile.age >= 19 && profile.height && profile.weight ? (
            <Card>
              <Title size={18}>Estimate maintenance calories</Title>
              <Copy muted>
                Optional DRI estimate using your saved measurements. For adults 19+ outside
                pregnancy and breastfeeding. Review before saving.
              </Copy>
              <Copy strong>Equation</Copy>
              <Row wrap>
                {['Female', 'Male'].map((v) => (
                  <Pill key={v} label={v} active={equation === v} onPress={() => setEquation(v)} />
                ))}
              </Row>
              <Copy strong>Activity for estimate</Copy>
              <Row wrap>
                {['Inactive', 'Low active', 'Active', 'Very active'].map((v) => (
                  <Pill key={v} label={v} active={activity === v} onPress={() => setActivity(v)} />
                ))}
              </Row>
              <Action
                label="Fill in estimate"
                kind="ghost"
                disabled={!equation || !activity || task.busy}
                onPress={() =>
                  task.run(async () => {
                    const { kcal } = await api<{ kcal: number }>('/users/me/energy-estimate', {
                      equation: equation.toLowerCase(),
                      activity,
                    });
                    change('calorieTarget', String(kcal));
                  })
                }
              />
            </Card>
          ) : null}
          {field('calorieTarget', 'Daily calories (kcal)', true)}
          {Object.entries(macros).map(([k, label]) =>
            field(k, label + (k === 'sodium' ? ' (mg)' : ' (g)'), true),
          )}
        </>
      )}
      {task.feedback}
      <Action
        label={step === 2 ? 'Finish' : 'Save & next'}
        loading={task.busy}
        onPress={() => task.run(() => save())}
      />
      {onboarding ? (
        <Action
          label="Skip this step"
          disabled={task.busy}
          kind="link"
          onPress={() => task.run(() => save(true))}
        />
      ) : null}
    </Screen>
  );
}

async function exportData() {
  if (!(await isAvailableAsync())) throw new Error('Sharing is unavailable on this device.');
  const file = new File(Paths.cache, 'scanbite-export-' + Date.now() + '.json');
  try {
    const data = await api('/users/me/export');
    file.create();
    file.write(JSON.stringify(data, null, 2));
    await shareAsync(file.uri, {
      dialogTitle: 'Save your private ScanBite data',
      mimeType: 'application/json',
      UTI: 'public.json',
    });
  } finally {
    if (file.exists) file.delete();
  }
}
function Security({ back }: { back: () => void }) {
  const task = useAction(),
    bio = useAccount((s) => s.biometric);
  const [current, setCurrent] = useState(''),
    [password, setPassword] = useState(''),
    [remove, setRemove] = useState(false);
  const sessions = useQuery({
    queryKey: ['sessions'],
    queryFn: () =>
      api<{ id: string; createdAt: string; device: string; current: boolean }[]>(
        '/users/me/sessions',
      ),
  });
  return (
    <Screen title="Security & privacy" back={back}>
      <Card>
        <Title size={19}>Device unlock</Title>
        <Copy muted>
          Use your phone’s enrolled Face ID or fingerprint to access this session. A change in
          enrollment requires your password.
        </Copy>
        <Action
          kind="ghost"
          icon={Fingerprint}
          label={bio ? 'Disable biometrics' : 'Enable biometrics'}
          onPress={() => task.run(toggleBiometrics)}
        />
      </Card>
      <Card>
        <Title size={19}>Active sessions</Title>
        <Notice text={sessions.error?.message} />
        {sessions.data?.map((s) => (
          <Row key={s.id}>
            <View style={{ flex: 1 }}>
              <Copy strong>
                {s.device}
                {s.current ? ' · This device' : ''}
              </Copy>
              <Copy muted size={13}>
                {new Date(s.createdAt).toLocaleString()}
              </Copy>
            </View>
            {!s.current ? (
              <Action
                kind="link"
                label="Revoke"
                onPress={() =>
                  task.run(async () => {
                    await api('/users/me/sessions/' + s.id, undefined, 'DELETE');
                    await sessions.refetch();
                  })
                }
              />
            ) : null}
          </Row>
        ))}
        <Action
          label="Log out everywhere"
          kind="ghost"
          onPress={() =>
            task.run(async () => {
              await api('/auth/logout-all', {});
              await clearSession();
            })
          }
        />
      </Card>
      <Card>
        <Title size={19}>Personal data</Title>
        <Copy muted>
          Your export includes private health and account details. Save it somewhere secure.
        </Copy>
        <Action
          label="Export personal data"
          icon={Download}
          kind="ghost"
          onPress={() => task.run(exportData)}
        />
      </Card>
      <Card>
        <Title size={19}>{remove ? 'Delete account' : 'Change password'}</Title>
        <Field label="Current password" secureTextEntry value={current} onChangeText={setCurrent} />
        {remove ? (
          <>
            <Notice text="Deletion removes your profile, scans and diary permanently." />
            <Action
              kind="danger"
              label="Confirm deletion"
              disabled={!current}
              onPress={() =>
                Alert.alert('Delete your account permanently?', 'This cannot be undone.', [
                  { text: 'Cancel' },
                  {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: () =>
                      task.run(async () => {
                        await api('/users/me', { password: current }, 'DELETE');
                        await clearSession();
                      }),
                  },
                ])
              }
            />
          </>
        ) : (
          <>
            <Field
              label="New password"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />
            <Action
              label="Change & log out"
              disabled={!current || password.length < 8}
              onPress={() =>
                task.run(async () => {
                  await api(
                    '/users/me/password',
                    { currentPassword: current, newPassword: password },
                    'PATCH',
                  );
                  await clearSession();
                })
              }
            />
          </>
        )}
        <Action
          kind="link"
          label={remove ? 'Cancel' : 'Delete account'}
          onPress={() => setRemove(!remove)}
        />
      </Card>
      {task.feedback}
    </Screen>
  );
}
export function ProfileScreen({ user, back }: { user: User; back: () => void }) {
  const [section, setSection] = useState<'main' | 'edit' | 'security'>('main');
  const imperial = user.preferences.units?.toLowerCase() === 'imperial';
  const height = user.profile.height ? heightParts(user.profile.height) : null;
  const { preferences: pref, profile } = user,
    task = useAction();
  function settings(body: object) {
    void task.run(() => updateUser(body, true));
  }
  if (section === 'edit') return <Edit user={user} done={() => setSection('main')} />;
  if (section === 'security') return <Security back={() => setSection('main')} />;
  return (
    <Screen
      title="My Profile"
      back={back}
      extra={<CircleButton label="Edit profile" icon={Pencil} onPress={() => setSection('edit')} />}
    >
      <Row>
        <Avatar size={86} onPress={() => setSection('edit')} />
        <View style={{ flex: 1 }}>
          <Title>{user.fullName}</Title>
          <Copy muted>@{user.username}</Copy>
          <Copy muted size={13}>
            {user.email}
          </Copy>
        </View>
      </Row>
      <Verification user={user} />
      <Card>
        <Title size={20}>Personal details</Title>
        {Object.entries({
          Age: profile.age,
          Gender: profile.gender,
          [imperial ? 'Height' : 'Height (cm)']:
            imperial && height ? height.feet + ' ft ' + height.inches + ' in' : profile.height,
          [imperial ? 'Weight (lb)' : 'Weight (kg)']:
            imperial && profile.weight ? pounds(profile.weight) : profile.weight,
          [imperial ? 'Target (lb)' : 'Target (kg)']:
            imperial && profile.targetWeight ? pounds(profile.targetWeight) : profile.targetWeight,
          Activity: profile.activityLevel,
          Diet: pref.dietary.join(', '),
          Allergies: pref.allergies.join(', '),
          Goals: pref.goals.join(', '),
          'Daily kcal': pref.calorieTarget,
          'App language': appLanguage,
        }).map(([k, v]) => (
          <Row key={k}>
            <Copy muted style={{ flex: 1 }}>
              {k}
            </Copy>
            <Copy strong style={{ flex: 1.5, textAlign: 'right' }}>
              {v || '—'}
            </Copy>
          </Row>
        ))}
        <Action kind="ghost" label="Edit details & goals" onPress={() => setSection('edit')} />
      </Card>
      <Card>
        <Title size={20}>Preferences</Title>
        <Row wrap>
          {(['system', 'light', 'dark'] as const).map((theme) => (
            <Pill
              key={theme}
              label={theme[0].toUpperCase() + theme.slice(1)}
              active={(pref.theme ?? 'system') === theme}
              onPress={() => settings({ theme })}
            />
          ))}
        </Row>
        <Row wrap>
          {['Metric', 'Imperial'].map((units) => (
            <Pill
              key={units}
              label={units}
              active={(pref.units ?? 'Metric').toLowerCase() === units.toLowerCase()}
              onPress={() => settings({ units })}
            />
          ))}
        </Row>
        <ReportSettings user={user} />
        <Action
          label="Security & privacy"
          kind="ghost"
          icon={ShieldCheck}
          onPress={() => setSection('security')}
        />
      </Card>
      {task.feedback}
      <Action kind="green" label="Log out" icon={LogOut} onPress={() => task.run(logout)} />
    </Screen>
  );
}
