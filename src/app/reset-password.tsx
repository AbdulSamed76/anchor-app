import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AuthButton, AuthError, AuthField, AuthShell, A } from '../components/AuthShell';
import { Loader } from '../components/Loader';
import { useApp } from '../lib/store';
import * as auth from '../lib/auth';
import { F } from '../lib/theme';

// Opened by the link in the "Reset your password" email (anchor://reset-password?code=...).
export default function ResetPassword() {
  const { setAccount } = useApp();
  const p = useLocalSearchParams<{ code?: string; error?: string; error_description?: string }>();
  const [phase, setPhase] = useState<'checking' | 'ready' | 'bad'>(p.code ? 'checking' : 'bad');
  const [err, setErr] = useState(p.code ? '' : p.error_description?.replace(/\+/g, ' ') || 'This reset link has expired or was already used. Ask for a new one from “Forgot password?”.');
  const [pw, setPw] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!p.code) return;
    let gone = false;
    auth.openResetLink(p.code).then(e => {
      if (gone) return;
      if (e) { setErr(e); setPhase('bad'); } else setPhase('ready');
    });
    return () => { gone = true; };
  }, [p.code]);

  const save = async () => {
    setErr('');
    const problem = auth.passwordProblem(pw); if (problem) return setErr(problem);
    setBusy(true);
    try {
      const r = await auth.setNewPassword(pw);
      if (!r.ok) return setErr(r.error);
      await setAccount(r.account);
      router.replace('/');
    } finally { setBusy(false); }
  };

  return (
    <AuthShell title="New password" sub={phase === 'ready' ? 'Choose a new password for your Anchor account.' : phase === 'checking' ? 'Checking your reset link…' : 'This link didn’t work.'} intro="none"
      fields={phase === 'ready' ? (
        <View style={{ marginTop: 13 }}>
          <AuthField icon="lock" value={pw} onChangeText={setPw} placeholder="New password" secureTextEntry={!show} textContentType="newPassword" accessibilityLabel="New password, at least 8 characters with a number"
            right={show ? 'eye' : 'eyeOff'} onRight={() => setShow(!show)} rightLabel={show ? 'Hide password' : 'Show password'} onSubmitEditing={save} />
        </View>
      ) : null}>
      {phase === 'checking' && <Loader label="Checking your link…" style={{ marginVertical: 20 }} />}
      <AuthError text={err} />
      {phase === 'ready' && <AuthButton title="Save and log in" onPress={save} busy={busy} />}
      {phase === 'bad' && (
        <Pressable accessibilityRole="button" onPress={() => router.replace('/login')} style={{ alignSelf: 'center' }} hitSlop={8}>
          <Text style={{ fontFamily: F.medium, fontSize: 15, color: A.forest, textDecorationLine: 'underline' }}>Back to log in</Text>
        </Pressable>
      )}
    </AuthShell>
  );
}
