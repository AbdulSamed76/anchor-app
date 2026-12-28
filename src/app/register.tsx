import React, { useState } from 'react';
import { Animated, Easing, Platform, Pressable, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AuthButton, AuthError, AuthField, AuthPrompt, AuthShell, GoogleButton, OrDivider, A } from '../components/AuthShell';
import { useApp } from '../lib/store';
import * as auth from '../lib/auth';
import { F } from '../lib/theme';

export default function Register() {
  const { setAccount } = useApp();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const fromLogin = from === 'login';
  const [user, setUser] = useState('');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [fade] = useState(() => new Animated.Value(1));
  // Demo mode: this phone already has an account. Offer to log in to it, or to start a new one in its place.
  const [taken, setTaken] = useState<auth.Account | null>(null);

  const finish = async (r: auth.AuthResult) => {
    if (!r.ok) {
      if (r.error === auth.PHONE_HAS_ACCOUNT) { setTaken(await auth.demoAccount()); return; }
      setErr(r.error); return;
    }
    if (r.needsConfirm) { setErr('Check your inbox and tap the link to confirm your email, then log in.'); return; }
    await setAccount(r.account);
    router.replace('/about');
  };
  const submit = async (replace = false) => {
    setErr('');
    const u = user.trim();
    if (!/^[A-Za-z0-9_.]{3,20}$/.test(u)) return setErr('Username: 3–20 letters, numbers, dots or underscores. Don’t use your real name.');
    if (!auth.validEmail(email)) return setErr('Please enter a valid email address.');
    const p = auth.passwordProblem(pw); if (p) return setErr(p);
    setBusy(true); try { await finish(await auth.signUp(email, pw, u, replace)); } finally { setBusy(false); }
  };
  // Sign up → Log in is a 0.2s dissolve in the Figma prototype: fade this page out to show Log in underneath.
  const toLogin = () => {
    if (!fromLogin || !router.canGoBack()) return router.replace('/login');
    Animated.timing(fade, { toValue: 0, duration: 200, easing: Easing.inOut(Easing.ease), useNativeDriver: Platform.OS !== 'web' }).start(() => router.back());
  };

  return (
    <AuthShell title="Create account" sub="Enter your details to create an account." intro={fromLogin ? 'fromTop' : 'none'} fade={fade}
      fields={
        <View style={{ gap: 23, marginTop: 13 }}>
          <AuthField icon="user" value={user} onChangeText={setUser} placeholder="Username" autoCapitalize="none" autoCorrect={false} accessibilityLabel="Username, not your real name" />
          <AuthField icon="mail" value={email} onChangeText={setEmail} placeholder="Email" autoCapitalize="none" autoCorrect={false} keyboardType="email-address" textContentType="emailAddress" accessibilityLabel="Email" />
          <AuthField icon="lock" value={pw} onChangeText={setPw} placeholder="Password" secureTextEntry={!show} textContentType="newPassword" accessibilityLabel="Password, at least 8 characters with a number"
            right={show ? 'eye' : 'eyeOff'} onRight={() => setShow(!show)} rightLabel={show ? 'Hide password' : 'Show password'} onSubmitEditing={() => submit()} />
        </View>
      }>
      <Text style={{ fontFamily: F.regular, fontSize: 13, color: A.mute, textAlign: 'center' }}>Your email is only used to log in. It is never shown to friends or counsellors.</Text>
      <AuthError text={err} />
      {taken && (
        <View accessibilityLiveRegion="polite" style={{ backgroundColor: '#FFFFFF', borderRadius: 18, borderWidth: 1, borderColor: A.forest + '33', padding: 16, gap: 10 }}>
          <Text style={{ fontFamily: F.semi, fontSize: 15, color: A.forest }}>This phone already has an account</Text>
          <Text style={{ fontFamily: F.regular, fontSize: 15, color: A.forest }}>Username: <Text style={{ fontFamily: F.bold }}>{taken.username}</Text>{'\n'}Email: <Text style={{ fontFamily: F.bold }}>{auth.maskEmail(taken.email)}</Text></Text>
          <Text style={{ fontFamily: F.regular, fontSize: 13, color: A.mute }}>Log in to it (use “Forgot password?” there if you need a new password), or make this new account instead. The old login is then removed from this phone.</Text>
          <AuthButton title="Log in to that account" onPress={() => router.replace('/login')} />
          <Pressable accessibilityRole="button" onPress={() => { setTaken(null); submit(true); }} style={{ alignSelf: 'center', paddingVertical: 4 }} hitSlop={8}>
            <Text style={{ fontFamily: F.semi, fontSize: 15, color: A.forest, textDecorationLine: 'underline' }}>Make this new account instead</Text>
          </Pressable>
        </View>
      )}
      <AuthButton title="Sign up" onPress={() => submit()} busy={busy} />
      <OrDivider />
      <GoogleButton title="Sign up with Google" onPress={async () => { setErr(''); await finish(await auth.signInWithGoogle()); }} />
      <AuthPrompt q="Already have an account?" action="Log in" onPress={toLogin} />
    </AuthShell>
  );
}
