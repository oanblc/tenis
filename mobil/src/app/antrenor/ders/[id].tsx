import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { geriGit } from '@/tasarim/geri';
import { AntrenorNotuKutusu } from '@/ders/NotKutusu';
import { AntrenorDersSatiri } from '@/ders/Program';
import { dersNotu, katilimBekler } from '@/ders/kurallar';
import { useOturum } from '@/giris/oturum';
import { BilgiKarti } from '@/rezervasyon/Kart';
import { useIslem } from '@/rezervasyon/islem';
import { NEDENIYLE } from '@/rezervasyon/kurallar';
import { Liste } from '@/tasarim/grup';
import { Bolum } from '@/tasarim/form';
import { Adim, AnaDugme, Durum, Hata, Ikincil } from '@/tasarim/parcalar';
import { kortNotu } from '@/tesis/saat';
import { antrenorServisi, useSimdi, useVeri } from '@/tesis/veri';

export default function AntrenorDers() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const telefon = useOturum().kullanici?.telefon ?? '';
  const simdi = useSimdi();
  const { veri, hata: yuklenemedi, yenile, tazele } = useVeri(`antrenor-ders:${telefon}:${id}`, () => antrenorServisi.ders(telefon, id));
  const { bekliyor, hata, calistir } = useIslem();
  const geri = geriGit;
  if (!veri) {
    return (
      <Adim baslik="Ders" aciklama="" geri={geri}>
        {yuklenemedi ? (
          <Durum baslik="Ders bilgileri yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
        ) : veri === null ? (
          <Durum baslik="Ders bulunamadı" metin="Bu ders programınızda bulunmamaktadır." dugme="Geri dön" bas={geri} />
        ) : (
          <Durum />
        )}
      </Adim>
    );
  }
  const { ders: d, paket, onceki } = veri;
  const bekler = katilimBekler(d, simdi);
  const isle = (k: 'geldi' | 'gelmedi') => calistir(() => antrenorServisi.katilim(telefon, id, k).finally(tazele), undefined, 'Katılım bilgisi kaydedildi.');
  return (
    <Adim
      baslik={d.ad}
      aciklama={bekler ? 'Öğrencinin derse katılım bilgisini işleyiniz. Her iki durumda da paketten 1 ders düşülür.' : `${dersNotu(d, simdi)}.`}
      geri={geri}
      alt={
        bekler && (
          <Liste>
            <Hata metin={hata} />
            <AnaDugme simge="onay" ad="Katılım sağlandı" bekliyor={bekliyor} bas={() => isle('geldi')} />
            <Ikincil ad="Katılım sağlanmadı" bas={() => isle('gelmedi')} />
          </Liste>
        )
      }>
      <BilgiKarti
        zemin={d.zemin}
        gun={d.gun}
        saat={d.saat}
        satirlar={[
          ['Tesis', d.tesisAd],
          ['Kort', d.kortAd],
          ...((d.tasima && d.kayit === 'onayli' ? [['Kort değişikliği', `${d.tasima.eskiKortAd}, ${NEDENIYLE[d.tasima.neden]}`]] : []) as [string, string][]),
          ['Zemin', kortNotu(d)],
          ...((paket ? [['Kalan ders', `${paket.kalan} / ${paket.ders}`]] : []) as [string, string][]),
        ]}
      />
      <View style={{ height: 20 }} />
      <Bolum ad="Ders notu" not={d.not ? undefined : d.kayit !== 'onayli' ? 'İptal edilen derslere not eklenemez.' : 'Bu derse ait çalışma konularını ve değerlendirmenizi kaydedebilirsiniz.'}>
        {d.not && <AntrenorNotuKutusu metin={d.not.metin} alt={d.not.paylasildi ? 'Öğrenciyle paylaşıldı' : 'Yalnızca siz görebilirsiniz'} />}
        {(d.kayit === 'onayli' || d.not) && <Ikincil ad={d.not ? 'Notu düzenle' : 'Not ekle'} bas={() => router.push({ pathname: '/antrenor/not/[id]', params: { id } })} />}
      </Bolum>
      {onceki.length > 0 && (
        <Bolum ad="Önceki dersler" not="Bu öğrenciyle yaptığınız dersler ve notlarınız.">
          {onceki.map((o) => <AntrenorDersSatiri key={o.id} ders={o} simdi={simdi} tarihli gecmiste />)}
        </Bolum>
      )}
    </Adim>
  );
}
