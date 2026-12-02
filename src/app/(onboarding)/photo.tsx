import { View } from 'react-native';
import { router } from 'expo-router';
import { Camera, ImageIcon } from 'lucide-react-native';
import { OnbHeader, StepIntro } from '@/components/OnbHeader';
import { Screen } from '@/components/Screen';
import { Avatar, Button } from '@/components/ui';
import { images } from '@/data/seed';
import { useGoen } from '@/data/store';
import { ONB, saveAndExit } from '@/features/onboarding/flow';
import { colors } from '@/theme/tokens';

/**
 * Onboarding 4 · Profile photo. Phase 2 wires expo-image-picker (library + camera)
 * and uploads to Supabase Storage. Phase 1 uses the design photo.
 */
export default function ProfilePhoto() {
  const { state, actions } = useGoen();
  const p = state.profile;
  const name = `${p.firstName} ${p.lastName}`.trim() || 'You';
  const hasPhoto = !!p.photo && !p.useInitials;
  return (
    <Screen
      header={<OnbHeader title="Profile photo" {...ONB.photo} onRight={() => saveAndExit(actions.finishOnboarding)} />}
      footer={
        <>
          <Button label="Continue" onPress={() => router.push('/links')} />
          <Button
            label="Skip for now, use my initials"
            kind="ghost"
            size="md"
            onPress={() => {
              actions.updateProfile({ useInitials: true, photo: null });
              router.push('/links');
            }}
          />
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
        <Button label={hasPhoto ? 'Choose another photo' : 'Choose a photo'} kind="secondary" icon={ImageIcon} onPress={() => actions.updateProfile({ photo: images.mia, useInitials: false })} />
        <Button label="Take a new photo" kind="secondary" icon={Camera} onPress={() => actions.updateProfile({ photo: images.mia, useInitials: false })} />
      </View>
    </Screen>
  );
}
