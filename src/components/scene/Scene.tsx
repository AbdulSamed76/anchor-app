import React from 'react';
import { View, ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Icon3D } from '../Icon3D';

// Anchor's illustrated look: a soft dawn sky, a crescent moon, a mosque on green hills.
// Everything is drawn here as vectors so it stays sharp on every phone.

export const SCENE = {
  deep: '#0F4D2E',   // dark feature cards
  deeper: '#08391F',
  mint: '#DCEFE3',   // soft circles, active pills
  mint2: '#C7E6D3',
  line: '#E3EEE6',   // card hairlines
  ink: '#0B2A1A',
  leaf: '#2E8B57',
};

const fill: ViewStyle = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 };

/** One mosque: a big onion dome, two small domes and two minarets. Drawn around x = 0 with its base at y = 0. */
function Mosque({ x, y, s, color }: { x: number; y: number; s: number; color: string }) {
  const minaret = (mx: number, h: number) => (
    <G>
      <Rect x={mx - 3} y={-h} width={6} height={h} fill={color} />
      <Rect x={mx - 4.5} y={-h * 0.72} width={9} height={3} fill={color} />
      <Rect x={mx - 4.5} y={-h - 2} width={9} height={3} fill={color} />
      <Path d={`M${mx - 3.5} ${-h - 2} Q${mx} ${-h - 14} ${mx} ${-h - 18} Q${mx} ${-h - 14} ${mx + 3.5} ${-h - 2}Z`} fill={color} />
      <Rect x={mx - 0.6} y={-h - 24} width={1.2} height={7} fill={color} />
    </G>
  );
  return (
    <G transform={`translate(${x} ${y}) scale(${s})`}>
      {minaret(-46, 62)}
      {minaret(46, 62)}
      <Rect x={-36} y={-20} width={72} height={20} fill={color} />
      <Path d="M-38 -12 Q-38 -30 -26 -33 Q-14 -30 -14 -12Z" fill={color} />
      <Path d="M14 -12 Q14 -30 26 -33 Q38 -30 38 -12Z" fill={color} />
      <Rect x={-24} y={-30} width={48} height={12} fill={color} />
      <Path d="M-24 -28 C-26 -48 -10 -54 0 -64 C10 -54 26 -48 24 -28Z" fill={color} />
      <Rect x={-0.8} y={-74} width={1.6} height={11} fill={color} />
      <Path d="M0 -82 a4 4 0 1 0 3 6.5 a3.2 3.2 0 1 1 -3 -6.5Z" fill={color} />
    </G>
  );
}

/** A round tree made of three soft blobs. */
const Tree = ({ x, y, s, color }: { x: number; y: number; s: number; color: string }) => (
  <G transform={`translate(${x} ${y}) scale(${s})`}>
    <Rect x={-1.5} y={-10} width={3} height={10} fill={color} />
    <Circle cx={0} cy={-18} r={10} fill={color} />
    <Circle cx={-7} cy={-12} r={7} fill={color} />
    <Circle cx={7} cy={-12} r={7} fill={color} />
  </G>
);

/** A crescent opening to the lower left. */
const Crescent = ({ x, y, r, color }: { x: number; y: number; r: number; color: string }) => (
  <Path d={`M${x + r * 0.2} ${y - r} A${r} ${r} 0 1 0 ${x + r} ${y + r * 0.35} A${r * 0.8} ${r * 0.8} 0 1 1 ${x + r * 0.2} ${y - r}Z`} fill={color} />
);

/** The big dawn picture behind the top of Home. Fills its parent. */
/** `blend` softens the near hills and fades the bottom into the page (Home). Without it the hills stay dark (banners). */
export function HeroScene({ blend = false, night = false }: { blend?: boolean; night?: boolean }) {
  if (night) return <NightScene blend={blend} />;
  return (
    <View pointerEvents="none" style={fill}>
      <Svg width="100%" height="100%" viewBox="0 0 400 380" preserveAspectRatio="xMidYMax slice">
        <Defs>
          <LinearGradient id="hero-sky" x1="0" y1="0" x2="0.35" y2="1">
            <Stop offset="0" stopColor="#9ED8CB" />
            <Stop offset="0.38" stopColor="#D3EBDD" />
            <Stop offset="0.7" stopColor="#F4ECD9" />
            <Stop offset="1" stopColor="#F2E3CC" />
          </LinearGradient>
          <RadialGradient id="hero-glow" cx="0.5" cy="0.5" r="0.5">
            <Stop offset="0" stopColor="#FFF6DF" stopOpacity="0.95" />
            <Stop offset="1" stopColor="#FFF6DF" stopOpacity="0" />
          </RadialGradient>
          <LinearGradient id="hero-fade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#F2F8F4" stopOpacity="0" />
            <Stop offset="0.55" stopColor="#F2F8F4" stopOpacity="0.75" />
            <Stop offset="1" stopColor="#F2F8F4" stopOpacity="1" />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={400} height={380} fill="url(#hero-sky)" />
        <Ellipse cx={300} cy={250} rx={150} ry={90} fill="url(#hero-glow)" />
        <Crescent x={290} y={128} r={22} color="#F5E5B0" />
        {/* far hills and the mosque in the haze */}
        <Path d="M0 270 Q60 245 120 258 T240 250 T400 240 V380 H0Z" fill="#C9DCCD" />
        <G opacity={0.85}>
          <Mosque x={316} y={262} s={1.15} color="#8FB4A2" />
          <Mosque x={232} y={266} s={0.55} color="#A2C2B1" />
          <Mosque x={388} y={262} s={0.5} color="#A2C2B1" />
        </G>
        <Path d="M0 282 Q80 262 160 276 T300 272 T400 266 V380 H0Z" fill="#A9C7B3" />
        <Path d="M0 300 Q90 280 190 296 T400 288 V380 H0Z" fill="#7FAA90" />
        {/* trees on the near hill */}
        {[[18, 300, 1.4], [44, 296, 1.1], [70, 303, 0.9], [352, 296, 1.0], [376, 292, 1.3]].map(([x, y, s], i) => (
          <Tree key={i} x={x} y={y} s={s} color="#4F8669" />
        ))}
        <Path d="M0 318 Q100 300 210 314 T400 306 V380 H0Z" fill={blend ? '#9BC2AA' : '#3E7558'} />
        <Path d="M0 336 Q120 322 240 334 T400 328 V380 H0Z" fill={blend ? '#BCD9C6' : '#2B6046'} />
        {blend && <Rect x={0} y={292} width={400} height={88} fill="url(#hero-fade)" />}
      </Svg>
    </View>
  );
}

/** Dark mode's hero: a starry night, a bright crescent and the mosque on dark hills. */
function NightScene({ blend }: { blend: boolean }) {
  return (
    <View pointerEvents="none" style={fill}>
      <Svg width="100%" height="100%" viewBox="0 0 400 380" preserveAspectRatio="xMidYMax slice">
        <Defs>
          <LinearGradient id="night-sky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#031208" />
            <Stop offset="0.6" stopColor="#0B2A19" />
            <Stop offset="1" stopColor="#123D27" />
          </LinearGradient>
          <RadialGradient id="night-glow" cx="0.5" cy="0.5" r="0.5">
            <Stop offset="0" stopColor="#FFF3C4" stopOpacity="0.35" />
            <Stop offset="1" stopColor="#FFF3C4" stopOpacity="0" />
          </RadialGradient>
          <LinearGradient id="night-fade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#06180D" stopOpacity="0" />
            <Stop offset="1" stopColor="#06180D" stopOpacity="1" />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={400} height={380} fill="url(#night-sky)" />
        {Array.from({ length: 40 }, (_, i) => <Circle key={i} cx={(i * 97) % 400} cy={(i * 53) % 230} r={i % 5 ? 0.9 : 1.6} fill="#FFFFFF" opacity={0.35 + ((i * 13) % 6) / 10} />)}
        <Circle cx={290} cy={128} r={60} fill="url(#night-glow)" />
        <Crescent x={290} y={128} r={22} color="#FFE9A8" />
        <Path d="M0 270 Q60 245 120 258 T240 250 T400 240 V380 H0Z" fill="#0F3520" />
        <Mosque x={316} y={262} s={1.15} color="#14432A" />
        <Mosque x={232} y={266} s={0.55} color="#123B25" />
        <Mosque x={388} y={262} s={0.5} color="#123B25" />
        <Path d="M0 282 Q80 262 160 276 T300 272 T400 266 V380 H0Z" fill="#0D2E1C" />
        {[[18, 300, 1.4], [44, 296, 1.1], [70, 303, 0.9], [352, 296, 1.0], [376, 292, 1.3]].map(([x, y, s], i) => (
          <Tree key={i} x={x} y={y} s={s} color="#0A2616" />
        ))}
        <Path d="M0 300 Q90 280 190 296 T400 288 V380 H0Z" fill="#0B2717" />
        <Path d="M0 318 Q100 300 210 314 T400 306 V380 H0Z" fill="#092113" />
        {blend && <Rect x={0} y={292} width={400} height={88} fill="url(#night-fade)" />}
      </Svg>
    </View>
  );
}

/** A soft, pale skyline for the bottom of ordinary pages. */
export function MosqueFooter({ height = 170, night = false }: { height?: number; night?: boolean }) {
  const k = night ? ['#0B2616', '#0F2E1B', '#0D2918', '#0A2214', '#081D11'] : ['#DCEDE2', '#CBE3D3', '#D3E8DA', '#D1E8D9', '#C4E1CE'];
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height }}>
      <Svg width="100%" height="100%" viewBox="0 0 400 170" preserveAspectRatio="xMidYMax slice">
        <Path d="M0 120 Q70 98 140 112 T280 106 T400 100 V170 H0Z" fill={k[0]} />
        <Mosque x={200} y={118} s={0.9} color={k[1]} />
        <Mosque x={96} y={122} s={0.45} color={k[2]} />
        <Mosque x={310} y={120} s={0.5} color={k[2]} />
        <Path d="M0 138 Q100 120 200 134 T400 126 V170 H0Z" fill={k[3]} />
        <Path d="M0 154 Q110 140 220 152 T400 146 V170 H0Z" fill={k[4]} />
      </Svg>
    </View>
  );
}

/** The page background: pale mint at the top, white in the middle, a mosque skyline at the bottom. */
export function PageBackdrop({ night = false }: { night?: boolean }) {
  return (
    <View pointerEvents="none" style={fill}>
      <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" style={fill}>
        <Defs>
          <LinearGradient id="page-bg" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={night ? '#0B2616' : '#E4F3EA'} />
            <Stop offset="0.35" stopColor={night ? '#06180D' : '#F7FBF8'} />
            <Stop offset="0.75" stopColor={night ? '#06180D' : '#F7FBF8'} />
            <Stop offset="1" stopColor={night ? '#0A2214' : '#E6F3EA'} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={100} height={100} fill="url(#page-bg)" />
      </Svg>
      <MosqueFooter night={night} />
    </View>
  );
}

const G2 = ({ id, a, b, x2 = 0, y2 = 1 }: { id: string; a: string; b: string; x2?: number; y2?: number }) => (
  <LinearGradient id={id} x1="0" y1="0" x2={x2} y2={y2}><Stop offset="0" stopColor={a} /><Stop offset="1" stopColor={b} /></LinearGradient>
);
const Gloss = ({ x, y, rx, ry, r = -20, o = 0.5 }: { x: number; y: number; rx: number; ry: number; r?: number; o?: number }) => (
  <Ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#FFFFFF" opacity={o} transform={`rotate(${r} ${x} ${y})`} />
);

/** Anchor's header mark: a glossy green mosque with a golden dome tip and crescent. */
export function MosqueLogo({ size = 56 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Defs>
        <G2 id="lg-body" a="#43B977" b="#0F5A35" />
        <G2 id="lg-dome" a="#5ED08F" b="#1E7A4C" x2={1} y2={1} />
        <G2 id="lg-gold" a="#FFE7A0" b="#D99B2B" />
        <G2 id="lg-door" a="#FFF6DD" b="#F2D9A0" />
      </Defs>
      <Ellipse cx={32} cy={61} rx={26} ry={2.5} fill="#0F4D2E" opacity={0.18} />
      {/* depth: darker copy offset down */}
      <G fill="#0B4428" transform="translate(0 2.5)">
        <Rect x={6} y={24} width={7} height={34} rx={1.5} />
        <Rect x={51} y={24} width={7} height={34} rx={1.5} />
        <Path d="M16 58V36 C16 26 26 22 32 13 C38 22 48 26 48 36V58Z" />
      </G>
      {/* minarets */}
      {[6, 51].map(x => (
        <G key={x}>
          <Rect x={x} y={24} width={7} height={34} rx={1.5} fill="url(#lg-body)" />
          <Rect x={x - 1} y={33} width={9} height={2.5} rx={1} fill="url(#lg-gold)" />
          <Path d={`M${x - 0.5} 24 Q${x + 3.5} 14 ${x + 3.5} 9 Q${x + 3.5} 14 ${x + 7.5} 24Z`} fill="url(#lg-gold)" />
          <Rect x={x + 1} y={26} width={1.6} height={30} rx={0.8} fill="#FFFFFF" opacity={0.35} />
        </G>
      ))}
      {/* hall and dome */}
      <Path d="M16 58V36 C16 26 26 22 32 13 C38 22 48 26 48 36V58Z" fill="url(#lg-dome)" />
      <Rect x={16} y={36} width={32} height={3} fill="url(#lg-gold)" />
      <Gloss x={24} y={27} rx={5} ry={2.2} r={-38} o={0.45} />
      <Path d="M25 58V47 a7 7 0 0 1 14 0V58Z" fill="url(#lg-door)" />
      <Path d="M28 58v-9.5a4 4 0 0 1 8 0V58Z" fill="#E6C27A" opacity={0.55} />
      <Rect x={31.2} y={6} width={1.6} height={8} fill="url(#lg-gold)" />
      <Path d="M32 0.5 a4 4 0 1 0 3 6.5 a3.2 3.2 0 1 1 -3 -6.5Z" fill="url(#lg-gold)" />
      <Rect x={3} y={56} width={58} height={5} rx={2.5} fill="#0F5A35" />
      <Rect x={3} y={56} width={58} height={2} rx={1} fill="#43B977" />
    </Svg>
  );
}

/** Round mint badges with a Lucide icon, for the Home cards. */
export function SceneIcon({ name, size = 56 }: { name: 'book' | 'scroll' | 'sprout'; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: '#DCEFE3', borderWidth: 2, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
      <Icon3D name={name === 'sprout' ? 'seedling' : name} size={Math.round(size * 0.66)} />
    </View>
  );
}
