import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Mic } from 'lucide-react-native';
import { Field } from '@/components/Field';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Button } from '@/components/ui';
import { useGoen } from '@/data/store';
import { colors } from '@/theme/tokens';

/** 15b · New connection (Figma 395:942): manual add form, with a mic to dictate instead. */
export default function NewConnection() {
  const { actions } = useGoen();
  const [name, setName] = useState('');
  const [headline, setHeadline] = useState('');
  const [company, setCompany] = useState('');
  const [phone, setPhone] = useState('');
  const [desc, setDesc] = useState('');

  const save = () => {
    const id = actions.addContact({ name: name.trim(), headline: headline.trim() || undefined, company: company.trim() || undefined, phone: phone.trim() || undefined, source: 'manual', metOn: new Date().toISOString(), preferred: phone.trim() ? 'whatsapp' : undefined });
    if (desc.trim()) actions.addNote({ contactId: id, text: desc.trim(), source: 'manual' });
    actions.logInteraction({ contactId: id, kind: 'met' });
    router.replace(`/person/${id}`);
  };

  return (
    <Screen
      header={
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: 16 }}>
          <Pressable onPress={() => router.back()} hitSlop={10} style={{ width: 70 }}>
            <Txt weight={500} color={colors.muted}>
              Cancel
            </Txt>
          </Pressable>
          <Txt variant="h3">New connection</Txt>
          <View style={{ width: 70, alignItems: 'flex-end' }}>
            <Pressable onPress={() => router.replace('/assistant?mode=dictate')} accessibilityLabel="Dictate instead" style={{ width: 52, height: 34, borderRadius: 17, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' }}>
              <Mic size={16} color={colors.white} />
            </Pressable>
          </View>
        </View>
      }
      footer={<Button label="Save connection" disabled={!name.trim()} onPress={save} />}
    >
      <View style={{ gap: 22, marginTop: 24 }}>
        <Field underline label="Full name" value={name} onChangeText={setName} placeholder="Alex Rivera" autoFocus />
        <Field underline label="Headline / title" value={headline} onChangeText={setHeadline} placeholder="Creative Director" />
        <Field underline label="Company" value={company} onChangeText={setCompany} placeholder="Lusion Studio" />
        <Field underline label="Phone" value={phone} onChangeText={setPhone} placeholder="+61 400 000 000" keyboardType="phone-pad" />
        <Field underline label="Description" value={desc} onChangeText={setDesc} placeholder="What stood out, how you met" multiline />
        <Txt variant="tiny">Saved to your account only. The description becomes context on their page.</Txt>
      </View>
    </Screen>
  );
}
