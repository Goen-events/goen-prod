import type { ComponentType, ReactNode } from 'react';
import { Pressable, StyleSheet, Switch, View, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import type { LucideProps } from 'lucide-react-native';
import { cardShadow, colors, radius, redShadow } from '@/theme/tokens';
import { Txt } from './Txt';

export type Icon = ComponentType<LucideProps>;

/* ---------------- Button ---------------- */

type ButtonKind = 'primary' | 'secondary' | 'dark' | 'ghost' | 'blush';

export function Button({
  label,
  onPress,
  kind = 'primary',
  icon: IconCmp,
  iconRight: IconRight,
  size = 'lg',
  disabled,
  style,
  testID,
}: {
  label: string;
  onPress?: () => void;
  kind?: ButtonKind;
  icon?: Icon;
  iconRight?: Icon;
  size?: 'lg' | 'md' | 'sm';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const h = size === 'lg' ? 56 : size === 'md' ? 44 : 34;
  const palette: Record<ButtonKind, { bg: string; fg: string; border?: string }> = {
    primary: { bg: colors.red, fg: colors.white },
    secondary: { bg: colors.white, fg: colors.ink, border: colors.tanSoft },
    dark: { bg: colors.ink, fg: colors.white },
    ghost: { bg: 'transparent', fg: colors.muted },
    blush: { bg: colors.blushSoft, fg: colors.ink },
  };
  const p = palette[kind];
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.btn,
        {
          height: h,
          paddingHorizontal: size === 'sm' ? 14 : 20,
          backgroundColor: kind === 'primary' && pressed ? colors.bright : p.bg,
          borderColor: p.border ?? 'transparent',
          borderWidth: p.border ? 1 : 0,
          opacity: disabled ? 0.45 : pressed && kind !== 'primary' ? 0.8 : 1,
        },
        kind === 'primary' && size === 'lg' && !disabled ? redShadow : null,
        style,
      ]}
    >
      {IconCmp ? <IconCmp size={size === 'sm' ? 15 : 18} color={p.fg} strokeWidth={2} /> : null}
      <Txt variant={size === 'sm' ? 'small' : 'bodyStrong'} weight={size === 'sm' ? 700 : 700} color={p.fg}>
        {label}
      </Txt>
      {IconRight ? <IconRight size={18} color={p.fg} strokeWidth={2} /> : null}
    </Pressable>
  );
}

/* ---------------- IconButton (round) ---------------- */

export function IconButton({
  icon: IconCmp,
  onPress,
  tone = 'light',
  size = 44,
  label,
}: {
  icon: Icon;
  onPress?: () => void;
  tone?: 'light' | 'white' | 'dark' | 'red' | 'glass';
  size?: number;
  label: string;
}) {
  const bg = { light: '#efe9e3', white: colors.white, dark: colors.ink, red: colors.red, glass: 'rgba(255,255,255,0.14)' }[tone];
  const fg = tone === 'dark' || tone === 'red' || tone === 'glass' ? colors.white : colors.ink;
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        { width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.75 : 1 },
        tone === 'white' ? cardShadow : null,
      ]}
    >
      <IconCmp size={size * 0.42} color={fg} strokeWidth={2} />
    </Pressable>
  );
}

/* ---------------- Card ---------------- */

export function Card({ children, style, onPress, padded = true }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; padded?: boolean }) {
  const body = [styles.card, padded && { padding: 16 }, style];
  if (onPress)
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [body, pressed && { opacity: 0.85 }]}>
        {children}
      </Pressable>
    );
  return <View style={body}>{children}</View>;
}

/* ---------------- Chip ---------------- */

export function Chip({
  label,
  selected,
  onPress,
  tone = 'default',
  icon: IconCmp,
  small,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  tone?: 'default' | 'blush' | 'outline' | 'dark';
  icon?: Icon;
  small?: boolean;
}) {
  let bg: string = colors.white;
  let fg: string = colors.ink;
  let border: string = colors.tanSoft;
  if (selected) {
    bg = colors.red;
    fg = colors.white;
    border = colors.red;
  } else if (tone === 'blush') {
    bg = colors.blush;
    fg = colors.red;
    border = colors.blush;
  } else if (tone === 'dark') {
    bg = colors.ink;
    fg = colors.white;
    border = colors.ink;
  }
  const C = onPress ? Pressable : View;
  return (
    <C
      onPress={onPress}
      style={[
        styles.chip,
        { backgroundColor: bg, borderColor: border, height: small ? 26 : 36, paddingHorizontal: small ? 9 : 14 },
      ]}
    >
      {IconCmp ? <IconCmp size={small ? 12 : 14} color={fg} strokeWidth={2.2} /> : null}
      <Txt variant={small ? 'tiny' : 'small'} weight={700} color={fg}>
        {label}
      </Txt>
    </C>
  );
}

/* ---------------- Avatar ---------------- */

export function initialsOf(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
}

export function Avatar({ name, size = 44, solid, photo, ring }: { name: string; size?: number; solid?: boolean; photo?: number | string | null; ring?: boolean }) {
  return (
    <View
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: solid ? colors.red : colors.blush,
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        },
        ring && { borderWidth: 3, borderColor: colors.white },
        solid && size > 60 ? redShadow : null,
      ]}
    >
      {photo ? (
        <Image source={photo} style={{ width: size, height: size }} contentFit="cover" />
      ) : (
        <Txt weight={800} style={{ fontSize: size * 0.34, letterSpacing: -0.5 }} color={solid ? colors.white : colors.red}>
          {initialsOf(name)}
        </Txt>
      )}
    </View>
  );
}

/* ---------------- Icon tile ---------------- */

export function IconTile({ icon: IconCmp, size = 40, tone = 'blush', children }: { icon?: Icon; size?: number; tone?: 'blush' | 'red' | 'white' | 'dashed'; children?: ReactNode }) {
  const bg = { blush: colors.blushSoft, red: colors.red, white: colors.white, dashed: 'transparent' }[tone];
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.3,
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: tone === 'dashed' ? 1.2 : 0,
        borderStyle: 'dashed',
        borderColor: colors.tan,
      }}
    >
      {IconCmp ? <IconCmp size={size * 0.45} color={tone === 'red' ? colors.white : colors.red} strokeWidth={2} /> : children}
    </View>
  );
}

/* ---------------- Badge ---------------- */

export function Badge({ label, tone = 'blush' }: { label: string; tone?: 'blush' | 'red' | 'outline' | 'green' | 'dark' }) {
  const map = {
    blush: { bg: colors.blush, fg: colors.red, b: colors.blush },
    red: { bg: colors.red, fg: colors.white, b: colors.red },
    outline: { bg: colors.white, fg: colors.ink, b: colors.tan },
    green: { bg: colors.green, fg: colors.white, b: colors.green },
    dark: { bg: colors.ink, fg: colors.white, b: colors.ink },
  }[tone];
  return (
    <View style={{ backgroundColor: map.bg, borderColor: map.b, borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: 9, paddingVertical: 3 }}>
      <Txt variant="tiny" weight={700} color={map.fg}>
        {label}
      </Txt>
    </View>
  );
}

/* ---------------- Section header ---------------- */

export function SectionHeader({ title, action, onAction, style }: { title: string; action?: string; onAction?: () => void; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.section, style]}>
      <Txt variant="label" color={colors.muted}>
        {title}
      </Txt>
      {action ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <Txt variant="small" weight={700} color={colors.red}>
            {action}
          </Txt>
        </Pressable>
      ) : null}
    </View>
  );
}

/* ---------------- Toggle ---------------- */

export function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Switch
      value={value}
      onValueChange={onChange}
      trackColor={{ true: colors.red, false: colors.tanSoft }}
      thumbColor={colors.white}
      ios_backgroundColor={colors.tanSoft}
    />
  );
}

/* ---------------- Row ---------------- */

export function Row({
  icon,
  leading,
  title,
  subtitle,
  right,
  onPress,
  divider,
  titleColor,
}: {
  icon?: Icon;
  leading?: ReactNode;
  title: string;
  subtitle?: string;
  right?: ReactNode;
  onPress?: () => void;
  divider?: boolean;
  titleColor?: string;
}) {
  const inner = (
    <View style={[styles.row, divider && styles.rowDivider]}>
      {leading ?? (icon ? <IconTile icon={icon} /> : null)}
      <View style={{ flex: 1, gap: 2 }}>
        <Txt variant="h3" color={titleColor}>
          {title}
        </Txt>
        {subtitle ? <Txt variant="small">{subtitle}</Txt> : null}
      </View>
      {right}
    </View>
  );
  return onPress ? (
    <Pressable onPress={onPress} style={({ pressed }) => pressed && { opacity: 0.7 }}>
      {inner}
    </Pressable>
  ) : (
    inner
  );
}

export function Divider() {
  return <View style={{ height: 1, backgroundColor: colors.tanSoft, opacity: 0.7 }} />;
}

/* ---------------- Progress bar ---------------- */

export function ProgressBar({ value }: { value: number }) {
  return (
    <View style={{ height: 4, borderRadius: 2, backgroundColor: colors.tanSoft, overflow: 'hidden' }}>
      <View style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%`, height: 4, backgroundColor: colors.red, borderRadius: 2 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  btn: {
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.card,
    ...cardShadow,
  },
  chip: {
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  section: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.tanSoft,
  },
});
