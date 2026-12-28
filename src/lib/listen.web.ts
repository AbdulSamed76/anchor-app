// Web: the package uses the browser's own speech recognition (works in Chrome and Edge).
import { ExpoSpeechRecognitionModule } from 'expo-speech-recognition';
import { makeListener } from './listenCore';

export const listener = makeListener(ExpoSpeechRecognitionModule);
