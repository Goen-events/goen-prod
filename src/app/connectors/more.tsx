import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Check, ChevronLeft, Search } from 'lucide-react-native';
import { ConnectorIcon } from '@/components/ConnectorIcon';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Card, Chip, IconButton, Row } from '@/components/ui';
import { connectorCatalogue } from '@/data/seed';
import { useGoen } from '@/data/store';
import type { ConnectorCategory } from '@/data/types';
import { colors, fonts, radius } from '@/theme/tokens';

const CATS: { key: ConnectorCategory | 'all'; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'messaging', label: 'Messaging' },
  { key: 'social', label: 'Social' },
  { key: 'work', label: 'Work' },
  { key: 'calendar', label: 'Calendar' },
  { key: 'events', label: 'Events' },
];

/** 17b · Add an app: searchable catalogue. */
export default function ConnectorsMore() {
  const { state, actions } = useGoen();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<ConnectorCategory | 'all'>('all');
  const list = connectorCatalogue.filter((c) => (cat === 'all' || c.category === cat) && c.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <Screen>
      <View style={{ marginTop: 12 }}>
        <IconButton icon={ChevronLeft} label="Back" onPress={() => router.back()} />
      </View>
      <Txt variant="title" style={{ marginTop: 18 }}>
        Add an app
      </Txt>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.white, borderRadius: radius.md, paddingHorizontal: 14, height: 48, marginTop: 16 }}>
        <Search size={16} color={colors.muted} />
        <TextInput value={q} onChangeText={setQ} placeholder="Search apps" placeholderTextColor={colors.tan} style={{ flex: 1, fontFamily: fonts[500], fontSize: 15, color: colors.ink, outlineStyle: 'none' } as object} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
        {CATS.map((c) => (
          <Chip key={c.key} small label={c.label} selected={cat === c.key} onPress={() => setCat(c.key)} />
        ))}
      </View>
      <Card padded={false} style={{ paddingHorizontal: 16, marginTop: 16 }}>
        {list.map((c, i) => {
          const on = state.addedApps.includes(c.id);
          return (
            <Row
              key={c.id}
              leading={<ConnectorIcon c={c} />}
              title={c.name}
              subtitle={c.blurb}
              divider={i < list.length - 1}
              right={
                <Pressable onPress={() => actions.toggleApp(c.id)} style={{ height: 34, borderRadius: 999, paddingHorizontal: 14, backgroundColor: on ? colors.ink : colors.blushSoft, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  {on ? <Check size={14} color={colors.white} /> : null}
                  <Txt variant="small" weight={700} color={on ? colors.white : colors.red}>
                    {on ? 'Added' : 'Add'}
                  </Txt>
                </Pressable>
              }
            />
          );
        })}
        {!list.length ? (
          <Txt variant="small" style={{ paddingVertical: 16 }}>
            No apps match “{q}”.
          </Txt>
        ) : null}
      </Card>
    </Screen>
  );
}
