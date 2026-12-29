// Anchor's Android blocker. The native part exists only in a development or store build:
// in Expo Go and on the web `Blocker` is null and the app explains how to get it.
import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';

export type BlockerStatus = {
  /** The website filter is running right now. */
  vpnOn: boolean;
  /** The person switched the website filter on (it should be running). */
  vpnWanted: boolean;
  /** Android or another VPN app switched the filter off without Anchor asking. */
  vpnRevoked: boolean;
  /** The app watcher (accessibility service) is switched on in Android settings. */
  watcherOn: boolean;
  sitesBlocked: number;
  appsClosed: number;
  lastApp: string;
  lastAt: number;
  /** Private DNS is set to a named provider, so lookups skip the website filter. */
  privateDnsStrict?: boolean;
  /** Battery is Unrestricted, so the phone won't put the watcher to sleep. */
  batteryFree?: boolean;
  /** Android API level (33 = Android 13, which restricts accessibility for apps installed from a file). */
  sdk?: number;
  /** No X videos: X's video server is refused. */
  xVideos?: boolean;
  /** No X at all: x.com is refused, and the X app and x.com tabs are closed. */
  xAll?: boolean;
};

type NativeBlocker = {
  getStatus(): BlockerStatus;
  startWebFilter(): Promise<boolean>;
  stopWebFilter(): void;
  /** Epoch ms until which the settings guard stands aside; 0 locks again. */
  setUnlockedUntil(at: number): void;
  /** Switches the app watcher off. False if it wasn't on. */
  stopWatcher(): boolean;
  openWatcherSettings(): void;
  openVpnSettings(): void;
  openAppInfo?(): void;
  setX?(videos: boolean, all: boolean): void;
  openNetworkSettings?(): void;
};

export const Blocker: NativeBlocker | null =
  Platform.OS === 'android' ? requireOptionalNativeModule<NativeBlocker>('AnchorBlocker') : null;
