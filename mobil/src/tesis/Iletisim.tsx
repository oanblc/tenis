import { useState } from 'react';
import { Linking, View } from 'react-native';

import { aramaBaglantisi, tesisTelefonuYaz } from '@/giris/telefon';
import { KayitSatiri, SatirDugme } from '@/tasarim/form';
import { Hata } from '@/tasarim/parcalar';
import { renk } from '@/tasarim/tema';
import type { Tesis } from './tipler';

/** Tesisin yayımladığı yetkili ve telefon; satıra dokunulduğunda arama başlatılır. */
export function Iletisim({ tesis: { iletisimAd: ad, iletisimTelefon: telefon } }: { tesis: Tesis }) {
  const [hata, setHata] = useState('');
  if (!telefon) return ad ? <KayitSatiri simge="hesap" ad={ad} not="Tesis yetkilisi" /> : null;
  const ara = () => {
    setHata('');
    Linking.openURL(aramaBaglantisi(telefon)).catch(() => setHata('Bu cihazdan arama yapılamamaktadır.'));
  };
  return (
    <View style={{ gap: 8 }}>
      <SatirDugme simge="ahize" zemin={renk.lime} ad={ad || 'Tesis telefonu'} not={`${ad ? 'Tesis yetkilisi\n' : ''}${tesisTelefonuYaz(telefon)}`} deger="Ara" bas={ara} />
      {hata !== '' && <Hata metin={hata} />}
    </View>
  );
}
