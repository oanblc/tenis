import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { sunucuda } from '@/sunucu/kimlik';
import { geriGit } from '@/tasarim/geri';
import { AntrenorNotuKutusu } from '@/ders/NotKutusu';
import { dersDustu, dersNotu } from '@/ders/kurallar';
import type { DavetDurumu } from '@/davet/kurallar';
import { useOturum } from '@/giris/oturum';
import { MacSatiri } from '@/mac/Maclar';
import { macBaslatilabilir, macDurumu, type MacGorunumu } from '@/mac/kurallar';
import { siraliOzeti, type SiraliGorunumu } from '@/mac/sirali';
import { BilgiKarti } from '@/rezervasyon/Kart';
import { acik, bitisi, suresi, NEDENIYLE, RezervasyonHatasi, durumu, musteriIptali, kalanSure, type Durum as RezervasyonDurumu, type Rezervasyon } from '@/rezervasyon/kurallar';
import { SatirDugme } from '@/tasarim/form';
import { sor } from '@/tasarim/Popup';
import { Adim, AnaDugme, Durum, GelistirmeNotu, Hata, Ikincil } from '@/tasarim/parcalar';
import { renk, yazi } from '@/tasarim/tema';
import { Vurgu } from '@/tasarim/Vurgu';
import { aralikYaz, kortNotu, tl, zamanYaz } from '@/tesis/saat';
import { davetServisi, dersServisi, macServisi, rezervasyonServisi, useSimdi, useVeri } from '@/tesis/veri';

const METIN: Record<RezervasyonDurumu, [baslik: string, aciklama: string]> = {
  bekliyor: ['Talebiniz değerlendiriliyor', 'Rezervasyon talebiniz tesise iletilmiştir. Yanıt verilene kadar seçtiğiniz süre adınıza ayrılır.'],
  onayli: ['Rezervasyonunuz onaylandı', 'Tesise girişte aşağıdaki kodu görevliye göstermeniz yeterlidir.'],
  reddedildi: ['Talebiniz onaylanmadı', 'Tesis, seçtiğiniz saat için talebinizi onaylamamıştır. Farklı bir saat için yeni bir talep oluşturabilirsiniz.'],
  'suresi-doldu': ['Talebinizin süresi doldu', 'Tesis belirlenen süre içinde yanıt vermediği için talebiniz kapatılmıştır. Farklı bir saat için yeni bir talep oluşturabilirsiniz.'],
  iptal: ['Rezervasyonunuz iptal edildi', 'İptal işleminiz tamamlanmıştır. Bu rezervasyon için ücret alınmaz.'],
  tamamlandi: ['Rezervasyonunuz tamamlandı', 'Bu rezervasyonun kullanım süresi sona ermiştir.'],
};

function metin(r: Rezervasyon, durum: RezervasyonDurumu): [baslik: string, aciklama: string] {
  const tesisten = `tesis tarafından${r.iptalNedeni ? ` ${NEDENIYLE[r.iptalNedeni]}` : ''} iptal edilmiştir.`;
  if (r.ders) {
    if (durum === 'onayli' && !r.ders.katilim) return ['Dersiniz ayrıldı', METIN.onayli[1]];
    if (durum !== 'iptal') return ['Ders bilgileri', r.ders.katilim ? `${dersNotu(r, 0)}.` : 'Katılım bilginiz tesis veya antrenörünüz tarafından işlenecektir.'];
    if (r.iptalEden === 'tesis') return ['Dersiniz iptal edildi', `Dersiniz ${tesisten} Ders hakkınız paketinize iade edilmiştir.`];
    return ['Dersiniz iptal edildi', dersDustu(r) ? 'İptal süresi geçtiği için paketinizden 1 ders hakkı düşülmüştür.' : 'Ders hakkınız paketinize iade edilmiştir.'];
  }
  if (durum === 'iptal' && r.iptalEden === 'tesis') return ['Rezervasyonunuz iptal edildi', `Rezervasyonunuz ${tesisten} Bu rezervasyon için ücret alınmaz. Farklı bir saat için yeni bir rezervasyon oluşturabilirsiniz.`];
  return METIN[durum];
}

export default function RezervasyonEkrani() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { kullanici } = useOturum();
  const telefon = kullanici?.telefon ?? '';
  const { veri, hata, yenile, tazele } = useVeri(`rezervasyon:${telefon}:${id}`, async () => {
    const [r, not, mac, davet, sirali] = await Promise.all([rezervasyonServisi.getir(telefon, id), dersServisi.antrenorNotu(telefon, id), macServisi.rezervasyonMaci(telefon, id), davetServisi.durum(telefon, id), macServisi.sirali(telefon, id)]);
    return r && { r, not, mac, davet, sirali };
  });
  const geri = geriGit;

  if (veri) return <Ayrinti r={veri.r} not={veri.not} mac={veri.mac} davet={veri.davet} sirali={veri.sirali} tazele={tazele} geri={geri} />;
  return (
    <Adim baslik="Rezervasyon" aciklama="" geri={geri}>
      {hata ? (
        <Durum baslik="Rezervasyon bilgileri yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
      ) : veri === null ? (
        <Durum baslik="Rezervasyon bulunamadı" metin="Bu rezervasyon hesabınıza tanımlı değildir." dugme="Rezervasyonlarımı görüntüle" bas={geri} />
      ) : (
        <Durum />
      )}
    </Adim>
  );
}

function Ayrinti({ r, not, mac, davet, sirali, tazele, geri }: { r: Rezervasyon; not: string | null; mac: MacGorunumu | null; davet: DavetDurumu | null; sirali: SiraliGorunumu | null; tazele: () => void; geri: () => void }) {
  const simdi = useSimdi(1000);
  const [hataMetni, setHataMetni] = useState('');
  const mesgul = useRef(false);
  const durum = durumu(r, simdi);
  const [baslik, aciklama] = metin(r, durum);
  const iptal = musteriIptali(r, simdi);
  const ad = r.ders ? 'Dersi iptal et' : 'Rezervasyonu iptal et';
  const talep = durum === 'bekliyor';
  const acilabilir = !r.ders && (durum === 'reddedildi' || durum === 'suresi-doldu' || durum === 'iptal');

  const macAcik = mac && macDurumu(mac, simdi) === 'devam';

  const iptalEt = async () => {
    if (mesgul.current) return;
    mesgul.current = true;
    setHataMetni('');
    try {
      await rezervasyonServisi.iptal(r.telefon, r.id);
    } catch (e) {
      setHataMetni(e instanceof RezervasyonHatasi ? e.message : 'İşleminiz tamamlanamadı. Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz.');
    } finally {
      mesgul.current = false;
      tazele();
    }
  };
  const iptalSor = () =>
    sor(
      talep ? 'Talebi geri çek' : ad,
      talep ? 'Talebiniz geri çekilecek ve seçtiğiniz saat yeniden kullanıma açılacaktır.' : iptal === 'ders-duser'
          ? `Dersin başlamasına ${r.iptalSaat} saatten az kaldığı için paketinizden 1 ders hakkı düşülecektir.`
          : r.ders
            ? 'Dersiniz iptal edilecek ve ders hakkınız paketinize iade edilecektir.'
            : 'Rezervasyonunuz iptal edilecek ve saat yeniden kullanıma açılacaktır.',
      [
        { text: 'Vazgeç', style: 'cancel' },
        { text: talep ? 'Talebi geri çek' : 'İptal et', style: 'destructive', onPress: iptalEt },
      ],
    );

  return (
    <Adim
      baslik={baslik}
      aciklama={aciklama}
      geri={geri}
      alt={
        macAcik ? (
          <AnaDugme ad="Canlı skoru aç" bas={() => router.push({ pathname: '/mac/[id]', params: { id: mac.id } })} />
        ) : sirali && macBaslatilabilir(r, simdi) ? (
          <AnaDugme ad="Sıralı maçı aç" bas={() => router.push({ pathname: '/sirali/[id]', params: { id: r.id } })} />
        ) : macBaslatilabilir(r, simdi) ? (
          <AnaDugme ad={mac ? 'Yeni maç başlat' : 'Maçı başlat'} bas={() => router.push({ pathname: '/mac-baslat/[id]', params: { id: r.id } })} />
        ) : iptal !== 'kapali' ? (
          <Ikincil tehlikeli ad={talep ? 'Talebi geri çek' : ad} bas={iptalSor} />
        ) : acilabilir ? (
          <Ikincil ad="Tesisin uygun saatlerini görüntüle" bas={() => router.push({ pathname: '/tesis/[id]', params: { id: r.tesisId } })} />
        ) : undefined
      }>
      {talep && r.sonYanit !== null && (
        <View style={[s.kutu, { backgroundColor: renk.bekleme }]}>
          <Text style={s.etiket}>Kalan yanıt süresi</Text>
          <Text style={s.buyuk} maxFontSizeMultiplier={1.3}>{kalanSure(r.sonYanit - simdi)}</Text>
          <Text style={s.etiket}>Son zaman: {zamanYaz(r.sonYanit, simdi)}</Text>
        </View>
      )}
      {r.tasima && durum === 'onayli' && (
        <Vurgu simge="uyari" bosluk={12} baslik={`Yeni kortunuz: ${r.kortAd}`} metin={`${r.tasima.eskiKortAd}, ${NEDENIYLE[r.tasima.neden]} kapatıldığı için rezervasyonunuz taşınmıştır. Ücretiniz değişmemiştir. Başlangıç saatine kadar ücretsiz iptal edebilirsiniz.`} />
      )}
      {r.kisaltma && r.kayit === 'onayli' && (
        <Vurgu simge="uyari" bosluk={12} baslik={`Yeni saat aralığı: ${aralikYaz(r.saat, bitisi(r))}`} metin={`Kort, ${NEDENIYLE[r.kisaltma.neden]} kapatıldığı için ${aralikYaz(r.saat, r.kisaltma.eskiBitis)} rezervasyonu kısaltılmıştır. Ücret, yalnızca kullanılan süre için alınır.`} />
      )}
      {durum === 'onayli' && !r.ders?.katilim && (
        <View style={[s.kutu, { backgroundColor: r.ders ? renk.ders : renk.lime }]}>
          <Text style={s.etiket} maxFontSizeMultiplier={1.3}>Giriş kodu</Text>
          <Text style={s.buyuk} maxFontSizeMultiplier={1.3}>{r.kod}</Text>
        </View>
      )}
      {davet && acik(r, simdi) && (
        <View style={{ marginBottom: 12, gap: 12 }}>
          <SatirDugme simge="kisiler" ad="Oyuncular" not={davet.oyuncular.length > 0 ? davet.oyuncular.map((o) => o.ad).join(', ') : 'Birlikte oynayacağınız kişileri davet edebilirsiniz.'} bas={() => router.push({ pathname: '/davet-yonet/[id]', params: { id: r.id } })} />
          {durum === 'onayli' && !sirali && davet.oyuncular.length > 0 && <SatirDugme simge="degistir" ad="Sıralı maç" not="3 veya 4 oyuncuyla sırayla oynayabilirsiniz." bas={() => router.push({ pathname: '/sirali-kur/[id]', params: { id: r.id } })} />}
        </View>
      )}
      {sirali && (
        <View style={{ marginBottom: 12 }}>
          <SatirDugme simge="degistir" ad="Sıralı maç" not={siraliOzeti(sirali)} bas={() => router.push({ pathname: '/sirali/[id]', params: { id: r.id } })} />
        </View>
      )}
      <BilgiKarti
        zemin={r.zemin}
        gun={r.gun}
        saat={r.saat}
        sure={suresi(r)}
        satirlar={[
          ['Tesis', `${r.tesisAd}, ${r.semt}`],
          ['Kort', r.kortAd],
          ['Zemin', kortNotu(r)],
          ...(r.ders ? ([['Antrenör', r.ders.antrenorAd], ['Paket', dersNotu(r, simdi)]] as [string, string][]) : ([['Ücret', tl(r.tutar)]] as [string, string][])),
          ...(!r.ders && (talep || durum === 'onayli') ? ([['Ödeme', 'Tesiste yapılır']] as [string, string][]) : []),
        ]}
      />
      {not && (
        <View style={{ marginTop: 12 }}>
          <AntrenorNotuKutusu baslik="Antrenörünüzün notu" metin={not} alt={r.ders?.antrenorAd} />
        </View>
      )}
      {durum === 'onayli' && iptal === 'kapali' && !r.ders && !macBaslatilabilir(r, simdi) && <Text style={s.kural}>İptal süresi geçmiştir. Değişiklik için tesisle iletişime geçebilirsiniz.</Text>}
      {mac && <View style={{ marginTop: 12 }}><MacSatiri m={mac} simdi={simdi} /></View>}
      {durum === 'onayli' && !r.ders && !mac && !macBaslatilabilir(r, simdi) && <Text style={s.kural}>Rezervasyon saatiniz geldiğinde bu sayfadan maç başlatabilir ve skoru canlı olarak takip edebilirsiniz.</Text>}
      <Hata metin={hataMetni} />
      {talep && !sunucuda(r.id) && <GelistirmeNotu metin="Geliştirme sürümü: yanıt için Hesabım bölümünden tesis yetkilisinin hesabına geçiniz" />}
    </Adim>
  );
}

const s = StyleSheet.create({
  kutu: { marginBottom: 12, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 24, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' },
  kural: { marginTop: 12, fontFamily: yazi.normal, fontSize: 15, lineHeight: 22, color: renk.soluk },
  etiket: { fontFamily: yazi.orta, fontSize: 16, color: renk.murekkep },
  buyuk: { fontFamily: yazi.ince, fontSize: 34, lineHeight: 40, letterSpacing: -1, color: renk.murekkep, fontVariant: ['tabular-nums'] },
});
