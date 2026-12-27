import { Tabs } from 'expo-router/js-tabs';

import { usePanel } from '@/panel/talepler';
import { sunucuda } from '@/sunucu/kimlik';
import { useSekmeAyari } from '@/tasarim/sekme';
import { simge } from '@/tasarim/simge';
import { ROZET } from '@/tasarim/tema';

export default function PanelSekmeleri() {
  const { tesisId, talepler, dersIsi, turnuvaIsi } = usePanel();
  const adet = talepler?.length ?? 0;
  return (
    <Tabs screenOptions={useSekmeAyari()}>
      <Tabs.Screen name="index" options={{ title: 'Takvim', tabBarIcon: simge('takvim') }} />
      <Tabs.Screen
        name="talepler"
        options={{
          title: 'Talepler',
          tabBarIcon: simge('talepler'),
          tabBarBadge: adet || undefined,
          tabBarBadgeStyle: ROZET,
        }}
      />
      <Tabs.Screen name="dersler" options={{ title: 'Dersler', ...(sunucuda(tesisId) ? { href: null } : {}), tabBarIcon: simge('dersler'), tabBarBadge: dersIsi || undefined, tabBarBadgeStyle: ROZET }} />
      <Tabs.Screen name="hesap" options={{ title: 'Hesabım', tabBarIcon: simge('hesap'), tabBarBadge: turnuvaIsi || undefined, tabBarBadgeStyle: ROZET }} />
    </Tabs>
  );
}
