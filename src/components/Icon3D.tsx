import React from 'react';
import { Image, ImageSourcePropType } from 'react-native';

// Glossy 3D icons (Microsoft Fluent 3D, MIT licence: src/assets/icons3d/LICENSE.txt) for the colourful feature icons:
// stat tiles, habit rows, game and help tiles, chips. Small controls (back, close, chevrons, tab bar) stay line icons.
export const ICONS_3D = {
  mosque: require('../assets/icons3d/mosque.png'),
  moon: require('../assets/icons3d/moon.png'),
  book: require('../assets/icons3d/book.png'),
  sun: require('../assets/icons3d/sun.png'),
  beads: require('../assets/icons3d/beads.png'),
  heart: require('../assets/icons3d/heart.png'),
  coin: require('../assets/icons3d/coin.png'),
  phone: require('../assets/icons3d/phone.png'),
  gift: require('../assets/icons3d/gift.png'),
  bolt: require('../assets/icons3d/bolt.png'),
  spark: require('../assets/icons3d/spark.png'),
  star: require('../assets/icons3d/star.png'),
  shield: require('../assets/icons3d/shield.png'),
  calendar: require('../assets/icons3d/calendar.png'),
  fire: require('../assets/icons3d/fire.png'),
  leaf: require('../assets/icons3d/leaf.png'),
  game: require('../assets/icons3d/game.png'),
  chat: require('../assets/icons3d/chat.png'),
  shoe: require('../assets/icons3d/shoe.png'),
  rocket: require('../assets/icons3d/rocket.png'),
  camel: require('../assets/icons3d/camel.png'),
  bubbles: require('../assets/icons3d/bubbles.png'),
  buoy: require('../assets/icons3d/buoy.png'),
  scroll: require('../assets/icons3d/scroll.png'),
  eye: require('../assets/icons3d/eye.png'),
  seedling: require('../assets/icons3d/seedling.png'),
  check: require('../assets/icons3d/check.png'),
  trophy: require('../assets/icons3d/trophy.png'),
  bricks: require('../assets/icons3d/bricks.png'),
  kaaba: require('../assets/icons3d/kaaba.png'),
  droplet: require('../assets/icons3d/droplet.png'),
  bell: require('../assets/icons3d/bell.png'),
} satisfies Record<string, ImageSourcePropType>;
export type Icon3DName = keyof typeof ICONS_3D;

/** Which 3D icon stands in for a line-icon name (when there is one). */
const FROM_LINE: Record<string, Icon3DName> = {
  mosque: 'mosque', moon: 'moon', book: 'book', sun: 'sun', beads: 'beads', heart: 'heart', coins: 'coin', phone: 'phone',
  kind: 'gift', bolt: 'bolt', spark: 'spark', star: 'star', shield: 'shield', cal: 'calendar', flame: 'fire', wind: 'leaf',
  game: 'game', msg: 'chat', run: 'shoe', blocks: 'bricks', help: 'buoy', eye: 'eye', check: 'check', drop: 'droplet',
  tasks: 'check', quote: 'scroll',
};
export const to3D = (name: string): Icon3DName | undefined => FROM_LINE[name];

export function Icon3D({ name, size = 40 }: { name: Icon3DName; size?: number }) {
  return <Image source={ICONS_3D[name]} style={{ width: size, height: size }} resizeMode="contain" accessibilityIgnoresInvertColors />;
}
