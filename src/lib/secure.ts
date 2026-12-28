// Native: encrypted storage (Android Keystore) for the PIN hash.
import * as SecureStore from 'expo-secure-store';

export const secure = {
  get: (k: string) => SecureStore.getItemAsync(k),
  set: (k: string, v: string) => SecureStore.setItemAsync(k, v),
  remove: (k: string) => SecureStore.deleteItemAsync(k),
};
