import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { geriGit } from '@/tasarim/geri';
import { useOturum } from '@/giris/oturum';
import { MacSatiri } from '@/mac/Maclar';
import { Karsilasma, OyuncuSec } from '@/mac/Karsilasma';
import { Tablo } from '@/mac/Tablo';
import { formatAdi, type Taraf } from '@/mac/kurallar';
import { YONTEMLER } from '@/mac/sirali';
import { useIslem } from '@/rezervasyon/islem';
import { BilgiKutusu } from '@/tasarim/BilgiKutusu';
import { Bolum } from '@/tasarim/form';
import { Adim, AnaDugme, Durum, Hata, Ikincil } from '@/tasarim/parcalar';
import { macServisi, useSimdi, useVeri } from '@/tesis/veri';

export default function SiraliMac() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const telefon = useOturum().kullanici?.telefon ?? '';
  const simdi = useSimdi(15_000);
  const { veri: x, hata: yuklenemedi, yenile, tazele } = useVeri(`sirali:${telefon}:${id}`, () => macServisi.sirali(telefon, id));
  const { bekliyor, hata, calistir } = useIslem();
  const [ilkServis, setIlkServis] = useState<Taraf>(0);
  useEffect(() => {
    const sayac = setInterval(tazele, 3000);
    return () => clearInterval(sayac);
  }, []);
  const geri = geriGit;
  if (!x) {
    return (
      <Adim baslik="Sıralı maç" aciklama="" geri={geri}>
        {yuklenemedi ? (
          <Durum baslik="Sıralama yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
        ) : x === null ? (
          <Durum baslik="Sıralama bulunamadı" metin="Bu rezervasyon için sıralı maç oluşturulmamıştır veya rezervasyonun oyuncuları arasında yer almıyorsunuz." />
        ) : (
          <Durum />
        )}
      </Adim>
    );
  }
  const { siradaki, acikMac, aralik } = x;
  const saatinde = aralik !== null && simdi >= aralik[0] && simdi < aralik[1];
  const bitti = aralik === null || simdi >= aralik[1];
  const basla = () =>
    siradaki &&
    calistir(async () => {
      const mac = await macServisi.siradakiniBaslat(telefon, id, siradaki.taraflar, ilkServis).finally(tazele);
      setIlkServis(0);
      router.push({ pathname: '/mac/[id]', params: { id: mac } });
    });
  return (
    <Adim
      baslik="Sıralı maç"
      aciklama={`${YONTEMLER.find((y) => y.deger === x.yontem)!.ad}, ${formatAdi(x.format)}`}
      geri={geri}
      alt={
        <>
          <Hata metin={hata} />
          {acikMac ? (
            <AnaDugme ad="Canlı skoru aç" bas={() => router.push({ pathname: '/mac/[id]', params: { id: acikMac.id } })} />
          ) : (
            siradaki && saatinde && x.baslatabilir && <AnaDugme ad="Sıradaki maçı başlat" bekliyor={bekliyor} bas={basla} />
          )}
        </>
      }>
      {acikMac ? (
        <Bolum ad="Devam eden maç"><MacSatiri m={acikMac} simdi={simdi} /></Bolum>
      ) : bitti ? null : !siradaki ? (
        <Bolum ad="Sıradaki maç" not="Sıradaki maç için yeterli oyuncu bulunmamaktadır.">{null}</Bolum>
      ) : (
        <>
          <Bolum ad="Sıradaki maç" not={saatinde ? undefined : 'Maç, rezervasyon saatiniz geldiğinde başlatılabilir.'}>
            <Karsilasma adlar={siradaki.taraflar} />
            <BilgiKutusu
              satirlar={[...(siradaki.bekleyenler.length > 0 ? ([['Bekleyen', siradaki.bekleyenler.join(', ')]] as [string, string][]) : []), ['Skoru girecek', siradaki.girenAd]]}
            />
          </Bolum>
          {saatinde && x.baslatabilir && (
            <Bolum ad="İlk servis">
              <OyuncuSec adlar={siradaki.taraflar} secili={ilkServis} sec={setIlkServis} />
            </Bolum>
          )}
        </>
      )}
      <Bolum ad="Günün tablosu" not="Sıralama galibiyet sayısına, eşitlikte oyun farkına göre belirlenir. İtiraz edilen sonuçlar onaylanana kadar tabloya eklenmez.">
        <Tablo satirlar={x.tablo} />
      </Bolum>
      {x.maclar.length > 0 && <Bolum ad="Tamamlanan maçlar">{x.maclar.map((m) => <MacSatiri key={m.id} m={m} simdi={simdi} />)}</Bolum>}
      {x.maclar.length > 0 && <Ikincil simge="kisiler" ad="Maçlarımı profilimde paylaş" bas={() => router.push('/mac-paylas')} />}
      {x.sahibi && !bitti && <Ikincil ad="Sıralamayı düzenle" bas={() => router.push({ pathname: '/sirali-kur/[id]', params: { id } })} />}
    </Adim>
  );
}
