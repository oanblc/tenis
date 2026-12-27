import { Tabs } from 'expo-router/js-tabs';

import { useSekmeAyari } from '@/tasarim/sekme';
import { simge } from '@/tasarim/simge';

export default function Sekmeler() {
  return (
    <Tabs screenOptions={useSekmeAyari()}>
      <Tabs.Screen name="index" options={{ title: 'Tesisler', tabBarIcon: simge('tesisler') }} />
      <Tabs.Screen name="rezervasyonlar" options={{ title: 'Rezervasyon', tabBarIcon: simge('takvim') }} />
      <Tabs.Screen name="dersler" options={{ title: 'Derslerim', tabBarIcon: simge('dersler') }} />
      <Tabs.Screen name="hesap" options={{ title: 'Hesabım', tabBarIcon: simge('hesap') }} />
    </Tabs>
  );
}
