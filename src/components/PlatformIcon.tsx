import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { AtSign, Calendar, Globe, Mail, MessageCircle, MessageSquare, Phone, Send, Video } from 'lucide-react-native';
import { colors } from '@/theme/tokens';
import type { Platform } from '@/data/types';

type P = { size?: number; color?: string };

/** lucide dropped brand marks, so LinkedIn / Instagram / X are drawn here in the same 2px line style. */
export function LinkedInGlyph({ size = 18, color = colors.red }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M4 9v11" />
      <Circle cx={4} cy={4.5} r={0.6} fill={color} />
      <Path d="M9 20v-11" />
      <Path d="M9 13.5c0-2.6 1.8-4.5 4.4-4.5S18 10.9 18 13.5V20" />
    </Svg>
  );
}

export function InstagramGlyph({ size = 18, color = colors.red }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Rect x={3} y={3} width={18} height={18} rx={5} />
      <Circle cx={12} cy={12} r={4} />
      <Circle cx={17.3} cy={6.7} r={0.6} fill={color} />
    </Svg>
  );
}

export function XGlyph({ size = 18, color = colors.red }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round">
      <Path d="M5 5l14 14M19 5L5 19" />
    </Svg>
  );
}

export function PlatformIcon({ platform, size = 18, color = colors.red }: P & { platform: Platform }) {
  switch (platform) {
    case 'linkedin':
      return <LinkedInGlyph size={size} color={color} />;
    case 'instagram':
      return <InstagramGlyph size={size} color={color} />;
    case 'x':
      return <XGlyph size={size} color={color} />;
    case 'whatsapp':
      return <MessageCircle size={size} color={color} strokeWidth={2} />;
    case 'email':
      return <Mail size={size} color={color} strokeWidth={2} />;
    case 'phone':
      return <Phone size={size} color={color} strokeWidth={2} />;
    case 'website':
      return <Globe size={size} color={color} strokeWidth={2} />;
    case 'telegram':
      return <Send size={size} color={color} strokeWidth={2} />;
    case 'wechat':
      return <MessageSquare size={size} color={color} strokeWidth={2} />;
    case 'calendar':
      return <Calendar size={size} color={color} strokeWidth={2} />;
    case 'tiktok':
      return <Video size={size} color={color} strokeWidth={2} />;
    default:
      return <AtSign size={size} color={color} strokeWidth={2} />;
  }
}

export const platformLabel: Record<Platform, string> = {
  whatsapp: 'WhatsApp',
  linkedin: 'LinkedIn',
  instagram: 'Instagram',
  email: 'Email',
  phone: 'Phone',
  website: 'Website',
  x: 'X',
  telegram: 'Telegram',
  wechat: 'WeChat',
  tiktok: 'TikTok',
  calendar: 'Calendar',
  other: 'Link',
};

export function GoogleGlyph({ size = 18, color = colors.ink }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M20.5 12.2c0 4.7-3.4 8.3-8.4 8.3a8.5 8.5 0 1 1 5.7-14.8" />
      <Path d="M20.5 12.2H12.4" />
    </Svg>
  );
}
