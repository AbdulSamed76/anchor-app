import React, { useEffect, useRef, useState } from 'react';
import { BackHandler, Linking, Platform, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView as RawWebView, type WebViewNavigation, type WebViewProps } from 'react-native-webview';

import { Btn, Note, RoundBtn, T, goBack } from '../../components/ui';
import { allowedInReader, hostOf, readerUrl } from '../../lib/readerSites';
import { useTheme } from '../../lib/theme';
import { Loader } from '../../components/Loader';
import { useNet } from '../../lib/net';

// react-native-webview 14 declares WebView<P = undefined>, which makes its props 'never' under strict TS.
type WebHandle = { goBack(): void; injectJavaScript(js: string): void };
const WebView = RawWebView as unknown as React.ComponentType<WebViewProps & { ref?: React.Ref<WebHandle> }>;

/** Reads a book's page inside Anchor. Only the book sites in READER_SITES can load here. */
export default function Reader() {
  const { c } = useTheme();
  const { url, title } = useLocalSearchParams<{ url: string; title?: string }>();
  const web = useRef<WebHandle>(null);
  const net = useNet();
  const [opened, setOpened] = useState(false);
  const [canBack, setCanBack] = useState(false);
  const [progress, setProgress] = useState(0);
  const [blocked, setBlocked] = useState<string | null>(null);
  const start = url && allowedInReader(url) ? readerUrl(url) : null;

  // Android's back button goes back a page in the book before it leaves the reader.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (canBack) { web.current?.goBack(); return true; }
      return false;
    });
    return () => sub.remove();
  }, [canBack]);

  // On the web a page can't be framed reliably, so the link opens in a new tab instead.
  useEffect(() => {
    if (Platform.OS === 'web' && start) { Linking.openURL(start); goBack('/stories'); }
  }, [start]);

  const guard = (req: WebViewNavigation) => {
    if (allowedInReader(req.url)) {
      if (/\.pdf($|\?)/i.test(req.url) && !req.url.includes('docs.google.com')) {
        web.current?.injectJavaScript(`window.location.href = ${JSON.stringify(readerUrl(req.url))}; true;`);
        return false;
      }
      setBlocked(null);
      return true;
    }
    setBlocked(hostOf(req.url) || 'that page');
    return false;
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10 }}>
        <RoundBtn icon="x" label="Close the book" onPress={() => goBack('/stories')} size={44} />
        <View style={{ flex: 1 }}>
          <T v="b" numberOfLines={1}>{title ?? 'Book'}</T>
          {!!start && <T v="small" numberOfLines={1}>{hostOf(start)}</T>}
        </View>
        {canBack && <RoundBtn icon="back" label="Previous page" onPress={() => web.current?.goBack()} size={44} />}
      </View>
      {progress < 1 && <View style={{ height: 3, backgroundColor: c.line }}><View style={{ height: 3, width: `${Math.max(5, progress * 100)}%`, backgroundColor: c.mid }} /></View>}
      {!!blocked && (
        <View style={{ paddingHorizontal: 16, paddingVertical: 8 }}>
          <Note icon="shield">To keep you safe, the reader only opens the book sites. {blocked} was not opened.</Note>
        </View>
      )}
      {start && Platform.OS !== 'web' && !net ? (
        <View style={{ flex: 1, padding: 24, gap: 14, justifyContent: 'center' }}>
          <Note icon="cloud">Books open from the publisher’s website, so they need the internet. You’re offline right now. Stories, novels and the Qur’an still work without it.</Note>
          <Btn kind="soft" title="Back to stories" onPress={() => router.replace('/stories')} />
        </View>
      ) : start && Platform.OS !== 'web' ? (
        <View style={{ flex: 1 }}>
        <WebView
          ref={web}
          source={{ uri: start }}
          style={{ flex: 1 }}
          onShouldStartLoadWithRequest={guard}
          onNavigationStateChange={n => setCanBack(n.canGoBack)}
          onLoadProgress={e => setProgress(e.nativeEvent.progress)}
          setSupportMultipleWindows={false}
          allowsBackForwardNavigationGestures
          originWhitelist={['https://*', 'about:*']}
          onLoadEnd={() => setOpened(true)}
        />
        {!opened && (
          <View pointerEvents="none" style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: c.bg }}>
            <Loader label="Opening the book…" />
          </View>
        )}
        </View>
      ) : (
        <View style={{ flex: 1, padding: 24, gap: 14, justifyContent: 'center' }}>
          <T center>{start ? 'Opening the book…' : 'This book link can’t be opened in the reader.'}</T>
          <Btn kind="soft" title="Back to books" onPress={() => router.replace('/stories')} />
        </View>
      )}
    </SafeAreaView>
  );
}
