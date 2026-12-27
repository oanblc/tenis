import { useState } from 'react';

import { adGecerli, adSade } from '@/giris/ad';
import { telefonBicimle, telefonGecerli, telefonSade } from '@/giris/telefon';
import { useDegisti } from '@/tasarim/ayrilma';
import { Liste } from '@/tasarim/grup';
import { sor } from '@/tasarim/Popup';
import { Adim, AnaDugme, Hata, Ikincil, MetinAlani } from '@/tasarim/parcalar';
import type { AntrenorKaydi } from '@/tesis/tipler';

type Bilgi = Omit<AntrenorKaydi, 'id'>;
type Ozellik = { mevcut?: Bilgi; bekliyor?: boolean; hata?: string; kaydet: (b: Bilgi) => void; cikar?: () => void; geri: () => void };

export function AntrenorFormu({ mevcut, bekliyor, hata = '', kaydet, cikar, geri }: Ozellik) {
  const [ad, setAd] = useState(mevcut?.ad ?? '');
  const [no, setNo] = useState(mevcut?.telefon ?? '');
  const degisti = useDegisti([ad, no]);
  const cikarSor = () =>
    sor('Antrenörü çıkar', `${mevcut?.ad} listeden çıkarılacak ve tesisinizin ders programına erişemeyecektir.`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Çıkar', style: 'destructive', onPress: cikar },
    ]);
  return (
    <Adim
      baslik={mevcut ? mevcut.ad : 'Yeni antrenör'}
      aciklama="Antrenör, uygulamaya bu cep telefonu numarasıyla giriş yaptığında kendi ders programını görür."
      geri={geri}
      alt={
        <>
          <Hata metin={no.length > 0 && no[0] !== '5' ? 'Cep telefonu numarası 5 ile başlamalıdır.' : hata} />
          <AnaDugme simge="onay" ad={mevcut ? 'Değişiklikleri kaydet' : 'Antrenörü ekle'} pasif={!adGecerli(ad) || !telefonGecerli(no) || (mevcut !== undefined && !degisti)} bekliyor={bekliyor} bas={() => kaydet({ ad: adSade(ad), telefon: no })} />
        </>
      }>
      <Liste>
        <MetinAlani ad="Adı ve soyadı" value={ad} onChangeText={setAd} autoCapitalize="words" autoCorrect={false} autoComplete="off" maxLength={60} />
        <MetinAlani ad="Cep telefonu" value={telefonBicimle(no)} onChangeText={(t) => setNo(telefonSade(t))} keyboardType="phone-pad" autoComplete="off" placeholder="5__ ___ __ __" />
        {mevcut && cikar && <Ikincil tehlikeli ad="Antrenörü listeden çıkar" bas={cikarSor} />}
      </Liste>
    </Adim>
  );
}
