import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { colors, space } from '@/theme/tokens';
import { Txt } from './Txt';
import { ProgressBar } from './ui';

/**
 * Onboarding header: "Back" left, centred title, "Save & exit"/"Skip" right,
 * then an eyebrow with a counter and a 4px progress bar.
 */
export function OnbHeader({
  title,
  right = 'Save & exit',
  onRight,
  section,
  step,
  of,
  onBack,
  hideBack,
}: {
  title?: string;
  right?: string | null;
  onRight?: () => void;
  section?: string;
  step?: number;
  of?: number;
  onBack?: () => void;
  hideBack?: boolean;
}) {
  return (
    <View style={{ paddingHorizontal: space.gutter, paddingTop: 16, gap: 18 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 28 }}>
        <Pressable hitSlop={10} onPress={onBack ?? (() => (router.canGoBack() ? router.back() : null))} style={{ minWidth: 80, opacity: hideBack ? 0 : 1 }} disabled={hideBack}>
          <Txt variant="body" weight={500} color={colors.muted}>
            Back
          </Txt>
        </Pressable>
        <Txt variant="h3" align="center" style={{ flex: 1 }}>
          {title}
        </Txt>
        <Pressable hitSlop={10} onPress={onRight} style={{ minWidth: 80, alignItems: 'flex-end' }}>
          {right ? (
            <Txt variant="body" weight={600}>
              {right}
            </Txt>
          ) : null}
        </Pressable>
      </View>
      {section && step && of ? (
        <View style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Txt variant="eyebrow" color={colors.ink}>
              {section}
            </Txt>
            <Txt variant="tiny" weight={600}>
              {step}/{of}
            </Txt>
          </View>
          <ProgressBar value={step / of} />
        </View>
      ) : null}
    </View>
  );
}

/** Big question heading + sub copy used at the top of onboarding steps. */
export function StepIntro({ title, body }: { title: string; body?: string }) {
  return (
    <View style={{ gap: 8, marginTop: 28, marginBottom: 22 }}>
      <Txt variant="title">{title}</Txt>
      {body ? <Txt color={colors.muted}>{body}</Txt> : null}
    </View>
  );
}
