import React, { createContext, useContext, useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Platform, StyleProp, ViewStyle } from 'react-native';

// Shared motion for the whole app: springy "rise in" reveals, staggered by delay, that respect the phone's
// Reduce motion setting. Springs feel physical and settle quickly (the current style in mobile apps).

export const ND = Platform.OS !== 'web'; // native driver where it is supported
export const SPRING = { damping: 15, stiffness: 150, mass: 0.9 };

export function useReduceMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => sub.remove();
  }, []);
  return reduce;
}

/** True once the opening splash has started to leave (or there is no splash), so first screens can play their entrance. */
export const SplashCtx = createContext(true);
export const useSplashDone = () => useContext(SplashCtx);

type From = 'up' | 'down' | 'scale' | 'fade';

/**
 * Fades and springs its children into place after `delay` ms, once `play` is true.
 * 'up' rises from below, 'down' drops from above, 'scale' grows from slightly smaller.
 */
export function Reveal({ delay = 0, play = true, from = 'up', distance = 18, style, children }: { delay?: number; play?: boolean; from?: From; distance?: number; style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  const reduce = useReduceMotion();
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!play) return;
    if (reduce) { v.setValue(1); return; }
    const a = Animated.sequence([Animated.delay(delay), Animated.spring(v, { toValue: 1, ...SPRING, useNativeDriver: ND })]);
    a.start();
    return () => a.stop();
  }, [play, reduce, delay, v]);
  const opacity = v.interpolate({ inputRange: [0, 0.6], outputRange: [0, 1], extrapolate: 'clamp' });
  const transform = from === 'scale'
    ? [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.86, 1] }) }]
    : from === 'fade' ? []
      : [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [from === 'up' ? distance : -distance, 0] }) }];
  return <Animated.View style={[style, { opacity, transform }]}>{children}</Animated.View>;
}

/** Wraps each child in a Reveal, one after another (`step` ms apart, at most 10 steps), for a cascading entrance. */
export function Stagger({ start = 0, step = 70, from = 'up', itemStyle, children }: { start?: number; step?: number; from?: From; itemStyle?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  return (
    <>
      {React.Children.toArray(children).map((ch, i) => (
        <Reveal key={(ch as { key?: string }).key ?? i} delay={start + Math.min(i, 10) * step} from={from} style={itemStyle}>{ch}</Reveal>
      ))}
    </>
  );
}
