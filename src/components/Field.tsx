import { forwardRef, type ReactNode } from 'react';
import { StyleSheet, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';
import { colors, fonts, radius } from '@/theme/tokens';
import { Txt } from './Txt';

type Props = TextInputProps & {
  label?: string;
  hint?: string;
  error?: string | null;
  left?: ReactNode;
  right?: ReactNode;
  focused?: boolean;
  multiline?: boolean;
  underline?: boolean;
};

export const Field = forwardRef<TextInputInstance, Props>(function Field(
  { label, hint, error, left, right, focused, multiline, underline, style, ...rest },
  ref,
) {
  return (
    <View style={{ gap: 8 }}>
      {label ? (
        <Txt variant="label" color={underline ? colors.red : colors.ink}>
          {label}
        </Txt>
      ) : null}
      <View
        style={[
          underline ? styles.underline : styles.box,
          multiline && !underline && { minHeight: 104, alignItems: 'flex-start', paddingTop: 14 },
          (focused || error) && !underline && { borderColor: error ? colors.red : colors.red },
        ]}
      >
        {left}
        <TextInput
          ref={ref}
          placeholderTextColor={colors.tan}
          multiline={multiline}
          style={[styles.input, multiline && { textAlignVertical: 'top' }, style]}
          {...rest}
        />
        {right}
      </View>
      {error ? (
        <Txt variant="small" color={colors.red} weight={600}>
          {error}
        </Txt>
      ) : hint ? (
        <Txt variant="small">{hint}</Txt>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  box: {
    minHeight: 54,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.tanSoft,
    backgroundColor: colors.white,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  underline: {
    borderBottomWidth: 1,
    borderBottomColor: colors.tanSoft,
    paddingBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    fontFamily: fonts[500],
    fontSize: 16,
    color: colors.ink,
    paddingVertical: 0,
    outlineStyle: 'none',
  } as object,
});
