import { Redirect } from 'expo-router';
import { useApp } from '@/lib/appState';

export default function Index() {
  const { user } = useApp();
  return <Redirect href={user ? '/dashboard' : '/auth'} />;
}
