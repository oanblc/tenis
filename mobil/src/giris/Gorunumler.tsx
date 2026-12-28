import { View } from 'react-native';

import { Bolum, SatirDugme } from '@/tasarim/form';

import { ORNEK_HESAPLAR, useOturum } from './oturum';
import { gorunumler } from './servis';

export const GORUNUM_ADI = {
  oyuncu: ['Oyuncu görünümü', 'Rezervasyon, ders ve turnuvalar'],
  antrenor: ['Antrenör görünümü', 'Ders programı, katılım ve notlar'],
  tesis: ['Tesis görünümü', 'Takvim, onay talepleri ve ayarlar'],
  yonetim: ['Yönetici görünümü', 'Tesis incelemeleri'],
} as const;

/** Kişinin sahip olduğu diğer görünümler; geliştirmede örnek hesaplar da listelenir. */
export function Gorunumler() {
  const { kullanici, gorunum, gorunumSec, ornekHesabaGec } = useOturum();
  if (!kullanici) return null;
  const digerleri = gorunumler(kullanici).filter((g) => g !== gorunum);
  return (
    <View>
      {digerleri.length > 0 && <Bolum ad="Görünüm değiştir">{digerleri.map((g) => <SatirDugme key={g} simge="degistir" ad={GORUNUM_ADI[g][0]} not={GORUNUM_ADI[g][1]} bas={() => gorunumSec(g)} />)}</Bolum>}
      {__DEV__ && (
        <Bolum ad="Örnek hesaplar" not="Yalnızca geliştirme sürümünde görünür.">
          {ORNEK_HESAPLAR.filter((h) => h.telefon !== kullanici.telefon).map((h) => <SatirDugme key={h.telefon} kisi ad={h.ad} bas={() => ornekHesabaGec(h.telefon)} />)}
        </Bolum>
      )}
    </View>
  );
}
