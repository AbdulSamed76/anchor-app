import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

// Simple illustrated scenes for the Qur'an stories, in the Figma palette. No people are drawn.
const DARK = '#062E0B', FOREST = '#022F09', MID = '#235133', MOSS = '#537552', LEAF = '#A8C48D', SAGE = '#EDF4DF', AMBER = '#E9A23B';

export function StoryArt({ scene, w = 380, h = 220 }: { scene: string; w?: number; h?: number }) {
  const night = !['garden', 'shore', 'split'].includes(scene);
  return (
    <Svg width={w} height={h} viewBox="0 0 380 220" preserveAspectRatio="xMidYMid slice">
      <Rect width={380} height={220} fill={night ? DARK : MOSS} />
      {night && <Path d="M70 40a26 26 0 1 0 32 32 20 20 0 1 1-32-32z" fill={SAGE} />}
      {night && <><Circle cx={150} cy={36} r={2} fill={LEAF} /><Circle cx={300} cy={52} r={2.5} fill={SAGE} /><Circle cx={250} cy={26} r={1.6} fill={LEAF} /></>}
      {!night && <Circle cx={300} cy={52} r={26} fill={SAGE} opacity={0.9} />}
      {(scene === 'sea' || scene === 'whale' || scene === 'split' || scene === 'shore') && <>
        <Path d="M0 140c30-10 60 10 95 0s65-10 95 0 65 10 95 0 65-10 95 0v80H0z" fill={MID} />
        <Path d="M0 165c30-10 60 10 95 0s65-10 95 0 65 10 95 0 65-10 95 0v55H0z" fill={MOSS} />
        {scene === 'whale' && <Path d="M120 170c20-30 110-30 140 0-30 20-110 22-140 0zm140 0l24-16-6 18 6 14z" fill={FOREST} />}
        {scene === 'split' && <Path d="M160 220l20-90h20l20 90z" fill={LEAF} />}
        {scene === 'shore' && <Path d="M220 220c20-40 90-50 160-40v40z" fill={LEAF} />}
      </>}
      {(scene === 'palace' || scene === 'prison' || scene === 'city' || scene === 'ruin') && <>
        <Path d="M0 170c60-20 120 10 190 0s130-20 190 0v50H0z" fill={MOSS} />
        <Rect x={130} y={95} width={120} height={80} fill={MID} />
        <Path d="M150 175v-40a10 10 0 0 1 20 0v40zM210 175v-40a10 10 0 0 1 20 0v40z" fill={scene === 'ruin' ? MOSS : DARK} />
        <Path d="M130 95l60-30 60 30z" fill={MID} />
        {scene === 'prison' && <Path d="M180 120v35M190 120v35M200 120v35" stroke={LEAF} strokeWidth={3} />}
        {scene === 'city' && <><Rect x={60} y={120} width={50} height={55} fill={MID} /><Rect x={270} y={110} width={50} height={65} fill={MID} /></>}
      </>}
      {scene === 'garden' && <>
        <Path d="M0 160c60-20 120 10 190 0s130-20 190 0v60H0z" fill={MID} />
        <Rect x={182} y={110} width={10} height={60} fill={FOREST} />
        <Circle cx={187} cy={100} r={34} fill={LEAF} /><Circle cx={176} cy={98} r={5} fill={AMBER} /><Circle cx={198} cy={110} r={5} fill={AMBER} />
      </>}
      {scene === 'fire' && <>
        <Path d="M0 180c60-15 120 5 190 0s130-15 190 0v40H0z" fill={MOSS} />
        <Path d="M190 70c14 30 50 46 50 88a50 50 0 0 1-100 0c0-22 12-36 22-44 2 16 10 24 20 26-4-26 0-48 8-70z" fill={AMBER} opacity={0.9} />
        <Path d="M190 130c6 12 20 18 20 32a20 20 0 0 1-40 0c0-10 6-16 12-20 1 6 4 9 8 10z" fill={SAGE} />
      </>}
      {scene === 'cave' && <>
        <Path d="M0 220V120c60-60 140-80 190-80s130 20 190 80v100z" fill={MID} />
        <Path d="M120 220v-60a70 60 0 0 1 140 0v60z" fill={DARK} />
      </>}
      {scene === 'crescent' && <Path d="M0 170c60-20 120 10 190 0s130-20 190 0v50H0z" fill={MOSS} />}
    </Svg>
  );
}
