import { View } from 'react-native';

import { Zil } from '@/bildirim/Zil';
import { useOturum } from '@/giris/oturum';
import { Maclar } from '@/mac/Maclar';
import { Adim } from '@/tasarim/parcalar';
import { useSimdi } from '@/tesis/veri';

export default function Maclarim() {
  const telefon = useOturum().kullanici?.telefon ?? '';
  const simdi = useSimdi(15_000);
  return (
    <Adim baslik="Maçlarım" sag={<Zil />} aciklama="">
      <View style={{ gap: 12 }}><Maclar telefon={telefon} simdi={simdi} /></View>
    </Adim>
  );
}
