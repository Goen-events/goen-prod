import { Redirect } from 'expo-router';
import { useGoen } from '@/data/store';

export default function Index() {
  const { state } = useGoen();
  if (!state.session.signedIn) return <Redirect href="/welcome" />;
  if (!state.session.onboarded) return <Redirect href="/name" />;
  return <Redirect href="/today" />;
}
