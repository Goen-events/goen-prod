import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Camera, ImageIcon } from 'lucide-react-native';
import { OnbHeader, StepIntro } from '@/components/OnbHeader';
import { Screen } from '@/components/Screen';
import { Avatar, Button } from '@/components/ui';
import { useState } from 'react';
import { useGoen } from '@/data/store';
import { notify } from '@/features/dialog';
import { choosePhoto } from '@/features/profile/photo';
import { ONB, saveAndExit } from '@/features/onboarding/flow';
import { colors } from '@/theme/tokens';

/** Onboarding 4 · Profile photo: library or camera, uploaded to Supabase Storage. */
export default function ProfilePhoto() {
  const { state, actions } = useGoen();
  const { from } = useLocalSearchParams<{ from?: string }>();
  // Opened from Edit profile: a standalone photo picker, not the next onboarding step.
  const standalone = from === 'profile';
  const p = state.profile;
  const name = `${p.firstName} ${p.lastName}`.trim() || 'You';
  const hasPhoto = !!p.photo && !p.useInitials;
  const [busy, setBusy] = useState(false);
  const pick = async (source: 'library' | 'camera') => {
    setBusy(true);
    try {
      const url = await choosePhoto(state.session.demo ? undefined : state.session.userId, source);
      if (url) actions.updateProfile({ photo: url, useInitials: false });
    } catch (e) {
      notify('Couldn’t upload that photo', (e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Screen
      header={standalone ? <OnbHeader title="Profile photo" right={null} /> : <OnbHeader title="Profile photo" {...ONB.photo} onRight={() => saveAndExit(actions.finishOnboarding)} />}
      footer={
        <>
          <Button label={standalone ? 'Done' : 'Continue'} onPress={() => (standalone ? router.back() : router.push('/links'))} />
          {standalone ? (
            hasPhoto ? <Button label="Remove photo, use my initials" kind="ghost" size="md" onPress={() => actions.updateProfile({ useInitials: true, photo: null })} /> : null
          ) : (
          <Button
            label="Skip for now, use my initials"
            kind="ghost"
            size="md"
            onPress={() => {
              actions.updateProfile({ useInitials: true, photo: null });
              router.push('/links');
            }}
          />
          )}
        </>
      }
    >
      <View style={{ alignItems: 'center', marginTop: 32 }}>
        <View style={{ padding: 8, borderRadius: 999, backgroundColor: colors.white, boxShadow: '0px 12px 30px rgba(31,30,27,0.12)' }}>
          <Avatar name={name} size={176} solid photo={hasPhoto ? p.photo : null} />
        </View>
      </View>
      <StepIntro
        title={hasPhoto ? `Looking good, ${p.firstName || 'you'}.` : 'Add a photo.'}
        body="Pick a clear photo with your face centred. People spot you faster at events."
      />
      <View style={{ gap: 12 }}>
        <Button label={busy ? 'Uploading…' : hasPhoto ? 'Choose another photo' : 'Choose a photo'} kind="secondary" icon={ImageIcon} disabled={busy} onPress={() => pick('library')} />
        <Button label="Take a new photo" kind="secondary" icon={Camera} disabled={busy} onPress={() => pick('camera')} />
      </View>
    </Screen>
  );
}
