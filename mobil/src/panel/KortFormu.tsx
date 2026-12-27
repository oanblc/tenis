import { useState } from 'react';

import { adSade } from '@/giris/ad';
import { tutarSade, tutarYaz } from '@/panel/ayar';
import { useDegisti } from '@/tasarim/ayrilma';
import { Bolum, Cipler, Yanyana } from '@/tasarim/form';
import { sor } from '@/tasarim/Popup';
import { Adim, AnaDugme, Hata, Ikincil, MetinAlani } from '@/tasarim/parcalar';
import { saatYaz } from '@/tesis/saat';
import type { Kort, Zemin } from '@/tesis/tipler';

const ZEMINLER: { deger: Zemin; ad: string }[] = [{ deger: 'toprak', ad: 'Toprak' }, { deger: 'sert', ad: 'Sert zemin (beton)' }, { deger: 'cim', ad: 'Çim' }];

type Ozellik = {
  mevcut?: Kort;
  /** Tesisteki kort sayısı; yeni kortun adı buna göre önerilir. */
  adet: number;
  aksam: number;
  bekliyor?: boolean;
  hata?: string;
  kaydet: (k: Kort) => void;
  kaldir?: () => void;
  geri: () => void;
};

export function KortFormu({ mevcut, adet, aksam, bekliyor, hata = '', kaydet, kaldir, geri }: Ozellik) {
  const [k, setK] = useState<Kort>(() => mevcut ?? { id: `k${Date.now()}`, ad: `Kort ${adet + 1}`, zemin: 'toprak', kapali: false, gunduzFiyat: 0, aksamFiyat: 0 });
  const degis = (yeni: Partial<Kort>) => setK((x) => ({ ...x, ...yeni }));
  const degisti = useDegisti(k);
  const uygun = adSade(k.ad).length >= 2 && k.gunduzFiyat > 0 && k.aksamFiyat > 0;
  const kaldirSor = () =>
    sor('Kortu kaldır', `${mevcut?.ad} listeden kaldırılacaktır.`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Kaldır', style: 'destructive', onPress: kaldir },
    ]);
  return (
    <Adim
      baslik={mevcut ? mevcut.ad : 'Yeni kort'}
      aciklama="Müşterileriniz rezervasyon sırasında zemin ve ücret bilgisini görür."
      geri={geri}
      alt={
        <>
          <Hata metin={hata} />
          <AnaDugme simge="onay" ad={mevcut ? 'Değişiklikleri kaydet' : 'Kortu ekle'} pasif={!uygun || (mevcut !== undefined && !degisti)} bekliyor={bekliyor} bas={() => kaydet({ ...k, ad: adSade(k.ad) })} />
        </>
      }>
      <Bolum ad="Kort adı">
        <MetinAlani ad="Müşterilere gösterilecek ad" value={k.ad} onChangeText={(ad) => degis({ ad })} maxLength={30} autoCorrect={false} />
      </Bolum>
      <Bolum ad="Zemin">
        <Cipler secenekler={ZEMINLER} secili={[k.zemin]} sec={(zemin) => degis({ zemin })} />
      </Bolum>
      <Bolum ad="Kort türü">
        <Cipler secenekler={[{ deger: 'acik', ad: 'Açık hava' }, { deger: 'kapali', ad: 'Kapalı kort' }]} secili={[k.kapali ? 'kapali' : 'acik']} sec={(x) => degis({ kapali: x === 'kapali' })} />
      </Bolum>
      <Bolum ad="Saatlik ücret" not={`Akşam ücreti saat ${saatYaz(aksam)} itibarıyla uygulanır.`}>
        <Yanyana>
        <MetinAlani ad="Gündüz (TL)" value={tutarYaz(k.gunduzFiyat)} onChangeText={(t) => degis({ gunduzFiyat: tutarSade(t) })} keyboardType="number-pad" />
        <MetinAlani ad="Akşam (TL)" value={tutarYaz(k.aksamFiyat)} onChangeText={(t) => degis({ aksamFiyat: tutarSade(t) })} keyboardType="number-pad" />
        </Yanyana>
      </Bolum>
      {mevcut && kaldir && <Ikincil tehlikeli ad="Kortu kaldır" bas={kaldirSor} />}
    </Adim>
  );
}
