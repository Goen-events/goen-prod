import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Field } from '@/components/Field';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Avatar, Button, Chip } from '@/components/ui';
import { useGoen } from '@/data/store';
import { choose } from '@/features/dialog';
import { type Place, searchCities } from '@/features/places';
import { colors } from '@/theme/tokens';

/** Edit profile: name, headline, story, city (typeahead). "Saved" toast, and a prompt on unsaved exit. */
export default function EditProfile() {
  const { state, actions } = useGoen();
  const p = state.profile;
  const [form, setForm] = useState({ firstName: p.firstName, lastName: p.lastName, headline: p.headline, bio: p.bio, city: p.city });
  const [cities, setCities] = useState<Place[]>([]);
  const [toast, setToast] = useState(false);
  const dirty = (Object.keys(form) as (keyof typeof form)[]).some((k) => form[k] !== p[k]);
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  const [picked, setPicked] = useState(p.city);
  const [place, setPlace] = useState<Place | null>(null);
  const searching = form.city.length >= 2 && form.city !== picked;
  useEffect(() => {
    if (!searching) return;
    let live = true;
    searchCities(form.city).then((r) => live && setCities(r));
    return () => {
      live = false;
    };
  }, [form.city, searching]);
  const shown = searching ? cities : [];

  const save = () => {
    const city = form.city.trim();
    // A picked suggestion brings its region; a typed-over city drops the old one.
    const where = place && place.name === city ? { cityRegion: place.region, placeId: place.id } : city !== p.city ? { cityRegion: undefined, placeId: undefined } : {};
    actions.updateProfile({ ...form, city, ...where, firstName: form.firstName.trim(), lastName: form.lastName.trim() });
    setToast(true);
    setTimeout(() => setToast(false), 1600);
  };

  const back = () => {
    if (!dirty) return router.back();
    choose('Save your changes?', [
      { text: 'Save', onPress: () => (save(), router.back()) },
      { text: 'Discard', style: 'destructive', onPress: () => router.back() },
      { text: 'Keep editing', style: 'cancel' },
    ]);
  };

  return (
    <Screen
      header={
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: 16 }}>
          <Pressable onPress={back} hitSlop={10} style={{ width: 70 }}>
            <Txt weight={500} color={colors.muted}>
              Back
            </Txt>
          </Pressable>
          <Txt variant="h3">Edit profile</Txt>
          <View style={{ width: 70 }} />
        </View>
      }
      footer={<Button label="Save changes" disabled={!dirty || !form.firstName.trim()} onPress={save} />}
    >
      <View style={{ alignItems: 'center', marginTop: 20, gap: 8 }}>
        <Avatar name={`${form.firstName} ${form.lastName}`} size={84} solid photo={p.useInitials ? null : p.photo} />
        <Pressable onPress={() => router.push('/photo?from=profile')}>
          <Txt variant="small" weight={700} color={colors.red}>
            Change photo
          </Txt>
        </Pressable>
      </View>
      <View style={{ gap: 20, marginTop: 20 }}>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Field label="First name" value={form.firstName} onChangeText={set('firstName')} />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="Last name" value={form.lastName} onChangeText={set('lastName')} />
          </View>
        </View>
        <Field label="What you do" value={form.headline} onChangeText={set('headline')} placeholder="Founder @ Studio" />
        <Field label="Your story" value={form.bio} onChangeText={set('bio')} multiline hint={`${form.bio.length}/160`} maxLength={160} />
        <View style={{ gap: 8 }}>
          <Field label="City" value={form.city} onChangeText={set('city')} placeholder="Start typing" />
          {shown.length ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {shown.map((c) => (
                <Chip
                  key={c.id}
                  small
                  label={`${c.name}, ${c.region.split(',')[0]}`}
                  onPress={() => {
                    setForm((f) => ({ ...f, city: c.name }));
                    setPlace(c);
                    setPicked(c.name);
                  }}
                />
              ))}
            </View>
          ) : null}
        </View>
      </View>
      {toast ? (
        <View style={{ position: 'absolute', top: 12, alignSelf: 'center', backgroundColor: colors.ink, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8 }}>
          <Txt variant="small" weight={700} color={colors.white}>
            Saved
          </Txt>
        </View>
      ) : null}
    </Screen>
  );
}
