import { Tabs } from 'expo-router/js-tabs';

import { useSekmeAyari } from '@/tasarim/sekme';
import { simge } from '@/tasarim/simge';

export default function YonetimSekmeleri() {
  return (
    <Tabs screenOptions={useSekmeAyari()}>
      <Tabs.Screen name="index" options={{ title: 'Tesisler', tabBarIcon: simge('bina') }} />
      <Tabs.Screen name="sikayetler" options={{ title: 'Şikâyetler', tabBarIcon: simge('kisiler') }} />
      <Tabs.Screen name="hesap" options={{ title: 'Hesabım', tabBarIcon: simge('hesap') }} />
    </Tabs>
  );
}
