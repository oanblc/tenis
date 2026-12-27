import { Stack } from 'expo-router';

import { renk } from '@/tasarim/tema';

export default function YonetimYollari() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: renk.zemin } }} />;
}
