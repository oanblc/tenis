import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { geriGit } from '@/tasarim/geri';
import { izinSor } from '@/bildirim/izinSor';
import { useOturum } from '@/giris/oturum';
import { useIslem } from '@/rezervasyon/islem';
import { Bolum, SecimListesi } from '@/tasarim/form';
import { Adim, AnaDugme, Durum, Hata } from '@/tasarim/parcalar';
import { tl } from '@/tesis/saat';
import { dersServisi, tesisServisi, useVeri } from '@/tesis/veri';

export default function PaketAl() {
  const { tesis: id } = useLocalSearchParams<{ tesis: string }>();
  const { kullanici } = useOturum();
  const { veri: tesis, hata: yuklenemedi, yenile } = useVeri(`tesis:${id}`, () => tesisServisi.tesis(id));
  const [ders, setDers] = useState(0);
  const [antrenorId, setAntrenor] = useState('');
  const { bekliyor, hata, calistir } = useIslem();
  if (!kullanici) return null;

  const gonder = () =>
    calistir(async () => {
      const p = await dersServisi.talepEt(kullanici, { tesisId: id, ders, antrenorId });
      router.dismissTo('/dersler');
      router.push({ pathname: '/paket/[id]', params: { id: p.id } });
      izinSor(kullanici.telefon);
    });

  return (
    <Adim
      baslik="Özel ders paketleri"
      aciklama={tesis ? `${tesis.ad}. Dersler bire bir ve 60 dakikadır; kort ücreti pakete dahildir.` : ''}
      geri={geriGit}
      alt={
        tesis && (
          <>
            <Hata metin={hata} />
            <AnaDugme ad={ders && antrenorId ? 'Paket talebi gönder' : 'Paket ve antrenör seçiniz'} pasif={!ders || !antrenorId} bekliyor={bekliyor} bas={gonder} />
          </>
        )
      }>
      {tesis ? (
        <>
          <Bolum ad="Paket" not={`Paketler, tanımlandığı günden itibaren ${tesis.paketGun} gün geçerlidir.`}>
            <SecimListesi secenekler={tesis.paketler.map((p) => ({ deger: p.ders, ad: `${p.ders} ders, ${tl(p.fiyat)}`, not: `Ders başına ${tl(Math.round(p.fiyat / p.ders))}` }))} secili={ders} sec={setDers} />
          </Bolum>
          <Bolum ad="Antrenör">
            <SecimListesi secenekler={tesis.antrenorler.map((a) => ({ deger: a.id, ad: a.ad }))} secili={antrenorId} sec={setAntrenor} />
          </Bolum>
          <Bolum ad="Ödeme ve iptal" not={`Ödeme tesiste yapılır; paketiniz tesis tarafından tanımlandığında kullanıma açılır.${tesis.dersIptalSaat > 0 ? ` Başlangıca ${tesis.dersIptalSaat} saatten az kala iptal edilen dersler paketten düşülür.` : ''}`}>
            {null}
          </Bolum>
        </>
      ) : tesis === null && !yuklenemedi ? (
        <Durum baslik="Tesis bulunamadı" metin="Bu tesis kaldırılmış veya yayından alınmış olabilir." dugme="Geri dön" bas={geriGit} />
      ) : yuklenemedi ? (
        <Durum baslik="Paketler yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
      ) : (
        <Durum />
      )}
    </Adim>
  );
}
