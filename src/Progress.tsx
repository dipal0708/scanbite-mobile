import { useState } from 'react';
import { Linking, Platform, View } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import Constants from 'expo-constants';
import { useQuery } from '@tanstack/react-query';
import {
  reportPeriods,
  periodLabels,
  progressPath,
  scoreGuide,
  targetGuide,
  reportSummary,
  intakeText,
  type HabitReport,
  type ReportInbox,
  type ReportPeriod,
  type ReportSchedule,
} from '@scanbite/contracts';
import { api, queries, updateUser, type Summary, type User } from './api';
import {
  Action,
  Card,
  Copy,
  Title,
  Row,
  Pill,
  Progress,
  Notice,
  Skeleton,
  usePalette,
  useAction,
  forest,
  lime,
} from './ui';

export function DailyIntake({ data, date }: { data: Summary; date?: string }) {
  if (!data.intake) return null;
  return (
    <Card>
      <Title size={20}>Sodium & sugars {date ?? 'today'}</Title>
      <Copy muted size={13}>
        Confirmed servings{data.estimated ? ' · ' + data.estimated + ' estimated' : ''}
      </Copy>
      {data.intake.map((row) => (
        <View key={row.key} style={{ gap: 6 }}>
          <Row wrap style={{ justifyContent: 'space-between' }}>
            <Copy strong>{row.name}</Copy>
            <Copy strong>{intakeText(row)}</Copy>
          </Row>
          {row.percent != null ? (
            <Progress percent={row.percent} fill={row.percent >= 100 ? '#ce792d' : '#58ac70'} />
          ) : null}
          <Copy muted size={13}>
            {row.message}
          </Copy>
          {row.source?.url ? (
            <Action
              kind="link"
              label={row.source.name}
              onPress={() => void Linking.openURL(row.source!.url)}
            />
          ) : row.source ? (
            <Copy muted size={12}>
              {row.source.name}
            </Copy>
          ) : null}
        </View>
      ))}
      {data.bmi != null ? (
        <Copy strong>
          BMI {data.bmi} kg/m² · Based on saved height and weight. Separate from daily limits.
        </Copy>
      ) : null}
    </Card>
  );
}

export function HabitProgress() {
  const [period, setPeriod] = useState<ReportPeriod>('weekly'),
    [help, setHelp] = useState(false);
  const path = progressPath(period),
    p = usePalette();
  const {
    data: r,
    error,
    refetch,
  } = useQuery({ queryKey: [path], queryFn: () => api<HabitReport>(path), refetchInterval: 60000 });
  return (
    <Card>
      <Title size={21}>My progress</Title>
      <Row wrap>
        {reportPeriods.map((v) => (
          <Pill
            key={v}
            label={periodLabels[v]}
            onPress={() => setPeriod(v)}
            active={period === v}
          />
        ))}
      </Row>
      {error ? (
        <>
          <Notice text={error.message} />
          <Action kind="link" label="Retry report" onPress={() => void refetch()} />
        </>
      ) : !r ? (
        <Skeleton />
      ) : (
        <>
          <Copy muted>
            {r.from} – {r.through}
          </Copy>
          <View style={{ backgroundColor: forest, borderRadius: 18, padding: 18, gap: 5 }}>
            <Copy strong style={{ color: 'white' }}>
              Habit score
            </Copy>
            <Title color={lime} size={32}>
              {r.score ?? '—'} / 100
            </Title>
            <Copy style={{ color: 'white' }}>
              {r.score == null
                ? 'Confirm a serving to start.'
                : r.change == null
                  ? 'No comparable prior period'
                  : (r.change > 0 ? '+' : '') + r.change + ' points vs previous period'}
            </Copy>
          </View>
          <Row wrap>
            {Object.entries({
              'Days logged': r.logged + '/' + r.days,
              'Best streak': r.streak + ' days',
              'Targets met': r.goalsChecked ? r.goalsMet + '/' + r.goalsChecked : '—',
              Scans: r.scans,
            }).map(([k, v]) => (
              <View key={k} style={{ width: '46%' }}>
                <Title size={20}>{v}</Title>
                <Copy muted size={13}>
                  {k}
                </Copy>
              </View>
            ))}
          </Row>
          {r.averageProductScore != null ? (
            <Copy muted>
              Average product score {r.averageProductScore}/100 from {r.scoredScans} scored scans.
            </Copy>
          ) : null}
          {r.unknown ? (
            <Copy muted>{r.unknown} target checks skipped due to incomplete labels.</Copy>
          ) : null}
          {r.estimated ? <Copy muted>Includes {r.estimated} estimated entries.</Copy> : null}
          {r.badges.length ? (
            <Row wrap>
              {r.badges.map((b) => (
                <View key={b} style={{ backgroundColor: p.tint, borderRadius: 18, padding: 9 }}>
                  <Copy strong size={13}>
                    {b}
                  </Copy>
                </View>
              ))}
            </Row>
          ) : null}
          <Action
            kind="link"
            label={help ? 'Hide score details' : 'How the score works'}
            onPress={() => setHelp(!help)}
          />
          {help ? (
            <Copy muted size={13}>
              {scoreGuide} {targetGuide}
            </Copy>
          ) : null}
        </>
      )}
    </Card>
  );
}

function useInbox(enabled = true) {
  return useQuery(
    {
      queryKey: ['progressInbox'],
      queryFn: () => api<ReportInbox>('/dashboard/reports'),
      enabled,
      refetchInterval: 60000,
    },
    queries,
  );
}

export function Inbox({ settings }: { settings: () => void }) {
  const { data, error } = useInbox();
  return (
    <Card>
      <Title size={20}>Progress notifications</Title>
      <Action label="Manage reports & verify email" kind="link" onPress={settings} />
      {error ? (
        <Notice text={error.message} />
      ) : !data ? (
        <Skeleton />
      ) : !data.reports.length ? (
        <Copy muted>New reports will appear here.</Copy>
      ) : (
        data.reports.map((r) => (
          <View style={{ gap: 6 }} key={r.period + r.through}>
            <Copy strong>
              {periodLabels[r.period]} ending {r.through}
            </Copy>
            <Copy>{reportSummary(r)}</Copy>
            {r.intake?.map((row) => (
              <Copy muted size={13} key={row.key}>
                {row.name} · {intakeText(row)}. {row.message}
              </Copy>
            ))}
            {r.badges.length ? <Copy muted>{r.badges.join(' · ')}</Copy> : null}
          </View>
        ))
      )}
    </Card>
  );
}

async function enablePush() {
  const projectId =
    Constants.easConfig?.projectId ??
    Constants.expoConfig?.extra?.eas?.projectId ??
    process.env.EXPO_PUBLIC_EAS_PROJECT_ID;
  if (!projectId)
    throw Error('Push is unavailable in this build. Reports are still in the dashboard bell.');
  const notifications = await import('expo-notifications');
  if (Platform.OS === 'android')
    await notifications.setNotificationChannelAsync('progress', {
      name: 'Progress reports',
      importance: notifications.AndroidImportance.DEFAULT,
    });
  const permission = await notifications.requestPermissionsAsync();
  if (!permission.granted)
    throw Error('Allow notifications in device settings to receive push alerts.');
  const { data: token } = await notifications.getExpoPushTokenAsync({ projectId });
  await api('/users/me/progress-device', { token });
}

export function ReportSettings({ user }: { user: User }) {
  const pref = user.preferences;
  const p = usePalette(),
    task = useAction();
  const local = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const schedule: ReportSchedule = pref.reportSchedule ?? {
    periods: ['weekly'],
    hour: 20,
    zone: local,
  };
  const enabled = !!pref.notifications && !!pref.reportSchedule;
  const inbox = useInbox(enabled);
  const push = !!inbox.data?.pushEnabled;
  function save(next?: ReportSchedule) {
    void task.run(() =>
      updateUser(
        next ? { notifications: true, reportSchedule: next } : { notifications: false },
        true,
      ),
    );
  }
  return (
    <>
      <Title size={18}>Progress notifications</Title>
      <Copy muted size={13}>
        Get a summary in the dashboard bell at the end of each selected period. Weeks end on Sunday.
      </Copy>
      <Action
        label={enabled ? 'Turn off reports' : 'Enable reports'}
        kind="ghost"
        disabled={task.busy}
        onPress={() => save(enabled ? undefined : schedule)}
      />
      {enabled ? (
        <>
          <Row wrap>
            {reportPeriods.map((v) => {
              const active = schedule.periods.includes(v);
              return (
                <Pill
                  key={v}
                  active={active}
                  label={v[0].toUpperCase() + v.slice(1)}
                  onPress={() => {
                    const periods = active
                      ? schedule.periods.filter((s) => s !== v)
                      : [...schedule.periods, v];
                    save(periods.length ? { ...schedule, periods } : undefined);
                  }}
                />
              );
            })}
          </Row>
          <Copy strong>Report time ({schedule.zone})</Copy>
          <Picker
            accessibilityLabel="Report time"
            style={{ color: p.text }}
            itemStyle={{ color: p.text }}
            dropdownIconColor={p.text}
            selectedValue={schedule.hour}
            onValueChange={(hour) => save({ ...schedule, hour })}
          >
            {Array.from({ length: 24 }, (_, i) => (
              <Picker.Item key={i} label={String(i).padStart(2, '0') + ':00'} value={i} />
            ))}
          </Picker>
          {schedule.zone !== local ? (
            <Action
              label={'Use ' + local + ' time'}
              kind="link"
              onPress={() => save({ ...schedule, zone: local })}
            />
          ) : null}
          <Copy muted size={13}>
            Push alerts on this device use Expo. The alert keeps your numbers private. Sign in again
            to re-enable after logout.
          </Copy>
          <Notice text={inbox.error?.message} />
          <Action
            label={push ? 'Disable push on this device' : 'Enable push on this device'}
            disabled={!inbox.data || task.busy}
            onPress={() =>
              task.run(async () => {
                if (push) await api('/users/me/progress-device', undefined, 'DELETE');
                else await enablePush();
                await inbox.refetch();
              })
            }
          />
        </>
      ) : null}
      {task.feedback}
    </>
  );
}
