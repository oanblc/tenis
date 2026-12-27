import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { useOturum } from '@/giris/oturum';
import { useIslem } from '@/rezervasyon/islem';
import { EN_UZUN_ACIKLAMA, NEDENLER, sikayetHatasi, type SikayetNedeni } from '@/sikayet/kurallar';
import { sormadanCik, useDegisti } from '@/tasarim/ayrilma';
import { AcKapa, Bolum, SecimListesi } from '@/tasarim/form';
import { geriGit } from '@/tasarim/geri';
import { Adim, AnaDugme, Durum, Hata, MetinAlani } from '@/tasarim/parcalar';
import { sikayetServisi, useVeri } from '@/tesis/veri';

export default function SikayetEt() {
  const { no } = useLocalSearchParams<{ no: string }>();
  const telefon = useOturum().kullanici?.telefon ?? '';
  const { veri: hedef, hata: yuklenemedi, yenile } = useVeri(`sikayet:${telefon}:${no}`, () => sikayetServisi.hedef(telefon, no));
  const [s, setS] = useState<{ neden: SikayetNedeni | ''; aciklama: string; engelle: boolean }>({ neden: '', aciklama: '', engelle: false });
  useDegisti(s);
  const { bekliyor, hata, calistir } = useIslem();
  if (!hedef || hedef.bekleyen) {
    return (
      <Adim baslik="Oyuncuyu şikâyet et" aciklama="" geri={geriGit}>
        {yuklenemedi ? <Durum baslik="Oyuncu bilgileri yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
          : hedef ? <Durum simge="gecmis" baslik="Şikâyetiniz inceleniyor" metin={`${hedef.ad} hakkındaki şikâyetiniz sonuçlandığında size bildirim gönderilir.`} dugme="Geri dön" bas={geriGit} />
          : hedef === null ? <Durum baslik="Oyuncu bulunamadı" metin="Bu oyuncu şikâyet edilememektedir." dugme="Geri dön" bas={geriGit} /> : <Durum />}
      </Adim>
    );
  }
  const { neden, aciklama, engelle } = s;
  const gonder = () =>
    neden !== '' &&
    calistir(
      () => sikayetServisi.gonder(telefon, no, { neden, aciklama, engelle }),
      // Engellenen oyuncunun sayfası artık açılamaz.
      () => sormadanCik(engelle ? () => router.dismissTo('/rakip-bul') : geriGit),
      'Şikâyetiniz iletildi.',
    );
  return (
    <Adim
      baslik="Oyuncuyu şikâyet et"
      aciklama={`${hedef.ad} hakkındaki şikâyetinizi platform yönetimi inceler. Adınız bu oyuncuyla paylaşılmaz.`}
      geri={geriGit}
      alt={<><Hata metin={hata} /><AnaDugme ad="Şikâyeti gönder" pasif={neden === '' || sikayetHatasi({ neden, aciklama }) !== null} bekliyor={bekliyor} bas={gonder} /></>}>
      <Bolum ad="Şikâyet nedeni">
        <SecimListesi secenekler={NEDENLER.filter((n) => n.deger !== 'gelmedi' || hedef.macVar)} secili={neden} sec={(x) => x !== '' && setS({ ...s, neden: x })} />
      </Bolum>
      <Bolum ad="Açıklama">
        <MetinAlani ad={neden === 'diger' ? 'Yaşadığınız durum' : 'Yaşadığınız durum (isteğe bağlı)'} value={aciklama} onChangeText={(x) => setS({ ...s, aciklama: x })} maxLength={EN_UZUN_ACIKLAMA} multiline scrollEnabled={false} />
        {!hedef.engelli && <AcKapa ad="Bu oyuncuyu engelle" not="Birbirinizi göremez ve teklif gönderemezsiniz." acik={engelle} degis={(x) => setS({ ...s, engelle: x })} />}
      </Bolum>
    </Adim>
  );
}
