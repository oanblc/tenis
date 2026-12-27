import { router, useLocalSearchParams } from 'expo-router';

import { geriGit } from '@/tasarim/geri';
import { DersSatiri, SayimKarti } from '@/ders/Kart';
import { paketDurumu, type PaketDurumu } from '@/ders/kurallar';
import { useOturum } from '@/giris/oturum';
import { useIslem } from '@/rezervasyon/islem';
import { BilgiKutusu } from '@/tasarim/BilgiKutusu';
import { Bolum } from '@/tasarim/form';
import { Adim, AnaDugme, Durum, GelistirmeNotu, Hata, Ikincil } from '@/tasarim/parcalar';
import { tl } from '@/tesis/saat';
import { dersServisi, useSimdi, useVeri } from '@/tesis/veri';

const METIN: Record<PaketDurumu, string> = {
  talep: 'Paket talebiniz tesise iletilmiştir. Ödemenizi tesiste yaptığınızda paketiniz kullanıma açılır.',
  aktif: 'Katıldığınız dersler ile süresi içinde iptal edilmeyen dersler paketinizden düşülür.',
  reddedildi: 'Tesis paket talebinizi onaylamamıştır. Ayrıntılı bilgi için tesisle iletişime geçebilirsiniz.',
  'geri-cekildi': 'Paket talebiniz geri çekilmiştir.',
  iptal: 'Paketiniz tesis tarafından iptal edilmiştir. Ayrıntılı bilgi için tesisle iletişime geçebilirsiniz.',
  'suresi-doldu': 'Kalan ders haklarınız korunmaktadır. Kullanmaya devam edebilmek için tesisten süre uzatma talep edebilirsiniz.',
  tamamlandi: 'Bu paketteki tüm ders hakları kullanılmıştır.',
};

export default function PaketEkrani() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const telefon = useOturum().kullanici?.telefon ?? '';
  const simdi = useSimdi();
  const { veri, hata: yuklenemedi, yenile, tazele } = useVeri(`paket:${telefon}:${id}`, () => dersServisi.paket(telefon, id));
  const { bekliyor, hata, calistir } = useIslem();
  const geri = geriGit;

  if (!veri) {
    return (
      <Adim baslik="Ders paketi" aciklama="" geri={geri}>
        {yuklenemedi ? (
          <Durum baslik="Paket bilgileri yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
        ) : veri === null ? (
          <Durum baslik="Paket bulunamadı" metin="Bu paket hesabınıza tanımlı değildir." dugme="Geri dön" bas={geri} />
        ) : (
          <Durum />
        )}
      </Adim>
    );
  }

  const { paket, sayim, dersler } = veri;
  const durum = paketDurumu(veri, simdi);
  const alt =
    durum === 'talep' ? (
      <Ikincil tehlikeli ad="Talebi geri çek" bas={() => calistir(() => dersServisi.talebiGeriCek(telefon, id), geri, 'Paket talebiniz geri çekildi.')} />
    ) : durum === 'aktif' ? (
      <AnaDugme ad={sayim.bos > 0 ? 'Ders tarihi seç' : 'Tüm dersleriniz ayrıldı'} pasif={sayim.bos === 0} bas={() => router.push({ pathname: '/ders/[paket]', params: { paket: id } })} />
    ) : durum === 'suresi-doldu' && !paket.uzatma ? (
      <AnaDugme ad="Süre uzatma talep et" bekliyor={bekliyor} bas={() => calistir(() => dersServisi.uzatmaIste(telefon, id).finally(tazele), undefined, 'Talebiniz tesise iletildi.')} />
    ) : undefined;

  return (
    <Adim
      baslik={paket.tesisAd}
      aciklama={
        durum === 'suresi-doldu' && paket.uzatma
          ? paket.uzatma === 'istendi'
            ? 'Süre uzatma talebiniz tesise iletilmiştir.'
            : 'Tesis süre uzatma talebinizi onaylamamıştır. Ayrıntılı bilgi için tesisle iletişime geçebilirsiniz.'
          : METIN[durum]
      }
      geri={geri}
      alt={alt}>
      <SayimKarti ozet={veri} simdi={simdi} />
      <Hata metin={hata} />
      <Bolum ad="Paket bilgileri" >
        <BilgiKutusu satirlar={[['Ders sayısı', String(paket.ders)], ['Ücret', tl(paket.fiyat)], ['Antrenör', paket.antrenorAd], ['Ödeme', paket.odeme ? `Alındı (${paket.odeme})` : 'Tesiste yapılacak']]} />
        {durum === 'talep' && <GelistirmeNotu metin="Geliştirme sürümü: talebi Hesabım bölümünden tesis yetkilisinin hesabına geçerek yanıtlayınız" />}
      </Bolum>
      {dersler.length > 0 && (
        <Bolum ad="Dersler">
          {dersler.map((r) => <DersSatiri key={r.id} r={r} simdi={simdi} bas={() => router.push({ pathname: '/rezervasyon/[id]', params: { id: r.id } })} />)}
        </Bolum>
      )}
    </Adim>
  );
}
