import { useLocalSearchParams } from 'expo-router';

import { useOturum } from '@/giris/oturum';
import { MacFormu } from '@/mac/MacFormu';
import { davetServisi, macServisi, useVeri } from '@/tesis/veri';

export default function MacBaslat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const telefon = useOturum().kullanici?.telefon ?? '';
  const { veri: davet } = useVeri(`davet-rakip:${telefon}:${id}`, () => davetServisi.durum(telefon, id));
  return <MacFormu hazirRakip adlar={[...new Set(davet?.oyuncular.map((o) => o.ad))]} baslat={(kisi, ayar) => macServisi.baslat(kisi, id, ayar)} />;
}
