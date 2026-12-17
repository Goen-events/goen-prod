import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { MapPin, X } from 'lucide-react-native';
import { Field } from '@/components/Field';
import { OnbHeader, StepIntro } from '@/components/OnbHeader';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Button, Card, IconTile } from '@/components/ui';
import { useGoen } from '@/data/store';
import { ONB, saveAndExit } from '@/features/onboarding/flow';
import { searchCities, type Place } from '@/features/places';
import { colors } from '@/theme/tokens';

/** Onboarding 2 · About you. City is a typeahead (Google Places through the `places` function). */
export default function AboutYou() {
  const { state, actions } = useGoen();
  const [first, setFirst] = useState(state.profile.firstName);
  const [last, setLast] = useState(state.profile.lastName);
  const { from } = useLocalSearchParams<{ from?: string }>();
  const p0 = state.profile;
  // Keep the saved city when coming back to this step.
  const [city, setCity] = useState(p0.city ?? '');
  const [picked, setPicked] = useState<Place | null>(p0.city && p0.cityRegion ? { id: p0.placeId ?? p0.city, name: p0.city, region: p0.cityRegion } : null);
  const [results, setResults] = useState<Place[]>([]);
  const [focus, setFocus] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    if (picked && city === picked.name) return;
    searchCities(city).then((r) => live && setResults(r));
    return () => {
      live = false;
    };
  }, [city, picked]);

  const save = () => actions.updateProfile({ firstName: first.trim(), lastName: last.trim(), city: picked?.name ?? city.trim(), cityRegion: picked?.region, placeId: picked?.id });
  const ok = first.trim().length > 0;

  const q = city.trim();
  return (
    <Screen
      header={<OnbHeader title="About you" {...ONB.name} onRight={() => { save(); saveAndExit(actions.finishOnboarding); }} />}
      footer={<Button label="Continue" disabled={!ok} onPress={() => { save(); actions.ensureHandle().catch(() => {}); if (from === 'review') router.back(); else router.push('/story'); }} />}
    >
      <StepIntro title="What should we call you?" body="This is what people see when you share a card." />
      <View style={{ gap: 18 }}>
        <Field label="First name" value={first} onChangeText={setFirst} autoComplete="given-name" focused={focus === 'f'} onFocus={() => setFocus('f')} onBlur={() => setFocus(null)} />
        <Field label="Last name" value={last} onChangeText={setLast} autoComplete="family-name" focused={focus === 'l'} onFocus={() => setFocus('l')} onBlur={() => setFocus(null)} />
        <View>
          <Field
            label="City"
            value={city}
            onChangeText={(t) => {
              setCity(t);
              setPicked(null);
            }}
            placeholder="Start typing your city"
            focused={focus === 'c'}
            onFocus={() => setFocus('c')}
            onBlur={() => setTimeout(() => setFocus(null), 150)}
            left={<MapPin size={18} color={colors.red} />}
            right={
              city ? (
                <Pressable onPress={() => { setCity(''); setPicked(null); }} hitSlop={8} accessibilityLabel="Clear city" style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: colors.tanSoft, alignItems: 'center', justifyContent: 'center' }}>
                  <X size={12} color={colors.ink} />
                </Pressable>
              ) : null
            }
            hint={picked ? `${picked.name}, ${picked.region}` : 'Helps us suggest events near you. Your exact location is never shown.'}
          />
          {results.length > 0 && !picked ? (
            <Card padded={false} style={{ marginTop: 8, paddingVertical: 6 }}>
              {results.map((p) => (
                <Pressable
                  key={p.id}
                  onPress={() => {
                    setPicked(p);
                    setCity(p.name);
                    setResults([]);
                  }}
                  style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: pressed ? colors.blushSoft : 'transparent' })}
                >
                  <IconTile icon={MapPin} size={34} />
                  <View>
                    <Txt variant="h3" weight={500}>
                      <Txt variant="h3" weight={800}>
                        {p.name.slice(0, q.length)}
                      </Txt>
                      {p.name.slice(q.length)}
                    </Txt>
                    <Txt variant="tiny">{p.region}</Txt>
                  </View>
                </Pressable>
              ))}
            </Card>
          ) : null}
        </View>
      </View>
    </Screen>
  );
}
