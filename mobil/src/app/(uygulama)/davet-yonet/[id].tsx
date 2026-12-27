import { useLocalSearchParams } from 'expo-router';
import { Share } from 'react-native';

import { geriGit } from '@/tasarim/geri';
import { EN_COK_DAVETLI } from '@/davet/kurallar';
import { useOturum } from '@/giris/oturum';
import { KodKutusu } from '@/mac/KodKutusu';
import { useIslem } from '@/rezervasyon/islem';
import { acik, bitisi } from '@/rezervasyon/kurallar';
import { Bolum, KayitSatiri } from '@/tasarim/form';
import { sor } from '@/tasarim/Popup';
import { Adim, AnaDugme, Durum, Hata, Ikincil } from '@/tasarim/parcalar';
import { aralikYaz, gunParcala } from '@/tesis/saat';
import { davetServisi, rezervasyonServisi, useSimdi, useVeri } from '@/tesis/veri';

export default function DavetYonet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { kullanici } = useOturum();
  const telefon = kullanici?.telefon ?? '';
  const simdi = useSimdi();
  const { veri, hata: yuklenemedi, yenile, tazele } = useVeri(`davet:${telefon}:${id}`, async () => {
    const [r, d] = await Promise.all([rezervasyonServisi.getir(telefon, id), davetServisi.durum(telefon, id)]);
    return r && d && { r, d };
  });
  const { bekliyor, hata, calistir } = useIslem();
  const paylas = () => {
    if (!veri?.d.kod) return;
    const { r, d } = veri;
    void Share.share({
      message: `${kullanici?.ad} sizi ${gunParcala(r.gun).uzun} ${aralikYaz(r.saat, bitisi(r))} saatleri için ${r.tesisAd} tesisindeki kort rezervasyonuna davet etmektedir. Uygulamada Rezervasyon sekmesindeki "Davet koduyla katıl" düğmesine dokunarak ${d.kod} kodunu girebilirsiniz.`,
    }).catch(() => {});
  };
  const cikarSor = (no: number, ad: string) =>
    sor('Oyuncuyu çıkar', `${ad} bu rezervasyondan çıkarılacak ve davet kodu yenilenecektir.`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Oyuncuyu çıkar', style: 'destructive', onPress: () => calistir(() => davetServisi.cikar(telefon, id, no).finally(tazele), undefined, 'Oyuncu çıkarıldı.') },
    ]);
  const dolu = veri ? veri.d.oyuncular.length >= EN_COK_DAVETLI : false;
  return (
    <Adim
      baslik="Oyuncular"
      aciklama={`Bu rezervasyona en fazla ${EN_COK_DAVETLI} oyuncu davet edebilirsiniz. Davet ettiğiniz kişiler rezervasyonu görür, ancak iptal edemez.`}
      geri={geriGit}
      alt={
        <>
          <Hata metin={hata} />
          {veri && acik(veri.r, simdi) && !veri.d.kod && <AnaDugme ad="Davet kodu oluştur" bekliyor={bekliyor} bas={() => calistir(() => davetServisi.olustur(telefon, id).finally(tazele))} />}
        </>
      }>
      {yuklenemedi ? (
        <Durum baslik="Oyuncular yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
      ) : veri === undefined ? (
        <Durum />
      ) : !veri || !acik(veri.r, simdi) ? (
        <Durum baslik="Davet gönderilemez" metin="Bu rezervasyon için oyuncu işlemi artık yapılamaz." />
      ) : (
        <>
          {veri.d.kod && !dolu && (
            <Bolum ad="Davet kodu" not="Kodu yalnızca birlikte oynayacağınız kişilerle paylaşınız.">
              <KodKutusu ad="Davet kodu" kod={veri.d.kod} />
              <Ikincil ad="Daveti paylaş" bas={paylas} />
            </Bolum>
          )}
          <Bolum ad="Katılan oyuncular" not={dolu ? 'Oyuncu sınırına ulaşılmıştır.' : veri.d.oyuncular.length === 0 ? 'Davetinizi kabul eden oyuncular burada listelenir.' : undefined}>
            {veri.d.oyuncular.map((o) => (
              <KayitSatiri key={o.no} ad={o.ad} kaldir={{ ad: `${o.ad} adlı oyuncuyu çıkar`, bas: () => cikarSor(o.no, o.ad) }} />
            ))}
          </Bolum>
        </>
      )}
    </Adim>
  );
}
