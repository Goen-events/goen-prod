import { View } from 'react-native';
import { router } from 'expo-router';
import { MatchReview, useReviewCount } from '@/components/MatchReview';
import { OnbHeader, StepIntro } from '@/components/OnbHeader';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Badge, Button } from '@/components/ui';
import { useGoen } from '@/data/store';
import { ONB } from '@/features/onboarding/flow';
import { colors, radius } from '@/theme/tokens';

/** Onboarding 10 · Link profiles to contacts (YOUR NETWORK 3/3). */
export default function MatchProfiles() {
  const { actions } = useGoen();
  const { reviewed, total } = useReviewCount();
  const done = () => {
    actions.finishOnboarding();
    router.replace('/today');
  };
  return (
    <Screen
      header={<OnbHeader title="Match profiles" right="Skip" {...ONB.match} onRight={done} />}
      footer={
        <>
          <Button label="Continue" onPress={done} />
          <Button label="Review the rest later in People" kind="ghost" size="md" onPress={done} />
        </>
      }
    >
      <StepIntro title="Is this the same person?" body="Your phone contact is the main record. Link the profiles that belong to them. Nothing links without you." />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 }}>
        <Txt variant="label" color={colors.muted}>
          Suggested matches
        </Txt>
        <Txt variant="tiny" weight={600}>
          {reviewed} of {total} reviewed
        </Txt>
      </View>
      <MatchReview />
      <View style={{ flexDirection: 'row', gap: 10, backgroundColor: '#f1ebe5', borderRadius: radius.md, padding: 14, marginTop: 14, alignItems: 'flex-start' }}>
        <Badge label="SOON" tone="outline" />
        <Txt variant="small" style={{ flex: 1 }}>
          When you and a contact add each other on goen, all their platforms fill in on their own. No matching needed.
        </Txt>
      </View>
    </Screen>
  );
}
