import React, { useEffect } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router, type ErrorBoundaryProps } from 'expo-router';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts, Outfit_400Regular, Outfit_500Medium, Outfit_600SemiBold, Outfit_700Bold } from '@expo-google-fonts/outfit';
import { AmiriQuran_400Regular } from '@expo-google-fonts/amiri-quran';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider, useApp } from '../lib/store';
import { useTheme } from '../lib/theme';
import { SplashGate } from '../components/Splash';
import { initNotifications } from '../lib/notify';
import { LoadingScreen } from '../components/Loader';
import { UpdateBar } from '../components/UpdateBar';
import { reportProblem, watchCrashes } from '../lib/report';

SplashScreen.preventAutoHideAsync().catch(() => {});
initNotifications();
watchCrashes();

function Root() {
  const { ready } = useApp();
  const { c, isDark } = useTheme();
  const [fontsLoaded, fontError] = useFonts({ Outfit_400Regular, Outfit_500Medium, Outfit_600SemiBold, Outfit_700Bold, AmiriQuran_400Regular });
  const done = ready && (fontsLoaded || !!fontError);
  useEffect(() => { if (done) SplashScreen.hideAsync().catch(() => {}); }, [done]);
  if (!done) return <LoadingScreen />;
  return (
    <SplashGate>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg }, animation: 'ios_from_right' }}>
        <Stack.Screen name="(app)" />
        <Stack.Screen name="welcome" options={{ animation: 'fade' }} />
        {/* Log in and Sign up draw their own Figma transitions over the screen below. */}
        <Stack.Screen name="login" options={{ presentation: 'transparentModal', animation: 'none', contentStyle: { backgroundColor: 'transparent' } }} />
        <Stack.Screen name="register" options={{ presentation: 'transparentModal', animation: 'none', contentStyle: { backgroundColor: 'transparent' } }} />
        <Stack.Screen name="about" />
      </Stack>
      <UpdateBar />
    </SplashGate>
  );
}

export default function Layout() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <Root />
      </AppProvider>
    </SafeAreaProvider>
  );
}

/** Any screen that crashes lands here instead of a white page: a calm message, Try again, and a report. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => { reportProblem('screen', error); }, [error]);
  return (
    <View style={{ flex: 1, backgroundColor: '#F4FAF5', alignItems: 'center', justifyContent: 'center', padding: 30, gap: 14 }}>
      <Text style={{ fontSize: 22, fontWeight: '700', color: '#022F09', textAlign: 'center' }}>Something went wrong</Text>
      <Text style={{ fontSize: 15, color: '#445240', textAlign: 'center', lineHeight: 21 }}>
        This page hit a problem. Your progress is safe on your phone. A note has been sent to the Anchor team.
      </Text>
      <ScrollView style={{ maxHeight: 90, alignSelf: 'stretch' }}><Text selectable style={{ fontSize: 12, color: '#537552', textAlign: 'center' }}>{error.message}</Text></ScrollView>
      <Pressable accessibilityRole="button" onPress={retry} style={{ backgroundColor: '#022F09', borderRadius: 17, paddingHorizontal: 30, paddingVertical: 15 }}>
        <Text style={{ fontSize: 16, fontWeight: '600', color: '#FFFFFF' }}>Try again</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={() => { try { router.replace('/'); } catch { retry(); } }} hitSlop={8}>
        <Text style={{ fontSize: 15, color: '#022F09', textDecorationLine: 'underline' }}>Go to Home</Text>
      </Pressable>
    </View>
  );
}
