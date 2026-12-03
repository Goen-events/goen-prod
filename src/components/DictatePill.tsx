import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, View } from 'react-native';
import { Mic, Square } from 'lucide-react-native';
import { colors } from '@/theme/tokens';
import { Txt } from './Txt';

/**
 * Floating dark "Tap to dictate" pill. Phase 1 simulates dictation by streaming a sample
 * sentence into the field; Phase 2 wires expo-speech-recognition (on-device) with a
 * server speech-to-text fallback.
 */
export function DictatePill({ onText, sample, label = 'Tap to dictate' }: { onText: (t: string) => void; sample: string; label?: string }) {
  const [on, setOn] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const [pulse] = useState(() => new Animated.Value(0));

  useEffect(() => () => {
    if (timer.current) clearInterval(timer.current);
  }, []);

  useEffect(() => {
    if (!on) return;
    const loop = Animated.loop(Animated.sequence([Animated.timing(pulse, { toValue: 1, duration: 500, useNativeDriver: true }), Animated.timing(pulse, { toValue: 0, duration: 500, useNativeDriver: true })]));
    loop.start();
    return () => loop.stop();
  }, [on, pulse]);

  const start = () => {
    if (on) {
      if (timer.current) clearInterval(timer.current);
      setOn(false);
      return;
    }
    setOn(true);
    const words = sample.split(' ');
    let i = 0;
    timer.current = setInterval(() => {
      i += 1;
      onText(words.slice(0, i).join(' '));
      if (i >= words.length) {
        if (timer.current) clearInterval(timer.current);
        setOn(false);
      }
    }, 140);
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={on ? 'Stop dictating' : label}
      onPress={start}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.ink, borderRadius: 999, paddingLeft: 18, paddingRight: 6, height: 52, alignSelf: 'center', boxShadow: '0px 10px 24px rgba(31,30,27,0.25)' }}
    >
      <View style={{ flexDirection: 'row', gap: 3, alignItems: 'center' }}>
        {[8, 14, 20, 12, 6].map((h, i) => (
          <Animated.View
            key={i}
            style={{ width: 3, height: h, borderRadius: 2, backgroundColor: colors.white, opacity: on ? pulse.interpolate({ inputRange: [0, 1], outputRange: [i % 2 ? 0.4 : 1, i % 2 ? 1 : 0.4] }) : 0.7 }}
          />
        ))}
      </View>
      <Txt variant="bodyStrong" color={colors.white}>
        {on ? 'Listening…' : label}
      </Txt>
      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' }}>
        {on ? <Square size={14} color={colors.white} fill={colors.white} /> : <Mic size={18} color={colors.white} />}
      </View>
    </Pressable>
  );
}
