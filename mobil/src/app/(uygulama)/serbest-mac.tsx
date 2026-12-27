import { router } from 'expo-router';
import { View } from 'react-native';

import { useOturum } from '@/giris/oturum';
import { MacFormu } from '@/mac/MacFormu';
import { macBaslatilabilir } from '@/mac/kurallar';
import { SatirDugme } from '@/tasarim/form';
import { renk } from '@/tasarim/tema';
import { macServisi, rezervasyonServisi, useVeri } from '@/tesis/veri';

const EN_COK_ONERI = 4;

/** Kort rezervasyonu olmadan, kayıtlı olmayan tesiste de skor tutmak için. */
export default function SerbestMac() {
  const telefon = useOturum().kullanici?.telefon ?? '';
  const { veri } = useVeri(`serbest-mac:${telefon}`, async () => {
    const [maclar, kayitlar] = await Promise.all([macServisi.maclar(telefon), rezervasyonServisi.listele(telefon)]);
    return {
      adlar: [...new Set(maclar.filter((m) => m.sahibi && !m.sirali).map((m) => m.oyuncular[1]))].slice(0, EN_COK_ONERI),
      kort: kayitlar.find((r) => macBaslatilabilir(r, Date.now())),
    };
  });
  const kort = veri?.kort;
  return (
    <MacFormu
      yerSor
      adlar={veri?.adlar ?? []}
      baslat={macServisi.serbestBaslat}
      ust={kort && (
        <View style={{ marginBottom: 24 }}>
          <SatirDugme simge="bilet" zemin={renk.lime} ad="Rezervasyonunuzla başlatın" not={`Şu anda ${kort.tesisAd}, ${kort.kortAd} adınıza ayrılmıştır.`} bas={() => router.replace({ pathname: '/rezervasyon/[id]', params: { id: kort.id } })} />
        </View>
      )}
    />
  );
}
