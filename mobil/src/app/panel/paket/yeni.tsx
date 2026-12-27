import { router } from 'expo-router';
import { useState } from 'react';

import { sormadanCik, useDegisti } from '@/tasarim/ayrilma';
import { geriGit } from '@/tasarim/geri';
import type { Odeme } from '@/ders/kurallar';
import { adGecerli, adSade } from '@/giris/ad';
import { telefonBicimle, telefonGecerli, telefonSade } from '@/giris/telefon';
import { TesisleAc } from '@/panel/ayar';
import { useIslem } from '@/rezervasyon/islem';
import { OdemeSecimi } from '@/panel/OdemeSecimi';
import { Bolum, SecimListesi } from '@/tasarim/form';
import { Adim, AnaDugme, Durum, Hata, MetinAlani } from '@/tasarim/parcalar';
import { tl } from '@/tesis/saat';
import type { Tesis } from '@/tesis/tipler';
import { dersPaneli } from '@/tesis/veri';

export default function YeniPaket() {
  return <TesisleAc baslik="Paket tanımla">{(tesis) => <Form tesis={tesis} />}</TesisleAc>;
}

function Form({ tesis }: { tesis: Tesis }) {
  const [ad, setAd] = useState('');
  const [no, setNo] = useState('');
  const [ders, setDers] = useState(tesis.paketler[0]?.ders ?? 0);
  const [antrenorId, setAntrenor] = useState(tesis.antrenorler[0]?.id ?? '');
  const [odeme, setOdeme] = useState<Odeme | null>(null);
  useDegisti([ad, no, ders, antrenorId, odeme]);
  const { bekliyor, hata, calistir } = useIslem();
  const sunuluyor = tesis.paketler.length > 0;

  return (
    <Adim
      baslik="Paket tanımla"
      aciklama="Paket, müşterinizin bu telefon numarasıyla açtığı hesapta görünür."
      geri={geriGit}
      alt={
        sunuluyor && (
          <>
            <Hata metin={no.length > 0 && no[0] !== '5' ? 'Cep telefonu numarası 5 ile başlamalıdır.' : hata} />
            <AnaDugme simge="onay" ad="Paketi tanımla" pasif={!adGecerli(ad) || !telefonGecerli(no)} bekliyor={bekliyor} bas={() => calistir(() => dersPaneli.dogrudanTanimla({ ad: adSade(ad), telefon: no }, { tesisId: tesis.id, ders, antrenorId }, odeme), sormadanCik, 'Paket tanımlandı.')} />
          </>
        )
      }>
      {sunuluyor ? (
        <>
          <Bolum ad="Müşteri">
            <MetinAlani ad="Adı ve soyadı" value={ad} onChangeText={setAd} autoCapitalize="words" autoCorrect={false} autoComplete="off" maxLength={60} />
            <MetinAlani ad="Cep telefonu" value={telefonBicimle(no)} onChangeText={(t) => setNo(telefonSade(t))} keyboardType="phone-pad" autoComplete="off" placeholder="5__ ___ __ __" />
          </Bolum>
          <Bolum ad="Paket">
            <SecimListesi secenekler={tesis.paketler.map((p) => ({ deger: p.ders, ad: `${p.ders} ders, ${tl(p.fiyat)}` }))} secili={ders} sec={setDers} />
          </Bolum>
          <Bolum ad="Antrenör">
            <SecimListesi secenekler={tesis.antrenorler.map((a) => ({ deger: a.id, ad: a.ad }))} secili={antrenorId} sec={setAntrenor} />
          </Bolum>
          <OdemeSecimi odeme={odeme} sec={setOdeme} />
        </>
      ) : (
        <Durum baslik="Tanımlı paket bulunmuyor" metin="Önce paket ücretlerini ve antrenörleri belirleyiniz." dugme="Ders paketlerini düzenle" bas={() => router.replace('/panel/ders-ayarlari')} />
      )}
    </Adim>
  );
}
