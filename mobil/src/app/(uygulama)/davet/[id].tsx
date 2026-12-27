import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { geriGit } from '@/tasarim/geri';
import { useOturum } from '@/giris/oturum';
import { KodKutusu } from '@/mac/KodKutusu';
import { MacSatiri } from '@/mac/Maclar';
import { macDurumu } from '@/mac/kurallar';
import { siraliOzeti } from '@/mac/sirali';
import { BilgiKarti } from '@/rezervasyon/Kart';
import { useIslem } from '@/rezervasyon/islem';
import { NEDENIYLE, acik, bitisi, durumu, suresi, type Durum as RezervasyonDurumu } from '@/rezervasyon/kurallar';
import { BilgiKutusu } from '@/tasarim/BilgiKutusu';
import { SatirDugme } from '@/tasarim/form';
import { sor } from '@/tasarim/Popup';
import { Adim, AnaDugme, Durum, Hata, Ikincil } from '@/tasarim/parcalar';
import { aralikYaz, kortNotu } from '@/tesis/saat';
import { davetServisi, macServisi, useSimdi, useVeri } from '@/tesis/veri';

const METIN: Record<RezervasyonDurumu, [baslik: string, aciklama: string]> = {
  bekliyor: ['Tesis onayı bekleniyor', 'Rezervasyon talebi tesis tarafından değerlendirilmektedir.'],
  onayli: ['Rezervasyon onaylandı', 'Tesise girişte aşağıdaki kodu görevliye göstermeniz yeterlidir.'],
  reddedildi: ['Rezervasyon onaylanmadı', 'Tesis, seçilen saat için talebi onaylamamıştır.'],
  'suresi-doldu': ['Talebin süresi doldu', 'Tesis belirlenen süre içinde yanıt vermediği için talep kapatılmıştır.'],
  iptal: ['Rezervasyon iptal edildi', 'Bu rezervasyon iptal edilmiştir.'],
  tamamlandi: ['Rezervasyon tamamlandı', 'Rezervasyonun kullanım süresi sona ermiştir.'],
};

export default function DavetliRezervasyon() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const telefon = useOturum().kullanici?.telefon ?? '';
  const simdi = useSimdi(15_000);
  const { veri: r, hata: yuklenemedi, yenile } = useVeri(`davetli:${telefon}:${id}`, async () => {
    const [kayit, sirali, mac] = await Promise.all([davetServisi.getir(telefon, id), macServisi.sirali(telefon, id), macServisi.rezervasyonMaci(telefon, id)]);
    return kayit && { ...kayit, sirali, mac };
  });
  const { hata, calistir } = useIslem();
  const geri = geriGit;
  if (!r) {
    return (
      <Adim baslik="Rezervasyon" aciklama="" geri={geri}>
        {yuklenemedi ? (
          <Durum baslik="Rezervasyon bilgileri yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
        ) : r === null ? (
          <Durum baslik="Rezervasyon bulunamadı" metin="Bu rezervasyonun oyuncuları arasında yer almıyorsunuz." dugme="Rezervasyonlarımı görüntüle" bas={geri} />
        ) : (
          <Durum />
        )}
      </Adim>
    );
  }
  const durum = durumu(r, simdi);
  const { mac } = r;
  const macAcik = mac && macDurumu(mac, simdi) === 'devam';
  const [baslik, aciklama] = METIN[durum];
  const ayrilSor = () =>
    sor('Rezervasyondan ayrıl', `Oyuncu listesinden çıkarılacaksınız. Rezervasyon ${r.ad} adına geçerliliğini korur.`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Ayrıl', style: 'destructive', onPress: () => calistir(() => davetServisi.ayril(telefon, id), geri, 'Rezervasyondan ayrıldınız.') },
    ]);
  return (
    <Adim baslik={baslik} aciklama={aciklama} geri={geri} alt={<><Hata metin={hata} />{macAcik ? <AnaDugme ad="Canlı skoru aç" bas={() => router.push({ pathname: '/mac/[id]', params: { id: mac.id } })} /> : acik(r, simdi) && <Ikincil tehlikeli ad="Rezervasyondan ayrıl" bas={ayrilSor} />}</>}>
      <View style={{ gap: 12 }}>
        {durum === 'onayli' && r.girisKodu && <KodKutusu ad="Giriş kodu" kod={r.girisKodu} />}
        {durum === 'onayli' && r.tasima && <BilgiKutusu metin={`${r.tasima.eskiKortAd}, ${NEDENIYLE[r.tasima.neden]} kapatılmıştır. Yeni kortunuz: ${r.kortAd}.`} satirlar={[]} />}
        {durum === 'onayli' && r.kisaltma && <BilgiKutusu metin={`Kort, ${NEDENIYLE[r.kisaltma.neden]} kapatıldığı için rezervasyon ${aralikYaz(r.saat, r.kisaltma.eskiBitis)} yerine ${aralikYaz(r.saat, bitisi(r))} olarak güncellenmiştir.`} satirlar={[]} />}
        {r.sirali && <SatirDugme simge="degistir" ad="Sıralı maç" not={siraliOzeti(r.sirali)} bas={() => router.push({ pathname: '/sirali/[id]', params: { id } })} />}
        <BilgiKarti
          zemin={r.zemin}
          gun={r.gun}
          saat={r.saat}
          sure={suresi(r)}
          satirlar={[['Tesis', `${r.tesisAd}, ${r.semt}`], ['Kort', r.kortAd], ['Zemin', kortNotu(r)], ['Davet eden', r.ad], ['Oyuncular', [r.ad, ...r.oyuncular].join(', ')]]}
        />
        {mac && <MacSatiri m={mac} simdi={simdi} />}
      </View>
    </Adim>
  );
}
