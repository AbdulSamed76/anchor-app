import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AuthButton, AuthError, AuthField, AuthPrompt, AuthShell, GoogleButton, OrDivider, A } from '../components/AuthShell';
import { useApp } from '../lib/store';
import * as auth from '../lib/auth';
import { F } from '../lib/theme';

export default function Login() {
  const { setAccount } = useApp();
  const { intro } = useLocalSearchParams<{ intro?: string }>();
  const [id, setId] = useState('');
  const [pw, setPw] = useState('');
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  // Demo mode "forgot": the account saved on this phone, and a new password for it.
  const [saved, setSaved] = useState<auth.Account | null | undefined>(undefined);
  const [npw, setNpw] = useState('');
  // Online "forgot": 'ask' = type the email; 'sent' = the email with the link is on its way.
  const [reset, setReset] = useState<null | 'ask' | 'sent'>(null);
  const [mail, setMail] = useState('');

  const finish = async (r: auth.AuthResult) => {
    if (!r.ok) { setErr(r.error); return; }
    await setAccount(r.account);
    router.replace('/');
  };
  const submit = async () => {
    setErr('');
    if (!id.trim() || !pw) return setErr('Enter your username or email and your password.');
    setBusy(true); try { await finish(await auth.signIn(id, pw)); } finally { setBusy(false); }
  };
  const forgot = async () => {
    setErr('');
    if (!auth.ONLINE) { setSaved(await auth.demoAccount()); return; }
    setMail(auth.validEmail(id) ? id.trim() : ''); setReset('ask');
  };
  const sendLink = async () => {
    setErr('');
    if (!auth.validEmail(mail)) return setErr('Type the email you signed up with.');
    setBusy(true);
    try {
      const e = await auth.sendResetLink(mail);
      if (e) setErr(e); else setReset('sent');
    } finally { setBusy(false); }
  };
  const closeReset = () => { setReset(null); setErr(''); };
  const setNew = async () => {
    setErr('');
    const p = auth.passwordProblem(npw); if (p) return setErr(p);
    setBusy(true); try { await finish(await auth.demoSetPassword(npw)); } finally { setBusy(false); }
  };

  return (
    <AuthShell title="Log in" sub="Enter your details to access your account." intro={intro === '1' ? 'rise' : 'none'}
      fields={
        <View style={{ gap: 23, marginTop: 13 }}>
          <AuthField icon="user" value={id} onChangeText={setId} placeholder="Username or Email" autoCapitalize="none" autoCorrect={false} keyboardType="email-address" textContentType="username" accessibilityLabel="Username or email" />
          <AuthField icon="lock" value={pw} onChangeText={setPw} placeholder="Password" secureTextEntry={!show} textContentType="password" accessibilityLabel="Password"
            right={show ? 'eye' : 'eyeOff'} onRight={() => setShow(!show)} rightLabel={show ? 'Hide password' : 'Show password'} onSubmitEditing={submit} />
        </View>
      }>
      <Pressable accessibilityRole="button" onPress={forgot} style={{ alignSelf: 'flex-end' }} hitSlop={8}>
        <Text style={{ fontFamily: F.medium, fontSize: 15, color: A.forest, textDecorationLine: 'underline' }}>Forgot password?</Text>
      </Pressable>

      {saved !== undefined && (
        <View accessibilityLiveRegion="polite" style={{ backgroundColor: '#FFFFFF', borderRadius: 18, borderWidth: 1, borderColor: A.forest + '33', padding: 16, gap: 12 }}>
          {saved ? (
            <>
              <View style={{ gap: 4 }}>
                <Text style={{ fontFamily: F.semi, fontSize: 15, color: A.forest }}>The account on this phone</Text>
                <Text style={{ fontFamily: F.regular, fontSize: 15, color: A.forest }}>Username: <Text style={{ fontFamily: F.bold }}>{saved.username}</Text></Text>
                <Text style={{ fontFamily: F.regular, fontSize: 15, color: A.forest }}>Email: <Text style={{ fontFamily: F.bold }}>{auth.maskEmail(saved.email)}</Text></Text>
              </View>
              <Text style={{ fontFamily: F.regular, fontSize: 13, color: A.mute }}>Choose a new password. Your progress stays as it is.</Text>
              <AuthField icon="lock" value={npw} onChangeText={setNpw} placeholder="New password" secureTextEntry={!show} textContentType="newPassword" accessibilityLabel="New password, at least 8 characters with a number"
                right={show ? 'eye' : 'eyeOff'} onRight={() => setShow(!show)} rightLabel={show ? 'Hide password' : 'Show password'} onSubmitEditing={setNew} />
              <AuthButton title="Set password and log in" onPress={setNew} busy={busy} />
              <Pressable accessibilityRole="button" onPress={() => { setSaved(undefined); setNpw(''); setErr(''); }} style={{ alignSelf: 'center' }} hitSlop={8}>
                <Text style={{ fontFamily: F.medium, fontSize: 14, color: A.mute, textDecorationLine: 'underline' }}>Cancel</Text>
              </Pressable>
            </>
          ) : (
            <Text style={{ fontFamily: F.regular, fontSize: 15, color: A.forest }}>There is no account on this phone yet. Tap “Sign up” below to make one.</Text>
          )}
        </View>
      )}

      {reset && (
        <View accessibilityLiveRegion="polite" style={{ backgroundColor: '#FFFFFF', borderRadius: 18, borderWidth: 1, borderColor: A.forest + '33', padding: 16, gap: 12 }}>
          <Text style={{ fontFamily: F.semi, fontSize: 16, color: A.forest }}>{reset === 'ask' ? 'Reset your password' : 'Check your email'}</Text>
          {reset === 'ask' ? <>
            <Text style={{ fontFamily: F.regular, fontSize: 13, color: A.mute }}>We’ll email you a link. Open it on this phone and Anchor will let you choose a new password.</Text>
            <AuthField icon="mail" value={mail} onChangeText={setMail} placeholder="Your email" autoCapitalize="none" autoCorrect={false} keyboardType="email-address" textContentType="emailAddress" accessibilityLabel="Your email" onSubmitEditing={sendLink} />
            <AuthButton title="Email me a reset link" onPress={sendLink} busy={busy} />
          </> : <>
            <Text style={{ fontFamily: F.regular, fontSize: 14, color: A.forest, lineHeight: 20 }}>If {mail.trim()} has an Anchor account, an email called “Reset your password” is on its way. It can take a few minutes; check spam too.</Text>
            <Text style={{ fontFamily: F.regular, fontSize: 13, color: A.mute, lineHeight: 19 }}>Open it on this phone and tap the link. If your phone asks, choose to open it with Anchor.</Text>
            <Pressable accessibilityRole="button" onPress={sendLink} style={{ alignSelf: 'center' }} hitSlop={8}>
              <Text style={{ fontFamily: F.medium, fontSize: 14, color: A.forest, textDecorationLine: 'underline' }}>Send it again</Text>
            </Pressable>
          </>}
          <Pressable accessibilityRole="button" onPress={closeReset} style={{ alignSelf: 'center' }} hitSlop={8}>
            <Text style={{ fontFamily: F.medium, fontSize: 14, color: A.mute, textDecorationLine: 'underline' }}>Cancel</Text>
          </Pressable>
        </View>
      )}

      <AuthError text={err} />
      {saved === undefined && !reset && <>
        <View style={{ height: 8 }} />
        <AuthButton title="Log in" onPress={submit} busy={busy} />
        <OrDivider />
        <GoogleButton title="Log in with Google" onPress={async () => { setErr(''); await finish(await auth.signInWithGoogle()); }} />
      </>}
      <AuthPrompt q="Don’t have an account?" action="Sign up" onPress={() => router.push({ pathname: '/register', params: { from: 'login' } })} />
      {!auth.ONLINE && <Text style={{ fontFamily: F.regular, fontSize: 12, color: A.mute, textAlign: 'center' }}>Demo mode: your account is kept on this phone only.</Text>}
    </AuthShell>
  );
}
