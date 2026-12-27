import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { sormadanCik, useDegisti } from '@/tasarim/ayrilma';
import { geriGit } from '@/tasarim/geri';
import type { DavetDurumu } from '@/davet/kurallar';
import { useOturum } from '@/giris/oturum';
import { FORMATLAR } from '@/mac/kurallar';
import { EN_AZ_OYUNCU, YONTEMLER, type SiraliAyar, type SiraliGorunumu } from '@/mac/sirali';
import { useIslem } from '@/rezervasyon/islem';
import { Bolum, Cipler, SecimListesi } from '@/tasarim/form';
import { Adim, AnaDugme, Durum, Hata } from '@/tasarim/parcalar';
import { davetServisi, macServisi, useVeri } from '@/tesis/veri';

export default function SiraliKur() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const telefon = useOturum().kullanici?.telefon ?? '';
  const { veri, hata, yenile } = useVeri(`sirali-kur:${telefon}:${id}`, async () => {
    const [davet, mevcut] = await Promise.all([davetServisi.durum(telefon, id), macServisi.sirali(telefon, id)]);
    return davet && { davet, mevcut };
  });
  if (veri && veri.davet.oyuncular.length + 1 >= EN_AZ_OYUNCU) return <Form id={id} telefon={telefon} davet={veri.davet} mevcut={veri.mevcut} />;
  return (
    <Adim baslik="Sıralı maç" aciklama="Aynı kortta 3 veya 4 oyuncuyla sırayla maç yapabilirsiniz." geri={geriGit}>
      {hata ? (
        <Durum baslik="Oyuncular yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
      ) : veri === undefined ? (
        <Durum />
      ) : veri === null ? (
        <Durum baslik="Sıralama oluşturulamaz" metin="Sıralamayı yalnızca rezervasyonun sahibi düzenleyebilir." />
      ) : (
        <Durum baslik="Yeterli oyuncu bulunmuyor" metin={`Sıralı maç için sizinle birlikte en az ${EN_AZ_OYUNCU} oyuncu gerekmektedir. Arkadaşlarınız davetinizi kabul ettiğinde sıralamayı oluşturabilirsiniz.`} dugme="Oyuncuları görüntüle" bas={() => router.replace({ pathname: '/davet-yonet/[id]', params: { id } })} />
      )}
    </Adim>
  );
}

function Form({ id, telefon, davet, mevcut }: { id: string; telefon: string; davet: DavetDurumu; mevcut: SiraliGorunumu | null }) {
  const [a, setA] = useState<SiraliAyar>(mevcut ?? { yontem: 'herkes', format: 'kisa', oyuncular: davet.oyuncular.map((o) => o.no) });
  const degisti = useDegisti(a);
  const degis = (yeni: Partial<SiraliAyar>) => setA((x) => ({ ...x, ...yeni }));
  const { bekliyor, hata, calistir } = useIslem();
  const kaydet = () =>
    calistir(
      () => macServisi.siraliKaydet(telefon, id, { yontem: a.yontem, format: a.format, oyuncular: a.oyuncular }),
      () => (mevcut ? sormadanCik() : sormadanCik(() => router.replace({ pathname: '/sirali/[id]', params: { id } }))),
      mevcut ? 'Değişiklikler kaydedildi.' : undefined,
    );
  const yeterli = davet.oyuncular.filter((o) => a.oyuncular.includes(o.no)).length + 1 >= EN_AZ_OYUNCU;
  return (
    <Adim
      baslik={mevcut ? 'Sıralamayı düzenle' : 'Sıralı maç'}
      aciklama={mevcut ? 'Değişiklikler sıradaki maçtan itibaren geçerli olur. Oynanan maçlar korunur.' : 'Uygulama, sıradaki maçı ve skoru girecek oyuncuyu belirler.'}
      geri={geriGit}
      alt={
        <>
          <Hata metin={hata} />
          <AnaDugme simge="onay" ad={mevcut ? 'Değişiklikleri kaydet' : 'Sıralamayı oluştur'} pasif={!yeterli || (mevcut !== null && !degisti)} bekliyor={bekliyor} bas={kaydet} />
        </>
      }>
      <Bolum ad="Sizinle oynayacak oyuncular" not={`Sizinle birlikte en az ${EN_AZ_OYUNCU} oyuncu gerekmektedir. Seçilmeyen davetliler maçları izleyebilir.`}>
        <Cipler
          secenekler={davet.oyuncular.map((o) => ({ deger: o.no, ad: o.ad }))}
          secili={a.oyuncular}
          sec={(no) => degis({ oyuncular: a.oyuncular.includes(no) ? a.oyuncular.filter((x) => x !== no) : [...a.oyuncular, no] })}
        />
      </Bolum>
      <Bolum ad="Sıralama yöntemi">
        <SecimListesi secenekler={YONTEMLER} secili={a.yontem} sec={(yontem) => degis({ yontem })} />
      </Bolum>
      <Bolum ad="Maç biçimi" not="Aynı saatte birden fazla maç oynanacağı için kısa set önerilir.">
        <SecimListesi secenekler={[...FORMATLAR].sort((p, q) => Number(q.deger === 'kisa') - Number(p.deger === 'kisa'))} secili={a.format} sec={(format) => degis({ format })} />
      </Bolum>
    </Adim>
  );
}
