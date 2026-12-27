import { Stack } from 'expo-router';

import { useOturum } from '@/giris/oturum';
import { renk } from '@/tasarim/tema';

export default function GirisYollari() {
  const { telefon, dogrulandi } = useOturum();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: renk.zemin } }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="telefon" />
      <Stack.Protected guard={telefon !== ''}>
        <Stack.Screen name="kod" />
      </Stack.Protected>
      <Stack.Protected guard={dogrulandi}>
        <Stack.Screen name="ad" options={{ gestureEnabled: false }} />
      </Stack.Protected>
    </Stack>
  );
}
