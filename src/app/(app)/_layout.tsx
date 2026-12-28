import React from 'react';
import { Redirect, Stack } from 'expo-router';
import { useApp } from '../../lib/store';
import { useTheme } from '../../lib/theme';
import { CelebrateProvider } from '../../components/fun/Stars';
import { NotifyBridge } from '../../components/NotifyBridge';
import { CloudSync } from '../../components/CloudSync';

/** Everything in this group needs a signed-in account with a finished profile. */
export default function AppLayout() {
  const { state, loggedIn } = useApp();
  const { c } = useTheme();
  if (!loggedIn) return <Redirect href="/welcome" />;
  if (!state) return <Redirect href="/about" />;
  return (
    <CelebrateProvider>
      <NotifyBridge />
      <CloudSync />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg }, animation: 'ios_from_right' }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="help" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="slip" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="protect" options={{ animation: 'fade', gestureEnabled: false }} />
      </Stack>
    </CelebrateProvider>
  );
}
