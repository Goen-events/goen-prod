import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Check } from 'lucide-react-native';
import { Logo } from '@/components/Logo';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Button, Card } from '@/components/ui';
import { useGoen } from '@/data/store';
import { callFunction } from '@/data/supabase';
import { clock, dayNum, monthShort, weekday } from '@/data/time';
import { colors } from '@/theme/tokens';

type Offer = { title: string; place?: string | null; note?: string | null; from?: string; picked: number | null; slots: { start: string; end: string; i: number }[] };

/**
 * Public pick-a-time page (web). Shows only the offered slots, place and note:
 * never the proposer's calendar, notes or contacts. Picking sends no invite.
 * Live: the `pick-time` function (GET to load, POST to pick; the first pick wins).
 */
export default function PickATime() {
  const { token } = useLocalSearchParams<{ token: string }>();
  const { state, actions } = useGoen();
  const demo = !!state.session.demo;
  const local = demo ? state.timeOptions.find((x) => x.publicToken === token) : undefined;
  const [offer, setOffer] = useState<Offer | null | undefined>(
    local
      ? { title: local.title, place: local.place, note: local.note, from: state.profile.firstName, picked: local.pickedIndex ?? null, slots: local.slots.map((s, i) => ({ ...s, i })).filter((_, i) => local.slots[i].selected) }
      : demo
        ? null
        : undefined,
  );
  const [sel, setSel] = useState<number | null>(offer?.picked ?? null);
  const [done, setDone] = useState(offer?.picked != null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);

  useEffect(() => {
    if (demo || !token) return;
    let alive = true;
    callFunction<Offer>(`pick-time?token=${encodeURIComponent(token)}`, undefined, 'GET')
      .then((o) => {
        if (!alive) return;
        setOffer(o);
        setSel(o.picked);
        setDone(o.picked != null);
      })
      .catch(() => alive && setOffer(null));
    return () => {
      alive = false;
    };
  }, [demo, token]);

  if (offer === undefined)
    return (
      <View style={{ flex: 1, backgroundColor: colors.cream, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.red} />
      </View>
    );

  if (!offer)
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

  const who = offer.from || 'them';
  const pick = async () => {
    if (sel == null) return;
    if (local) {
      actions.pickTime(local.publicToken, sel);
      setDone(true);
      return;
    }
    setBusy(true);
    setFailed(null);
    try {
      await callFunction('pick-time?token=' + encodeURIComponent(token), { index: sel });
      setDone(true);
    } catch (e) {
      setFailed((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen footer={done ? undefined : <Button label={busy ? 'Sending…' : 'Pick this time'} disabled={sel == null || busy} onPress={pick} />}>
      <View style={{ alignItems: 'center', marginTop: 28 }}>
        <Logo />
      </View>
      <Txt variant="eyebrow" align="center" style={{ marginTop: 20 }}>
        {offer.title}
      </Txt>
      <Txt variant="title" align="center" style={{ marginTop: 6 }}>
        {done ? 'Thanks, that’s sent' : `Pick a time with ${who}`}
      </Txt>
      {offer.place ? (
        <Txt align="center" color={colors.muted} style={{ marginTop: 6 }}>
          {offer.place}
        </Txt>
      ) : null}
      {offer.note ? (
        <Card style={{ marginTop: 16 }}>
          <Txt>{offer.note}</Txt>
        </Card>
      ) : null}
      <View style={{ gap: 10, marginTop: 18 }}>
        {offer.slots.map((s) => {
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
      {failed ? (
        <Txt variant="small" weight={700} color={colors.red} align="center" style={{ marginTop: 14 }}>
          {failed}
        </Txt>
      ) : null}
      {done ? (
        <Txt variant="small" align="center" style={{ marginTop: 16 }}>
          {who} will add it to their calendar and confirm with you.
        </Txt>
      ) : null}
    </Screen>
  );
}
