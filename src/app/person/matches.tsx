import { View } from 'react-native';
import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { MatchReview, useReviewCount } from '@/components/MatchReview';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { IconButton } from '@/components/ui';
import { colors } from '@/theme/tokens';

/** "Review the rest later in People": the same Link / Not them / Undo list as onboarding. */
export default function Matches() {
  const { reviewed, total } = useReviewCount();
  return (
    <Screen>
      <View style={{ marginTop: 12 }}>
        <IconButton icon={ChevronLeft} label="Back" onPress={() => router.back()} />
      </View>
      <View style={{ gap: 8, marginTop: 18, marginBottom: 16 }}>
        <Txt variant="title">Is this the same person?</Txt>
        <Txt color={colors.muted}>
          Your phone contact is the main record. Nothing links without you. {reviewed} of {total} reviewed.
        </Txt>
      </View>
      <MatchReview only="pending" />
    </Screen>
  );
}
