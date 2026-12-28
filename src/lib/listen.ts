// Android / iOS. The speech module is native, so it exists only in a development or store build:
// in Expo Go it's missing and `listener.available()` is false (importing the package itself would crash).
import { requireOptionalNativeModule } from 'expo';
import { makeListener, SpeechModule } from './listenCore';

export const listener = makeListener(requireOptionalNativeModule<SpeechModule>('ExpoSpeechRecognition'));
