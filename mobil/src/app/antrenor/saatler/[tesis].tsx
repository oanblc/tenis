import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { sormadanCik, useDegisti } from '@/tasarim/ayrilma';
import { geriGit } from '@/tasarim/geri';
import { HaftaFormu } from '@/ders/HaftaFormu';
import { HAFTA, type HaftaSaatleri } from '@/ders/saatler';
import { useOturum } from '@/giris/oturum';
import { useIslem } from '@/rezervasyon/islem';
import { Adim, AnaDugme, Durum, Hata } from '@/tasarim/parcalar';
import type { Tesis } from '@/tesis/tipler';
import { antrenorServisi, tesisServisi, useVeri } from '@/tesis/veri';

export default function CalismaSaatleri() {
  const { tesis: tesisId } = useLocalSearchParams<{ tesis: string }>();
  const telefon = useOturum().kullanici?.telefon ?? '';
  const { veri, hata, yenile } = useVeri(`calisma:${telefon}:${tesisId}`, async () => {
    const [tesis, liste] = await Promise.all([tesisServisi.tesis(tesisId), antrenorServisi.saatler(telefon)]);
    const kayit = liste.find((x) => x.yer.tesisId === tesisId);
    return tesis && kayit ? { tesis, saatler: kayit.saatler } : null;
  });
  if (veri) return <Form telefon={telefon} tesis={veri.tesis} ilk={veri.saatler} />;
  return (
    <Adim baslik="Çalışma saatleri" aciklama="" geri={geriGit}>
      {hata ? <Durum baslik="Çalışma saatleri yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} /> : veri === null ? <Durum baslik="Çalışma saati belirlenemez" metin="Bu tesiste antrenör olarak tanımlı değilsiniz." dugme="Geri dön" bas={geriGit} /> : <Durum />}
    </Adim>
  );
}

function Form({ telefon, tesis, ilk }: { telefon: string; tesis: Tesis; ilk: HaftaSaatleri | null }) {
  const [h, setH] = useState<HaftaSaatleri>(() => ilk ?? HAFTA.map(() => ({ bas: tesis.acilis, bit: tesis.kapanis })));
  const degisti = useDegisti(h);
  const { bekliyor, hata, setHata, calistir } = useIslem();
  return (
    <Adim
      baslik="Çalışma saatleri"
      aciklama={`${tesis.ad}\nÖğrencileriniz yalnızca bu saatlere ders ayırabilir. Daha önce ayrılmış dersler değişmez.`}
      geri={geriGit}
      alt={
        <>
          <Hata metin={hata} />
          <AnaDugme simge="onay" ad="Çalışma saatlerini kaydet" pasif={ilk !== null && !degisti} bekliyor={bekliyor} bas={() => calistir(() => antrenorServisi.saatKaydet(telefon, tesis.id, h), sormadanCik, 'Çalışma saatleri kaydedildi.')} />
        </>
      }>
      <HaftaFormu ad="Çalışma günleri" bos="Çalışma günü seçilmediğinde size ders ayrılamaz." acilis={tesis.acilis} kapanis={tesis.kapanis} h={h} degis={(yeni) => { setHata(''); setH(yeni); }} />
    </Adim>
  );
}
