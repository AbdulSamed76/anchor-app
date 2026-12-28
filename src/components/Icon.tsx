import React from 'react';
import { SvgXml } from 'react-native-svg';
import {
  ArrowRight, AudioLines, Bell, BellOff, Blocks, BookOpen, Bookmark, Calendar, Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp,
  CircleDotDashed, CircleX, Cloud, DoorOpen, Droplet, Eye, EyeOff, Flag, Flame as LucideFlame, Footprints, Gamepad2,
  HandCoins, HandHeart, Heart, House, Info, LifeBuoy, ListChecks, Lock, LogOut, Mail, MapPin, MessageCircle, Mic, Moon,
  Mosque, Pencil, Phone, Play, Plus, Quote, RotateCcw, Search, Send, Settings, ShieldCheck, Smile, Sparkles, Star, Sun,
  Trash2, Type, User, Users, Volume2, VolumeX, Wind, X, Zap, type LucideIcon,
} from 'lucide-react-native';
import { Icon3D } from './Icon3D';
import { LOGO_SVG } from '../assets/art';

// Every line icon in the app comes from Lucide (lucide.dev). The names below are the app's own short names.
const ICONS = {
  home: House, msg: MessageCircle, users: Users, user: User,
  back: ChevronLeft, chev: ChevronRight, up: ChevronUp, down: ChevronDown,
  x: X, check: Check, plus: Plus, search: Search, edit: Pencil, shield: ShieldCheck, send: Send, lock: Lock, flag: Flag,
  gear: Settings, logout: LogOut, exit: DoorOpen, trash: Trash2, book: BookOpen, star: Star, help: LifeBuoy,
  wind: Wind, game: Gamepad2, heart: Heart, beads: CircleDotDashed, phone: Phone, reset: RotateCcw, drop: Droplet,
  coins: HandCoins, kind: HandHeart, info: Info, sun: Sun, quote: Quote, bookmark: Bookmark, play: Play, type: Type,
  mail: Mail, eye: Eye, eyeOff: EyeOff, run: Footprints, blocks: Blocks, cloud: Cloud, smile: Smile, mic: Mic,
  volume: Volume2, mute: VolumeX, cal: Calendar, xcircle: CircleX, bolt: Zap, arrowR: ArrowRight, wave: AudioLines,
  spark: Sparkles, tasks: ListChecks, moon: Moon, pin: MapPin, mosque: Mosque, flame: LucideFlame, bell: Bell, bellOff: BellOff,
} satisfies Record<string, LucideIcon>;
export type IconName = keyof typeof ICONS;

export function Icon({ name, color, size = 24, sw = 2, fill }: { name: IconName; color: string; size?: number; sw?: number; fill?: string }) {
  const C = ICONS[name];
  return <C color={color} size={size} strokeWidth={sw} fill={fill ?? 'none'} style={{ flexShrink: 0 }} />;
}

/** The streak flame: the 3D fire icon. */
export function Flame({ size = 20 }: { size?: number }) {
  return <Icon3D name="fire" size={size * 1.15} />;
}

/** The Anchor logo from Figma (35:99): an upright anchor whose arms form a crescent. */
export function Logo({ size = 32, color }: { size?: number; color: string }) {
  return <SvgXml xml={LOGO_SVG.split('{{C}}').join(color)} width={size * (144 / 154)} height={size} />;
}
