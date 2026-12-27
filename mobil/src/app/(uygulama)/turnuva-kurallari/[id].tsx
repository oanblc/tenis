import { useLocalSearchParams } from 'expo-router';

import { useOturum } from '@/giris/oturum';
import { turnuvaServisi, useVeri } from '@/tesis/veri';
import { KuralSayfasi } from '@/turnuva/KuralSayfasi';

export default function TurnuvaKurallari() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const telefon = useOturum().kullanici?.telefon ?? '';
  const { veri, hata, yenile } = useVeri(`turnuva:${telefon}:${id}`, () => turnuvaServisi.getir(telefon, id));
  return <KuralSayfasi turnuva={veri && veri.turnuva} hata={hata} yenile={yenile} />;
}
