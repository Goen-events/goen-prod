import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Plus, Trash2 } from 'lucide-react-native';
import type { Platform, ProfileLink } from '@/data/types';
import { placeholders, validateLink } from '@/features/profile/validate';
import { colors, fonts, radius } from '@/theme/tokens';
import { PlatformIcon, platformLabel } from './PlatformIcon';
import { Txt } from './Txt';
import { Card, Chip, IconTile } from './ui';

const ADDABLE: Platform[] = ['email', 'website', 'x', 'telegram', 'tiktok', 'wechat'];

/** Inline link fields (WhatsApp, LinkedIn, Instagram…) with Figma 355:1688 validation. */
export function LinkEditor({ links, onChange, removable }: { links: ProfileLink[]; onChange: (l: ProfileLink[]) => void; removable?: boolean }) {
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [adding, setAdding] = useState(false);
  const set = (i: number, value: string) => onChange(links.map((l, j) => (j === i ? { ...l, value } : l)));
  const available = ADDABLE.filter((p) => !links.some((l) => l.platform === p));

  return (
    <View style={{ gap: 12 }}>
      {links.map((l, i) => {
        const err = touched[l.platform] ? validateLink(l.platform, l.value) : null;
        return (
          <View key={l.platform} style={{ gap: 6 }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 14,
                backgroundColor: colors.white,
                borderRadius: 20,
                borderWidth: 1,
                borderColor: err ? colors.red : colors.tanSoft,
                paddingHorizontal: 16,
                paddingVertical: 14,
              }}
            >
              <IconTile size={40}>
                <PlatformIcon platform={l.platform} size={18} />
              </IconTile>
              <View style={{ flex: 1 }}>
                <Txt variant="h3">{platformLabel[l.platform]}</Txt>
                <TextInput
                  value={l.value}
                  onChangeText={(t) => set(i, t)}
                  onBlur={() => setTouched((x) => ({ ...x, [l.platform]: true }))}
                  placeholder={placeholders[l.platform] ?? 'Add a link'}
                  placeholderTextColor={colors.tan}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType={l.platform === 'whatsapp' ? 'phone-pad' : l.platform === 'email' ? 'email-address' : 'default'}
                  accessibilityLabel={platformLabel[l.platform]}
                  style={{ fontFamily: fonts[500], fontSize: 14, color: colors.ink, paddingVertical: 2, outlineStyle: 'none' } as object}
                />
              </View>
              {removable ? (
                <Pressable onPress={() => onChange(links.filter((_, j) => j !== i))} hitSlop={8} accessibilityLabel={`Remove ${platformLabel[l.platform]}`}>
                  <Trash2 size={18} color={colors.muted} />
                </Pressable>
              ) : null}
            </View>
            {err ? (
              <Txt variant="small" color={colors.red} weight={600} style={{ paddingHorizontal: 6 }}>
                {err}
              </Txt>
            ) : null}
          </View>
        );
      })}
      {adding ? (
        <Card style={{ gap: 10 }}>
          <Txt variant="label" color={colors.muted}>
            Pick a platform
          </Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {available.map((p) => (
              <Chip
                key={p}
                label={platformLabel[p]}
                onPress={() => {
                  onChange([...links, { platform: p, value: '' }]);
                  setAdding(false);
                }}
              />
            ))}
          </View>
        </Card>
      ) : available.length ? (
        <Pressable
          onPress={() => setAdding(true)}
          style={{ height: 54, borderRadius: radius.card, borderWidth: 1.2, borderStyle: 'dashed', borderColor: colors.tan, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}
        >
          <Plus size={18} color={colors.ink} />
          <Txt variant="bodyStrong">Add another link</Txt>
        </Pressable>
      ) : null}
    </View>
  );
}

export const linksValid = (links: ProfileLink[]) => links.every((l) => !validateLink(l.platform, l.value));
