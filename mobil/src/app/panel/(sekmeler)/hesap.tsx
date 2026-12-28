import { router } from 'expo-router';
import { View } from 'react-native';

import { HesapSayfasi } from '@/giris/HesapSayfasi';
import { usePanel } from '@/panel/talepler';
import { Bolum, SatirDugme } from '@/tasarim/form';
import { renk } from '@/tasarim/tema';
import { tesisServisi, useVeri } from '@/tesis/veri';

export default function PanelHesap() {
  const { tesisId, turnuvaIsi } = usePanel();
  const { veri: tesis } = useVeri(`tesis:${tesisId}`, () => tesisServisi.tesis(tesisId));
  return (
    <HesapSayfasi gorev={tesis ? `${tesis.ad} yetkilisi` : undefined}>
      <View style={{ marginBottom: 24 }}>
        <SatirDugme simge="grafik" ad="Doluluk ve gelir özeti" bas={() => router.push('/panel/ozet')} />
      </View>
      <Bolum ad="Tesis ayarları">
        <SatirDugme simge="bina" ad="Tesis bilgileri" bas={() => router.push('/panel/tesis-bilgileri')} />
        <SatirDugme simge="kort" ad="Kortlar ve ücretler" bas={() => router.push('/panel/kortlar')} />
        <SatirDugme simge="ayar" ad="Rezervasyon kuralları" bas={() => router.push('/panel/kurallar')} />
      </Bolum>
      <Bolum ad="Dersler ve turnuvalar">
        <SatirDugme simge="kisiler" ad="Antrenörler" bas={() => router.push('/panel/antrenorler')} />
        <SatirDugme simge="dersler" ad="Ders paketleri" bas={() => router.push('/panel/ders-ayarlari')} />
        <SatirDugme simge="kupa" ad="Turnuvalar" not={turnuvaIsi > 0 ? `Onay bekleyen kayıt: ${turnuvaIsi}` : undefined} zemin={turnuvaIsi > 0 ? renk.bekleme : undefined} bas={() => router.push('/panel/turnuvalar')} />
      </Bolum>
    </HesapSayfasi>
  );
}
