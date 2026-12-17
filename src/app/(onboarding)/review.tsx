import { Pressable, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { Eye } from 'lucide-react-native';
import { OnbHeader } from '@/components/OnbHeader';
import { platformLabel } from '@/components/PlatformIcon';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Avatar, Button } from '@/components/ui';
import { useGoen } from '@/data/store';
import { ONB, saveAndExit } from '@/features/onboarding/flow';
import { colors, radius } from '@/theme/tokens';

/** 5b · Review profile (Figma 355:1731). Each line has Edit, which goes back to that step. */
export default function ReviewProfile() {
  const { state, actions } = useGoen();
  const p = state.profile;
  const name = `${p.firstName} ${p.lastName}`.trim();
  const rows: { label: string; value: string; href: Href }[] = [
    { label: 'Headline', value: p.headline || 'Not added yet', href: '/story' },
    { label: 'Location', value: [p.city, p.cityRegion].filter(Boolean).join(', ') || 'Not added yet', href: '/name' },
    { label: 'Bio', value: p.bio || 'Not added yet', href: '/story' },
    { label: 'Social links', value: p.links.filter((l) => l.value).map((l) => platformLabel[l.platform]).join(', ') || 'None yet', href: '/links' },
  ];
  return (
    <Screen
      header={<OnbHeader title="Review profile" {...ONB.review} onRight={() => saveAndExit(actions.finishOnboarding)} />}
      footer={<Button label="Looks good, make my card" onPress={() => router.push('/card')} />}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 28, marginBottom: 12 }}>
        <Avatar name={name || 'You'} size={84} solid photo={p.useInitials ? null : p.photo} ring />
        <View style={{ flex: 1, gap: 4 }}>
          <Txt variant="h1">{name || 'Your name'}</Txt>
          <Txt variant="eyebrow" color={colors.ink}>
            {p.headline}
          </Txt>
        </View>
      </View>
      {rows.map((r) => (
        <View key={r.label} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.tanSoft }}>
          <View style={{ flex: 1, gap: 4 }}>
            <Txt variant="label">{r.label}</Txt>
            <Txt color={r.value.startsWith('Not') || r.value === 'None yet' ? colors.muted : colors.ink}>{r.value}</Txt>
          </View>
          <Pressable onPress={() => router.push(`${r.href}?from=review` as Href)} hitSlop={8}>
            <Txt variant="small" weight={800} color={colors.ink}>
              Edit
            </Txt>
          </Pressable>
        </View>
      ))}
      <View style={{ flexDirection: 'row', gap: 10, backgroundColor: colors.greenSoft, borderRadius: radius.md, padding: 14, marginTop: 18, alignItems: 'center' }}>
        <Eye size={16} color={colors.green} />
        <Txt variant="small" color={colors.green} style={{ flex: 1 }}>
          This is your master profile. Cards only show details you select.
        </Txt>
      </View>
    </Screen>
  );
}
