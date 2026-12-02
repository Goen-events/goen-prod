import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Eye, EyeOff } from 'lucide-react-native';
import { LinkEditor, linksValid } from '@/components/LinkEditor';
import { PlatformIcon, platformLabel } from '@/components/PlatformIcon';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Button, Card } from '@/components/ui';
import { useGoen } from '@/data/store';
import { colors } from '@/theme/tokens';

/** Your links: edit, add, remove, and hide a link from every card without deleting it. */
export default function ProfileLinks() {
  const { state, actions } = useGoen();
  const [links, setLinks] = useState(state.profile.links);
  const dirty = JSON.stringify(links) !== JSON.stringify(state.profile.links);

  return (
    <Screen
      header={
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: 16 }}>
          <Pressable onPress={() => router.back()} hitSlop={10} style={{ width: 70 }}>
            <Txt weight={500} color={colors.muted}>
              Cancel
            </Txt>
          </Pressable>
          <Txt variant="h3">Your links</Txt>
          <View style={{ width: 70 }} />
        </View>
      }
      footer={
        <Button
          label="Save links"
          disabled={!dirty || !linksValid(links)}
          onPress={() => {
            actions.updateProfile({ links });
            router.back();
          }}
        />
      }
    >
      <Txt color={colors.muted} style={{ marginTop: 18, marginBottom: 16 }}>
        Each card picks from these. Hidden links stay saved but don’t show on any card.
      </Txt>
      <LinkEditor links={links} onChange={setLinks} removable />
      {links.length ? (
        <Card style={{ marginTop: 20, gap: 4 }}>
          <Txt variant="label" color={colors.muted}>
            Show on cards
          </Txt>
          {links.map((l, i) => (
            <Pressable key={l.platform} onPress={() => setLinks(links.map((x, j) => (j === i ? { ...x, hidden: !x.hidden } : x)))} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 }}>
              <PlatformIcon platform={l.platform} size={18} />
              <Txt variant="bodyStrong" style={{ flex: 1, opacity: l.hidden ? 0.5 : 1 }}>
                {platformLabel[l.platform]}
              </Txt>
              {l.hidden ? <EyeOff size={18} color={colors.muted} /> : <Eye size={18} color={colors.red} />}
            </Pressable>
          ))}
        </Card>
      ) : null}
    </Screen>
  );
}
