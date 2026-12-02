import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Check } from 'lucide-react-native';
import { Logo } from '@/components/Logo';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Button, Card } from '@/components/ui';
import { useGoen } from '@/data/store';
import { clock, dayNum, monthShort, weekday } from '@/data/time';
import { colors } from '@/theme/tokens';

/**
 * Public pick-a-time page (web). Shows only the offered slots, place and note:
 * never the proposer's calendar, notes or contacts. Picking sends no invite.
 */
export default function PickATime() {
  const { token } = useLocalSearchParams<{ token: string }>();
  const { state, actions } = useGoen();
  const t = state.timeOptions.find((x) => x.publicToken === token);
  const [sel, setSel] = useState<number | null>(t?.pickedIndex ?? null);
  const [done, setDone] = useState(t?.pickedIndex != null);
  const who = `${state.profile.firstName}`;

  if (!t)
    return (
      <Screen>
        <View style={{ alignItems: 'center', gap: 12, marginTop: 80 }}>
          <Logo />
          <Txt variant="h2" align="center">
            This link has expired
          </Txt>
          <Txt align="center" color={colors.muted}>
            Ask for a new set of times.
          </Txt>
        </View>
      </Screen>
    );

  const offered = t.slots.map((s, i) => ({ ...s, i })).filter((s) => s.selected);

  return (
    <Screen footer={done ? undefined : <Button label="Pick this time" disabled={sel == null} onPress={() => sel != null && (actions.pickTime(t.publicToken, sel), setDone(true))} />}>
      <View style={{ alignItems: 'center', marginTop: 28 }}>
        <Logo />
      </View>
      <Txt variant="eyebrow" align="center" style={{ marginTop: 20 }}>
        {t.title}
      </Txt>
      <Txt variant="title" align="center" style={{ marginTop: 6 }}>
        {done ? 'Thanks, that’s sent' : `Pick a time with ${who}`}
      </Txt>
      {t.place ? (
        <Txt align="center" color={colors.muted} style={{ marginTop: 6 }}>
          {t.place}
        </Txt>
      ) : null}
      {t.note ? (
        <Card style={{ marginTop: 16 }}>
          <Txt>{t.note}</Txt>
        </Card>
      ) : null}
      <View style={{ gap: 10, marginTop: 18 }}>
        {offered.map((s) => {
          const on = sel === s.i;
          return (
            <Pressable key={s.start} disabled={done} onPress={() => setSel(s.i)} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 20, backgroundColor: on ? colors.blushSoft : colors.white, borderWidth: 1.5, borderColor: on ? colors.red : 'transparent', opacity: done && !on ? 0.45 : 1 }}>
              <Txt variant="h3" style={{ width: 92 }}>
                {weekday(s.start)} {dayNum(s.start)} {monthShort(s.start)}
              </Txt>
              <Txt style={{ flex: 1 }}>
                {clock(s.start)} – {clock(s.end)}
              </Txt>
              {on ? <Check size={18} color={colors.red} strokeWidth={3} /> : null}
            </Pressable>
          );
        })}
      </View>
      {done ? (
        <Txt variant="small" align="center" style={{ marginTop: 16 }}>
          {who} will add it to their calendar and confirm with you.
        </Txt>
      ) : null}
    </Screen>
  );
}
