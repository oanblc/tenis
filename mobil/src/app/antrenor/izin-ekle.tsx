import { useState } from 'react';

import { sormadanCik, useDegisti } from '@/tasarim/ayrilma';
import { geriGit } from '@/tasarim/geri';
import { IZIN_UFKU, izinYaz, izinli } from '@/ders/izinler';
import { useOturum } from '@/giris/oturum';
import { useIslem } from '@/rezervasyon/islem';
import { acik } from '@/rezervasyon/kurallar';
import { AyTakvimi } from '@/tasarim/AyTakvimi';
import { BilgiKutusu } from '@/tasarim/BilgiKutusu';
import { Bolum } from '@/tasarim/form';
import { Adim, AnaDugme, Durum, Hata } from '@/tasarim/parcalar';
import { gunEkle, gunParcala, saatYaz, trSimdi } from '@/tesis/saat';
import type { Gun } from '@/tesis/tipler';
import { antrenorServisi, useSimdi, useVeri } from '@/tesis/veri';

export default function IzinEkle() {
  const telefon = useOturum().kullanici?.telefon ?? '';
  const simdi = useSimdi(60_000);
  const { veri, hata: yuklenemedi, yenile } = useVeri(`izin-ekle:${telefon}`, async () => {
    const [izinler, program] = await Promise.all([antrenorServisi.izinler(telefon), antrenorServisi.program(telefon)]);
    return { izinler, program };
  });
  const [bas, setBas] = useState<Gun | null>(null);
  const [bit, setBit] = useState<Gun | null>(null);
  useDegisti([bas, bit]);
  const { bekliyor, hata, setHata, calistir } = useIslem();
  const izin = bas ? { bas, bit: bit ?? bas } : null;
  const dersler = izin && veri ? veri.program.filter((d) => acik(d, simdi) && izinli([izin], d.gun)) : [];
  const sec = (g: Gun) => {
    setHata('');
    // İlk dokunuş başlangıcı, ikincisi bitişi belirler; üçüncüsü seçimi yeniden başlatır.
    if (bas && !bit && g > bas) return setBit(g);
    setBas(g);
    setBit(null);
  };
  const bugun = trSimdi(simdi).gun;
  return (
    <Adim
      baslik="İzin ekle"
      aciklama="Tek gün için bir tarihe, birden fazla gün için sırasıyla başlangıç ve bitiş tarihine dokununuz."
      geri={geriGit}
      alt={
        <>
          <Hata metin={hata} />
          <AnaDugme ad={izin ? `${izinYaz(izin)} iznini kaydet` : 'Tarih seçiniz'} pasif={!izin} bekliyor={bekliyor} bas={() => izin && calistir(() => antrenorServisi.izinEkle(telefon, izin), sormadanCik, 'İzin kaydedildi.')} />
        </>
      }>
      {yuklenemedi ? (
        <Durum baslik="Programınız yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
      ) : !veri ? (
        <Durum />
      ) : (
        <Bolum ad="Tarihler">
          <AyTakvimi bas={bas} bit={bit} ilk={bugun} son={gunEkle(bugun, IZIN_UFKU)} kapali={(g) => izinli(veri.izinler, g)} sec={sec} />
        </Bolum>
      )}
      {dersler.length > 0 && (
        <Bolum ad="Bu tarihlerdeki dersleriniz" not="Ayrılmış dersler iptal edilmez. Değişiklik için tesisinizle görüşmeniz gerekmektedir.">
          <BilgiKutusu satirlar={dersler.map((d) => [`${gunParcala(d.gun).kisaTarih} ${saatYaz(d.saat)}`, d.ad])} />
        </Bolum>
      )}
    </Adim>
  );
}
