import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { LinkEditor, linksValid } from '@/components/LinkEditor';
import { OnbHeader, StepIntro } from '@/components/OnbHeader';
import { Screen } from '@/components/Screen';
import { Button } from '@/components/ui';
import { useGoen } from '@/data/store';
import type { ProfileLink } from '@/data/types';
import { ONB, saveAndExit } from '@/features/onboarding/flow';

/** Onboarding 5 · Your links. WhatsApp, LinkedIn, Instagram as inline fields, blank with placeholders. */
export default function YourLinks() {
  const { state, actions } = useGoen();
  const { from } = useLocalSearchParams<{ from?: string }>();
  // Start from links already saved (coming back from Review), plus blank WhatsApp / LinkedIn / Instagram rows.
  const [links, setLinks] = useState<ProfileLink[]>(() => {
    const saved = state.profile.links.filter((l) => l.value.trim());
    const blank = (platform: ProfileLink['platform'], value = ''): ProfileLink[] => (saved.some((l) => l.platform === platform) ? [] : [{ platform, value }]);
    return [...blank('whatsapp', state.profile.phone ?? ''), ...blank('linkedin'), ...blank('instagram'), ...saved];
  });
  const save = () => actions.updateProfile({ links: links.filter((l) => l.value.trim()) });
  const ok = linksValid(links);
  return (
    <Screen
      header={<OnbHeader title="Your links" {...ONB.links} onRight={() => { save(); saveAndExit(actions.finishOnboarding); }} />}
      footer={<Button label="Continue" disabled={!ok} onPress={() => { save(); if (from === 'review') router.back(); else router.push('/review'); }} />}
    >
      <StepIntro title="Where can people find you?" body="Type them in here. You choose which ones show on each card." />
      <LinkEditor links={links} onChange={setLinks} />
    </Screen>
  );
}
