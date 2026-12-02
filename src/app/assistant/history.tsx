import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronLeft, MessageCircle, Mic, ScanLine, Search } from 'lucide-react-native';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Badge, Card, IconButton, IconTile } from '@/components/ui';
import { useGoen } from '@/data/store';
import { clock, dayDiff, shortDate } from '@/data/time';
import type { Capture } from '@/data/types';
import { colors, fonts, radius } from '@/theme/tokens';

/** 10b · Assistant history: grouped by day and event, with reminder and note counts. Searchable. */
export default function AssistantHistory() {
  const { state } = useGoen();
  const [q, setQ] = useState('');
  const query = q.trim().toLowerCase();
  const items = state.captures.filter((c) => !query || `${c.title} ${c.quote}`.toLowerCase().includes(query));

  const groups = new Map<string, Capture[]>();
  for (const c of items) {
    const ev = state.events.find((e) => e.id === c.eventId);
    const d = dayDiff(c.at);
    const day = d === 0 ? 'Today' : d === -1 ? 'Last night' : shortDate(c.at);
    const key = ev ? `${day} · ${ev.name}` : day;
    groups.set(key, [...(groups.get(key) ?? []), c]);
  }

  return (
    <Screen
      header={
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 12 }}>
          <IconButton icon={ChevronLeft} label="Back" onPress={() => router.back()} />
          <Txt variant="h3" align="center" style={{ flex: 1, fontSize: 17 }}>
            History
          </Txt>
          <View style={{ width: 44 }} />
        </View>
      }
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.white, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.tanSoft, paddingHorizontal: 16, height: 50, marginTop: 16 }}>
        <Search size={18} color={colors.muted} />
        <TextInput value={q} onChangeText={setQ} placeholder="Search what you told goen" placeholderTextColor={colors.tan} style={{ flex: 1, fontFamily: fonts[500], fontSize: 15, color: colors.ink, outlineStyle: 'none' } as object} />
      </View>
      {[...groups.entries()].map(([label, caps]) => (
        <View key={label} style={{ marginTop: 22, gap: 10 }}>
          <Txt variant="label" color={colors.muted}>
            {label}
          </Txt>
          <Card padded={false}>
            {caps.map((c, i) => (
              <View key={c.id} style={{ flexDirection: 'row', gap: 12, padding: 16, borderTopWidth: i ? 1 : 0, borderTopColor: colors.tanSoft }}>
                <IconTile icon={c.source === 'scan' ? ScanLine : c.source === 'voice' ? Mic : MessageCircle} size={34} />
                <View style={{ flex: 1, gap: 6 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Txt variant="h3" style={{ flex: 1 }}>
                      {c.title}
                    </Txt>
                    <Txt variant="tiny">{clock(c.at)}</Txt>
                  </View>
                  <Txt variant="small">“{c.quote}”</Txt>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    {c.reminderIds.length ? <Badge label={`${c.reminderIds.length} reminder${c.reminderIds.length > 1 ? 's' : ''}`} /> : null}
                    {c.noteIds.length ? <Badge label={`${c.noteIds.length} note${c.noteIds.length > 1 ? 's' : ''}`} tone="outline" /> : null}
                  </View>
                </View>
              </View>
            ))}
          </Card>
        </View>
      ))}
      {!items.length ? (
        <Txt variant="small" align="center" style={{ marginTop: 30 }}>
          Nothing matches “{q}”.
        </Txt>
      ) : null}
      <Pressable onPress={() => router.back()}>
        <Txt variant="small" align="center" style={{ marginTop: 22 }}>
          Notes you capture in the app show here.
        </Txt>
      </Pressable>
    </Screen>
  );
}
