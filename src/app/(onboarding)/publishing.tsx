import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Svg, { Circle } from 'react-native-svg';
import { CheckCircle2, Loader, RefreshCw } from 'lucide-react-native';
import { Logo } from '@/components/Logo';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Button, Card } from '@/components/ui';
import { useGoen } from '@/data/store';
import { colors } from '@/theme/tokens';

type StepState = 'waiting' | 'working' | 'done' | 'retrying';
const STEPS = ['Profile details saved', 'Secure link created', 'Generating QR code'];

/**
 * 6b · Publishing (Figma 355:1273): progress ring, step list, retry state, Cancel publishing.
 * Phase 2: each step is a call to the `publish-card` edge function (save card, reserve slug, render QR).
 * The demo shows one retry on the QR step so the retry state is visible.
 */
export default function Publishing() {
  const { card } = useLocalSearchParams<{ card?: string }>();
  const { actions } = useGoen();
  const [states, setStates] = useState<StepState[]>(['working', 'waiting', 'waiting']);
  const [pct, setPct] = useState(8);
  const [retry, setRetry] = useState(0);
  const cancelled = useRef(false);

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    const t = (ms: number, fn: () => void) => timers.push(setTimeout(() => !cancelled.current && fn(), ms));
    t(500, () => { setStates(['done', 'working', 'waiting']); setPct(38); });
    t(1000, () => { setStates(['done', 'done', 'working']); setPct(64); });
    t(1500, () => { setStates(['done', 'done', 'retrying']); setRetry(2); setPct(72); });
    t(2400, () => { setStates(['done', 'done', 'done']); setPct(100); });
    t(2900, () => {
      if (card) actions.updateCard(card, { published: true });
      router.replace({ pathname: '/live', params: { card } });
    });
    return () => timers.forEach(clearTimeout);
  }, [card, actions]);

  const R = 52;
  const C = 2 * Math.PI * R;
  return (
    <Screen
      header={
        <View style={{ paddingHorizontal: 24, paddingTop: 16 }}>
          <Logo size={24} />
        </View>
      }
      footer={
        <Button
          label="Cancel publishing"
          kind="secondary"
          onPress={() => {
            cancelled.current = true;
            router.back();
          }}
        />
      }
    >
      <View style={{ alignItems: 'center', marginTop: 40 }}>
        <View style={{ width: 132, height: 132, alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={132} height={132} style={{ position: 'absolute' }}>
            <Circle cx={66} cy={66} r={R} stroke={colors.blush} strokeWidth={12} fill={colors.blushSoft} />
            <Circle cx={66} cy={66} r={R} stroke={colors.red} strokeWidth={12} fill="none" strokeDasharray={`${(C * pct) / 100} ${C}`} strokeLinecap="round" transform="rotate(-90 66 66)" />
          </Svg>
          <Txt variant="h1">{pct}%</Txt>
        </View>
      </View>
      <View style={{ gap: 8, marginTop: 32, marginBottom: 20 }}>
        <Txt variant="title">Publishing your card…</Txt>
        <Txt color={colors.muted}>We’re creating a secure card link and fresh QR code. Keep goen open for a moment.</Txt>
      </View>
      <View style={{ gap: 10 }}>
        {STEPS.map((label, i) => {
          const s = states[i];
          const Ico = s === 'done' ? CheckCircle2 : s === 'retrying' ? RefreshCw : Loader;
          return (
            <Card key={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 }}>
              <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: colors.blushSoft, alignItems: 'center', justifyContent: 'center' }}>
                <Ico size={18} color={s === 'waiting' ? colors.tan : colors.ink} />
              </View>
              <View style={{ flex: 1 }}>
                <Txt variant="h3" color={s === 'waiting' ? colors.muted : colors.ink}>
                  {label}
                </Txt>
                {s === 'retrying' ? <Txt variant="tiny">Connection was interrupted. Retrying…</Txt> : null}
              </View>
              <Txt variant="small" weight={700} color={s === 'done' ? colors.muted : colors.ink}>
                {s === 'done' ? 'Done' : s === 'retrying' ? `Retry ${retry}/3` : s === 'working' ? '…' : ''}
              </Txt>
            </Card>
          );
        })}
      </View>
    </Screen>
  );
}
