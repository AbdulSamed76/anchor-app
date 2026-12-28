import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { useApp } from '../../lib/store';
import { F, useTheme } from '../../lib/theme';
import { goldHeight, moonTitle, shownFill, STAR_SHARE, starSummary, STARS_PER_MOON } from '../../lib/stars';
import { Celebration, CelebrationModal } from './Celebrate';
import { softShadow } from '../ui';
import { Btn3D, FUN } from './Fun';

// Stars and moons (they replace XP): one star a month that fills day by day, and a moon for every 12 stars.

const Ctx = createContext<{ celebrate: (c: Celebration) => void } | null>(null);

/** Shows the full-screen celebrations one after another, and celebrates each new star and moon. Wraps the signed-in app. */
export function CelebrateProvider({ children }: { children: React.ReactNode }) {
  const { state, update } = useApp();
  const [queue, setQueue] = useState<Celebration[]>([]);
  const celebrate = useCallback((c: Celebration) => setQueue(q => [...q, c]), []);
  const stars = useMemo(() => (state ? starSummary(state).stars : 0), [state]);
  const seen = state?.starsSeen;

  useEffect(() => {
    if (!state || seen === stars) return;
    const id = setTimeout(() => {
      update(d => { d.starsSeen = stars; });
      if (seen !== undefined && stars > seen) celebrate({ kind: 'star', n: stars });
    }, 900);
    return () => clearTimeout(id);
  }, [state, seen, stars, update, celebrate]);

  return (
    <Ctx.Provider value={{ celebrate }}>
      {children}
      <CelebrationModal c={queue[0] ?? null} onClose={() => setQueue(q => q.slice(1))} />
    </Ctx.Provider>
  );
}

export function useCelebrate() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useCelebrate must be used inside CelebrateProvider');
  return c;
}

// ---------- drawings ----------
export const STAR_PATH = 'M50 6l12.6 27.4 29.9 3.4-22.3 20.3 6.2 29.5L50 71.6 23.6 86.6l6.2-29.5L7.5 36.8l29.9-3.4z';

/** A gold star. `fill` (0 to 1) fills it from the bottom up; the rest stays pale. */
export function StarShape({ size, fill = 1, pale = '#DCEFE3', id = 'st' }: { size: number; fill?: number; pale?: string; id?: string }) {
  const f = shownFill(fill);
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 100 100" style={{ position: 'absolute' }}>
        <Path d={STAR_PATH} fill={pale} stroke="#C9A43A" strokeOpacity={0.35} strokeWidth={3} strokeLinejoin="round" />
      </Svg>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: size * goldHeight(f), overflow: 'hidden' }}>
        <Svg width={size} height={size} viewBox="0 0 100 100" style={{ position: 'absolute', bottom: 0 }}>
          <Defs>
            <LinearGradient id={`${id}-g`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#FFE27A" /><Stop offset="1" stopColor="#E9A23B" /></LinearGradient>
          </Defs>
          <Path d={STAR_PATH} fill={`url(#${id}-g)`} stroke="#C98A1E" strokeWidth={3} strokeLinejoin="round" />
          <Path d="M50 16l7 15" stroke="#FFFFFF" strokeOpacity={0.6} strokeWidth={5} strokeLinecap="round" />
        </Svg>
      </View>
    </View>
  );
}

/** A gold crescent on a round seal, like a verified badge. Grows a count when there is more than one moon. */
export function MoonBadge({ moons, size = 22 }: { moons: number; size?: number }) {
  if (moons < 1) return null;
  return (
    <View accessible accessibilityLabel={`${moons} ${moons === 1 ? 'moon' : 'moons'}: ${moonTitle(moons)}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Defs><LinearGradient id="mb-g" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#FFD86B" /><Stop offset="1" stopColor="#E09A2B" /></LinearGradient></Defs>
        <Path d="M12 1l2.6 2.1 3.3-.4 1 3.2 3 1.5-.9 3.2 1.6 2.9-2.5 2.2.1 3.4-3.3.6-1.7 2.9-3.2-1.1L9 22.6l-1.7-2.9-3.3-.6.1-3.4L1.6 13.5l1.6-2.9-.9-3.2 3-1.5 1-3.2 3.3.4z" fill="url(#mb-g)" />
        <Path d="M13.6 6.4a5.8 5.8 0 1 0 4.2 8.9 4.6 4.6 0 1 1-4.2-8.9z" fill="#FFFFFF" />
      </Svg>
      {moons > 1 && <Text style={{ fontFamily: F.bold, fontSize: size * 0.6, color: '#C98A1E' }}>{moons}</Text>}
    </View>
  );
}

/** A big moon for the moon section and the celebration. */
export function BigMoon({ size = 64, dim }: { size?: number; dim?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" opacity={dim ? 0.3 : 1}>
      <Defs><LinearGradient id="bm-g" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#FFF4C8" /><Stop offset="1" stopColor="#E7B24A" /></LinearGradient></Defs>
      <Circle cx={50} cy={50} r={48} fill="#0F4D2E" />
      <Path d="M56 20A31 31 0 1 0 79 66A24 24 0 1 1 56 20Z" fill="url(#bm-g)" />
    </Svg>
  );
}

// ---------- the badge at the top of Home and Help ----------
/** This month's star filling up, with the number of stars earned. Tap for the full picture. */
export function StarBadge() {
  const { state } = useApp();
  const { c } = useTheme();
  const [open, setOpen] = useState(false);
  const sum = useMemo(() => (state ? starSummary(state) : null), [state]);
  if (!sum) return null;
  const { cur, stars } = sum;
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={`This month's star: ${cur.good} of ${cur.goal} good days. ${stars} stars earned.`} onPress={() => setOpen(true)} hitSlop={6}
        style={[{ width: 56, height: 56, borderRadius: 18, backgroundColor: c.card }, softShadow]}>
        <View style={{ flex: 1, borderRadius: 18, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center', gap: 1 }}>
          <StarShape size={28} fill={cur.fill} id="sb" />
          <Text style={{ fontFamily: F.bold, fontSize: 11, color: c.ink }}>{cur.good}/{cur.goal}</Text>
        </View>
        {stars > 0 && (
          <View style={{ position: 'absolute', top: -6, right: -6, minWidth: 22, height: 22, borderRadius: 8, paddingHorizontal: 4, backgroundColor: '#E9A23B', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#FFFFFF' }}>
            <Text style={{ fontFamily: F.bold, fontSize: 11, color: '#FFFFFF' }}>{stars}</Text>
          </View>
        )}
      </Pressable>
      <StarSheet open={open} onClose={() => setOpen(false)} />
    </>
  );
}

/** The details: this month's star, the last 12 months, and moons. */
export function StarSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state } = useApp();
  const sum = useMemo(() => (state ? starSummary(state) : null), [state]);
  if (!sum) return null;
  const { cur, stars, moons, towardMoon, months } = sum;
  const last12 = months.slice(-12);
  const left = Math.max(0, cur.goal - cur.good);
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable accessibilityLabel="Close" onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(2,47,9,0.45)', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
        <Pressable style={{ width: '100%', maxWidth: 380, maxHeight: '92%', backgroundColor: '#FFFFFF', borderRadius: 28 }}>
          <ScrollView contentContainerStyle={{ padding: 22, gap: 16 }}>
            <View style={{ alignItems: 'center', gap: 8 }}>
              <StarShape size={96} fill={cur.fill} id="ss" />
              <Text style={{ fontFamily: F.bold, fontSize: 20, color: FUN.forest.ink }}>{cur.earned ? `${cur.label} star earned!` : `${cur.label} star`}</Text>
              <Text style={{ fontFamily: F.regular, fontSize: 14, lineHeight: 20, color: '#445240', textAlign: 'center' }}>
                {cur.earned ? 'MashaAllah! Keep your good days going.' : `${cur.good} of ${cur.goal} good days. ${left} more ${left === 1 ? 'day' : 'days'} to earn this month’s star.`}
              </Text>
            </View>

            <View style={{ gap: 8 }}>
              <Text style={{ fontFamily: F.bold, fontSize: 14, color: FUN.green.ink }}>Your stars ({stars})</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {last12.map(m => (
                  <View key={m.key} style={{ alignItems: 'center', width: 44, gap: 2 }}>
                    <StarShape size={30} fill={m.earned ? 1 : m.current ? m.fill : 0} id={`y${m.key}`} />
                    <Text style={{ fontFamily: F.medium, fontSize: 10, color: '#445240' }}>{m.label.slice(0, 3)}</Text>
                  </View>
                ))}
              </View>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#E8F4EC', borderRadius: 18, padding: 14 }}>
              <BigMoon size={52} dim={moons === 0} />
              <View style={{ flex: 1, gap: 2 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={{ fontFamily: F.bold, fontSize: 16, color: FUN.forest.ink }}>{moons} {moons === 1 ? 'moon' : 'moons'}</Text>
                  <MoonBadge moons={moons} size={18} />
                </View>
                <Text style={{ fontFamily: F.regular, fontSize: 13, lineHeight: 18, color: '#445240' }}>{towardMoon} of {STARS_PER_MOON} stars toward your next moon. {moonTitle(moons)}.</Text>
              </View>
            </View>

            <Text style={{ fontFamily: F.regular, fontSize: 13, lineHeight: 19, color: '#445240' }}>
              A good day is a day with no slip where you checked in clean, prayed all five prayers, did a good deed, fasted or beat an urge. Each one fills this month’s star a little. Fill {Math.round(STAR_SHARE * 100)}% of the month’s days to earn its star. Every {STARS_PER_MOON} stars give you a moon, shown next to your name.
            </Text>
            <Btn3D title="Close" color="green" onPress={onClose} />
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
