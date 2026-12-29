import { useState } from 'react';
import { Alert, Image, View, Pressable, Platform } from 'react-native';
import { Check, ScanFace, Fingerprint, ArrowRight } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { api, login, unlock, useAccount } from './api';
import { useCooldown } from '../contracts/use-cooldown';
import {
  Action,
  Copy,
  Field,
  Logo,
  Notice,
  Row,
  Screen,
  Title,
  forest,
  lime,
  useAction,
  usePalette,
} from './ui';

const modes = {
  login: 'Welcome back',
  register: 'Create your account',
  forgot: 'Forgot password?',
  reset: 'Reset password',
  verify: 'Verify your email',
};
type Mode = keyof typeof modes;
const fields = {
  fullName: 'Full name',
  username: 'Username',
  identifier: 'Username or email',
  email: 'Email',
  token: 'Code from email',
  password: 'Password',
  confirm: 'Confirm password',
};
type Entry = Record<keyof typeof fields, string> & { terms: boolean };
function schema(mode: Mode) {
  const text = z.string(),
    required = text.trim().min(1, 'Required');
  const register = mode === 'register',
    newPass = register || mode === 'reset';
  return z
    .object({
      fullName: register ? required.max(100) : text,
      username: register
        ? text
            .trim()
            .regex(/^[\w.-]{3,32}$/, 'Use 3–32 letters, digits, dots, underscores or hyphens')
        : text,
      identifier: mode === 'login' ? required : text,
      email: register || mode === 'forgot' ? text.trim().email('Enter a valid email') : text,
      password: newPass
        ? text.min(8, 'Use at least 8 characters').max(128)
        : mode === 'login'
          ? text.min(1, 'Enter your password')
          : text,
      token: mode === 'verify' || mode === 'reset' ? required : text,
      confirm: text,
      terms: z.boolean().refine((v) => !register || v, 'Review and accept the terms to continue'),
    })
    .refine((v) => !newPass || v.password === v.confirm, {
      path: ['confirm'],
      message: 'Passwords do not match',
    });
}
const visible: Record<Mode, (keyof typeof fields)[]> = {
  login: ['identifier', 'password'],
  register: ['fullName', 'username', 'email', 'password', 'confirm'],
  forgot: ['email'],
  reset: ['token', 'password', 'confirm'],
  verify: ['token'],
};
export function Auth() {
  const [resetEmail, setResetEmail] = useState('');
  const { seconds, start } = useCooldown();
  const [mode, setMode] = useState<Mode>('login'),
    [hint, setHint] = useState('');
  const p = usePalette(),
    { warning, biometric } = useAccount(),
    task = useAction();
  const { control, handleSubmit, reset } = useForm<Entry>({
    resolver: zodResolver(schema(mode)),
    defaultValues: {
      identifier: '',
      fullName: '',
      username: '',
      password: '',
      confirm: '',
      email: '',
      terms: false,
      token: '',
    },
  });
  function change(next: Mode, note = '') {
    reset();
    setMode(next);
    setHint(note);
    task.setError('');
    useAccount.setState({ warning: '' });
  }
  const submit = handleSubmit(({ identifier, email, fullName, username, password, terms, token }) =>
    task.run(async () => {
      if (mode === 'register')
        await login('/auth/register', { fullName, username, email, password, terms });
      else if (mode === 'login') await login('/auth/login', { identifier, password });
      else if (mode === 'forgot') {
        await api('/auth/forgot-password', { email });
        setResetEmail(email);
        start();
        change('reset', 'If an account exists, a reset code has been sent to your email.');
      } else {
        await api(
          mode === 'verify' ? '/auth/verify-email' : '/auth/reset-password',
          mode === 'verify' ? { token } : { token, password },
        );
        change(
          'login',
          mode === 'verify'
            ? 'Email verified. Sign in to continue.'
            : 'Password updated. Sign in with your new password.',
        );
      }
    }),
  );
  const signin = mode === 'login';
  return (
    <Screen key={mode} padding={0}>
      {signin ? (
        <View
          style={{
            height: 225,
            backgroundColor: forest,
            overflow: 'hidden',
            borderBottomLeftRadius: 40,
            borderBottomRightRadius: 40,
          }}
        >
          <Image
            source={require('../assets/food.jpg')}
            style={{ position: 'absolute', width: '100%', height: '100%' }}
          />
          <LinearGradient
            colors={['#092F20C9', '#092F2000']}
            style={{ padding: 21, height: '80%' }}
          >
            <Row>
              <Logo />
              <Title color="white" size={29}>
                ScanBite
              </Title>
            </Row>
          </LinearGradient>
        </View>
      ) : null}
      <View style={{ gap: 14, paddingHorizontal: 24, paddingTop: signin ? 2 : 24 }}>
        {!signin ? (
          <Row>
            <Logo />
            <Title>ScanBite</Title>
          </Row>
        ) : null}
        <Title size={33}>{modes[mode]}</Title>
        {signin ? <Copy muted>Scan a label, check the facts and find a better bite.</Copy> : null}
        {hint ? <Copy strong>{hint}</Copy> : null}
        {mode === 'reset' ? (
          <Copy muted>
            Check your spam folder too. Codes expire after 15 minutes. Resetting signs you out on
            all devices and removes passkeys.
          </Copy>
        ) : null}
        {mode === 'reset' && resetEmail ? (
          <Action
            kind="link"
            label={seconds ? 'Resend in ' + seconds + 's' : 'Resend reset code'}
            disabled={task.busy || seconds > 0}
            onPress={() =>
              task.run(async () => {
                await api('/auth/forgot-password', { email: resetEmail });
                start();
              }, 'If the account exists, check your inbox for a new code.')
            }
          />
        ) : null}
        <Notice text={warning} />
        {visible[mode].map((name) => (
          <Controller
            key={name}
            name={name}
            control={control}
            render={({ field, fieldState }) => (
              <Field
                label={fields[name]}
                error={fieldState.error?.message}
                value={field.value}
                onChangeText={field.onChange}
                autoCorrect={false}
                secureTextEntry={name === 'password' || name === 'confirm'}
                autoCapitalize={name === 'fullName' ? 'words' : 'none'}
                keyboardType={name === 'email' ? 'email-address' : 'default'}
                autoComplete={
                  name === 'password'
                    ? signin
                      ? 'password'
                      : 'new-password'
                    : name === 'identifier'
                      ? 'username'
                      : name === 'email'
                        ? 'email'
                        : 'off'
                }
              />
            )}
          />
        ))}
        {mode === 'register' ? (
          <>
            <Controller
              control={control}
              name="terms"
              render={({ field, fieldState }) => (
                <>
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: field.value }}
                    onPress={() => field.onChange(!field.value)}
                  >
                    <Row>
                      <View
                        style={{
                          height: 24,
                          width: 24,
                          borderWidth: 1,
                          borderRadius: 7,
                          borderColor: p.line,
                          backgroundColor: field.value ? lime : p.paper,
                        }}
                      >
                        {field.value ? <Check color={forest} size={21} /> : null}
                      </View>
                      <Copy style={{ flex: 1 }}>I agree to the terms and privacy notice.</Copy>
                    </Row>
                  </Pressable>
                  <Notice text={fieldState.error?.message} />
                </>
              )}
            />
            <Action
              label="Read terms & privacy"
              kind="link"
              onPress={() =>
                Alert.alert(
                  'Terms & privacy',
                  'Use ScanBite for personal tracking. Check labels and portions yourself. Estimates and suggestions cannot guarantee allergen safety. Your account, profile, reviewed scans and diary are stored on the server. Label photos stay on this device. If you choose photo estimates, the photo is sent to the server and Gemini. You can export your information or delete your account in My Profile.',
                )
              }
            />
          </>
        ) : null}
        {signin ? (
          <Action
            label="Forgot password?"
            kind="link"
            style={{ alignSelf: 'flex-end', marginTop: -10 }}
            onPress={() => change('forgot')}
          />
        ) : null}
        {task.feedback}
        <Action
          label={signin ? 'Log in' : mode === 'forgot' ? 'Send reset code' : modes[mode]}
          icon={ArrowRight}
          loading={task.busy}
          onPress={submit}
        />
        {signin && biometric ? (
          <Action
            kind="ghost"
            label={
              Platform.OS === 'ios' ? 'Unlock with Face ID or Touch ID' : 'Unlock with biometrics'
            }
            icon={Platform.OS === 'ios' ? ScanFace : Fingerprint}
            disabled={task.busy}
            onPress={() => task.run(unlock)}
          />
        ) : null}
        <Action
          kind="link"
          label={signin ? 'New here? Create an account' : 'Back to login'}
          disabled={task.busy}
          onPress={() => change(signin ? 'register' : 'login')}
        />
        {signin ? (
          <>
            <Row style={{ justifyContent: 'space-between' }}>
              <Action kind="link" label="Verify email" onPress={() => change('verify')} />
              <Action
                kind="link"
                label="Scan as guest"
                onPress={() => useAccount.setState({ guest: true })}
                disabled={task.busy}
              />
            </Row>
          </>
        ) : null}
        {mode === 'forgot' ? (
          <Action kind="link" label="I have a reset code" onPress={() => change('reset')} />
        ) : null}
      </View>
    </Screen>
  );
}
