import { Stack } from 'expo-router';

import { renk } from '@/tasarim/tema';

export default function AntrenorYollari() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: renk.zemin } }} />;
}
