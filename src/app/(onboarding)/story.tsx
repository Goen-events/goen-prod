import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Sparkle } from 'lucide-react-native';
import { Field } from '@/components/Field';
import { OnbHeader, StepIntro } from '@/components/OnbHeader';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Button } from '@/components/ui';
import { useGoen } from '@/data/store';
import { ONB, saveAndExit } from '@/features/onboarding/flow';
import { colors, radius } from '@/theme/tokens';

/** Onboarding 3 · Your story: headline (60) and short bio (160) with counters. */
export default function YourStory() {
  const { state, actions } = useGoen();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const next = () => (from === 'review' ? router.back() : router.push('/photo'));
  const [headline, setHeadline] = useState(state.profile.headline);
  const [bio, setBio] = useState(state.profile.bio);
  const save = () => actions.updateProfile({ headline: headline.trim(), bio: bio.trim() });
  return (
    <Screen
      header={<OnbHeader title="Your story" {...ONB.story} onRight={() => { save(); saveAndExit(actions.finishOnboarding); }} />}
      footer={
        <>
          <Button label="Continue" onPress={() => { save(); next(); }} />
          {from === 'review' ? null : <Button label="Skip for now" kind="ghost" size="md" onPress={next} />}
        </>
      }
    >
      <StepIntro title="How do you show up?" body="A clear headline and a short bio help new connections remember you." />
      <View style={{ gap: 18 }}>
        <Field label="Headline" value={headline} onChangeText={(t) => setHeadline(t.slice(0, 60))} placeholder="Founder, Goen" hint={`${headline.length} / 60 characters`} />
        <Field label="Short bio" value={bio} onChangeText={(t) => setBio(t.slice(0, 160))} placeholder="What you do, then what you care about." multiline hint={`${bio.length} / 160 characters`} />
        <View style={{ flexDirection: 'row', gap: 10, backgroundColor: colors.blushSoft, borderRadius: radius.md, padding: 14, alignItems: 'center' }}>
          <Sparkle size={16} color={colors.red} />
          <Txt variant="small" color={colors.deep} style={{ flex: 1 }}>
            Tip: lead with what you do, then what you care about.
          </Txt>
        </View>
      </View>
    </Screen>
  );
}
