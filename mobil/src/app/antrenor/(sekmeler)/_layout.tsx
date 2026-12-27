import { Tabs } from 'expo-router/js-tabs';

import { useSekmeAyari } from '@/tasarim/sekme';
import { simge } from '@/tasarim/simge';

export default function AntrenorSekmeleri() {
  return (
    <Tabs screenOptions={useSekmeAyari()}>
      <Tabs.Screen name="index" options={{ title: 'Programım', tabBarIcon: simge('takvim') }} />
      <Tabs.Screen name="gecmis" options={{ title: 'Geçmiş', tabBarIcon: simge('gecmis') }} />
      <Tabs.Screen name="hesap" options={{ title: 'Hesabım', tabBarIcon: simge('hesap') }} />
    </Tabs>
  );
}
