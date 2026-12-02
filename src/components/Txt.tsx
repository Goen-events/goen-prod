import { StyleSheet, Text, type TextProps, type TextStyle } from 'react-native';
import { colors, fonts, type Weight } from '@/theme/tokens';

type Variant = 'title' | 'h1' | 'h2' | 'h3' | 'body' | 'bodyStrong' | 'small' | 'tiny' | 'eyebrow' | 'label';

type Props = TextProps & {
  variant?: Variant;
  color?: string;
  weight?: Weight;
  align?: TextStyle['textAlign'];
};

const variants: Record<Variant, TextStyle & { w: Weight }> = {
  title: { fontSize: 30, lineHeight: 34, letterSpacing: -1, w: 800 },
  h1: { fontSize: 26, lineHeight: 31, letterSpacing: -0.8, w: 800 },
  h2: { fontSize: 20, lineHeight: 25, letterSpacing: -0.4, w: 800 },
  h3: { fontSize: 16, lineHeight: 21, letterSpacing: -0.2, w: 700 },
  body: { fontSize: 15, lineHeight: 21, w: 400 },
  bodyStrong: { fontSize: 15, lineHeight: 21, w: 700 },
  small: { fontSize: 13, lineHeight: 18, w: 500 },
  tiny: { fontSize: 11.5, lineHeight: 15, w: 500 },
  eyebrow: { fontSize: 11, lineHeight: 14, letterSpacing: 1.1, textTransform: 'uppercase', w: 800 },
  label: { fontSize: 11, lineHeight: 14, letterSpacing: 1.1, textTransform: 'uppercase', w: 700 },
};

export function Txt({ variant = 'body', color, weight, align, style, ...rest }: Props) {
  const { w, ...v } = variants[variant];
  const defaultColor = variant === 'eyebrow' ? colors.red : variant === 'small' || variant === 'tiny' ? colors.muted : colors.ink;
  return (
    <Text
      {...rest}
      style={[
        styles.base,
        v,
        { fontFamily: fonts[weight ?? w], color: color ?? defaultColor },
        align ? { textAlign: align } : null,
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({ base: { includeFontPadding: false } });
