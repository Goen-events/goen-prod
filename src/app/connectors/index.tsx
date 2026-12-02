import { View } from 'react-native';
import { router } from 'expo-router';
import { ChevronLeft, Plus } from 'lucide-react-native';
import { ConnectorIcon } from '@/components/ConnectorIcon';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Card, IconButton, IconTile, Row, Toggle } from '@/components/ui';
import { connectorCatalogue } from '@/data/seed';
import { useGoen } from '@/data/store';
import type { ConnectorCategory } from '@/data/types';
import { colors } from '@/theme/tokens';

const GROUPS: { key: ConnectorCategory; title: string }[] = [
  { key: 'messaging', title: 'Messaging' },
  { key: 'social', title: 'Social' },
  { key: 'calendar', title: 'Calendar' },
  { key: 'ai', title: 'Assistants' },
];
/** 17 · Connectors: what goen can open or read. Nothing here sends on your behalf. */
export default function Connectors() {
  const { state, actions } = useGoen();
  const added = connectorCatalogue.filter((c) => state.addedApps.includes(c.id));
  return (
    <Screen>
      <View style={{ marginTop: 12 }}>
        <IconButton icon={ChevronLeft} label="Back" onPress={() => router.back()} />
      </View>
      <Txt variant="title" style={{ marginTop: 18 }}>
        Connected apps
      </Txt>
      <Txt color={colors.muted} style={{ marginTop: 6 }}>
        goen opens these apps for you. It never posts or sends messages.
      </Txt>
      {GROUPS.map((g) => {
        const items = state.connectors.filter((c) => c.category === g.key);
        if (!items.length) return null;
        return (
          <View key={g.key} style={{ marginTop: 20, gap: 8 }}>
            <Txt variant="label" color={colors.muted}>
              {g.title}
            </Txt>
            <Card padded={false} style={{ paddingHorizontal: 16 }}>
              {items.map((c, i) => (
                <Row key={c.id} leading={<ConnectorIcon c={c} />} title={c.name} subtitle={c.id === 'whatsapp' ? 'Open chats from reminders. Assistant on WhatsApp is coming soon.' : c.blurb} right={<Toggle value={c.status === 'on'} onChange={(v) => actions.setConnector(c.id, v ? 'on' : 'off')} />} divider={i < items.length - 1} />
              ))}
            </Card>
          </View>
        );
      })}
      {added.length ? (
        <View style={{ marginTop: 20, gap: 8 }}>
          <Txt variant="label" color={colors.muted}>
            Added by you
          </Txt>
          <Card padded={false} style={{ paddingHorizontal: 16 }}>
            {added.map((c, i) => (
              <Row key={c.id} leading={<ConnectorIcon c={c} />} title={c.name} subtitle={c.blurb} right={<Toggle value onChange={() => actions.toggleApp(c.id)} />} divider={i < added.length - 1} />
            ))}
          </Card>
        </View>
      ) : null}
      <Card onPress={() => router.push('/connectors/more')} style={{ marginTop: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <IconTile icon={Plus} tone="dashed" />
        <Txt variant="h3">Add an app</Txt>
      </Card>
    </Screen>
  );
}
