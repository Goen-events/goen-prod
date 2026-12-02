import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { colors, MAX_WIDTH, space } from '@/theme/tokens';

/**
 * Standard page: cream background, phone-width column (centred on web/desktop),
 * scrollable body and an optional footer pinned to the bottom (primary buttons).
 */
export function Screen({
  children,
  footer,
  header,
  scroll = true,
  bg = colors.cream,
  padded = true,
  dark = false,
  contentStyle,
  bottomInset = 0,
  edgeTop = false,
}: {
  children: ReactNode;
  footer?: ReactNode;
  header?: ReactNode;
  scroll?: boolean;
  bg?: string;
  padded?: boolean;
  dark?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  /** extra bottom space (e.g. for the floating tab bar) */
  bottomInset?: number;
  /** draw content under the status bar (dark headers handle the inset themselves) */
  edgeTop?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const pad = padded ? { paddingHorizontal: space.gutter } : null;
  const body = scroll ? (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={[pad, { paddingBottom: 24 + bottomInset }, contentStyle]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[{ flex: 1 }, pad, contentStyle]}>{children}</View>
  );

  return (
    <View style={[styles.outer, { backgroundColor: bg }]}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[styles.column, { paddingTop: edgeTop ? 0 : insets.top }]}>
        {header}
        {body}
        {footer ? <View style={[pad, { paddingBottom: Math.max(insets.bottom, 16) + 4, paddingTop: 8, gap: 10 }]}>{footer}</View> : null}
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: { flex: 1, alignItems: 'center' },
  column: { flex: 1, width: '100%', maxWidth: MAX_WIDTH },
});
