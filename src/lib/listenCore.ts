// Turns speech into text for Sabr the camel. Shared by listen.ts (Android/iOS) and listen.web.ts.
// On Android this uses the phone's speech service (usually Google's). Only the text it returns is
// sent on to Sabr; the audio itself is not kept by Anchor.
import type { ExpoSpeechRecognitionModule, ExpoSpeechRecognitionErrorCode } from 'expo-speech-recognition';

export type SpeechModule = typeof ExpoSpeechRecognitionModule;
export type ListenHandlers = {
  onPartial: (text: string) => void;
  onFinal: (text: string) => void;
  onError: (code: ExpoSpeechRecognitionErrorCode | 'not-allowed' | 'unavailable') => void;
  onEnd: () => void;
};

export function makeListener(mod: SpeechModule | null) {
  let subs: { remove: () => void }[] = [];
  const clear = () => { subs.forEach(s => s.remove()); subs = []; };
  let triedFallback = false;

  const start = (lang: string) => {
    mod?.start({
      lang,
      interimResults: true, // show words as they're heard
      continuous: false, // stop by itself when you stop talking
      addsPunctuation: true,
    });
  };

  return {
    available: (): boolean => {
      try { return !!mod && mod.isRecognitionAvailable(); } catch { return false; }
    },

    async listen(h: ListenHandlers): Promise<boolean> {
      if (!mod) { h.onError('unavailable'); return false; }
      const perm = await mod.requestPermissionsAsync();
      if (!perm.granted) { h.onError('not-allowed'); return false; }
      clear();
      triedFallback = false;
      subs.push(mod.addListener('result', e => {
        const text = e.results[0]?.transcript?.trim() ?? '';
        if (e.isFinal) h.onFinal(text); else h.onPartial(text);
      }));
      let skipEnd = 0;
      subs.push(mod.addListener('error', e => {
        // Ghana English first; if this phone doesn't have it, fall back to US English once.
        if (e.error === 'language-not-supported' && !triedFallback) {
          triedFallback = true;
          skipEnd += 1; // the failed attempt still sends its own "end"
          setTimeout(() => start('en-US'), 150);
          return;
        }
        h.onError(e.error);
      }));
      subs.push(mod.addListener('end', () => {
        if (skipEnd > 0) { skipEnd -= 1; return; }
        clear();
        h.onEnd();
      }));
      start('en-GH');
      return true;
    },

    stop() { try { mod?.stop(); } catch { /* not listening */ } },
    abort() { try { mod?.abort(); } catch { /* not listening */ } clear(); },
  };
}
