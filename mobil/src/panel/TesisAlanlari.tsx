import { telefonBicimle, tesisTelefonuSade } from '@/giris/telefon';
import { ilBul } from '@/konum/iller';
import { IlIlceAlani } from '@/konum/YerSecimi';
import { Bolum, SecimListesi, Sayac } from '@/tasarim/form';
import { MetinAlani } from '@/tasarim/parcalar';
import { KonumHaritasi } from '@/tesis/KonumHaritasi';
import { saatYaz } from '@/tesis/saat';
import type { OnayKurali, TesisAyari, TesisBilgisi } from '@/tesis/tipler';

const SAATLER = Array.from({ length: 25 }, (_, i) => i);
export const kapanisYaz = (n: number) => (n === 24 ? '24:00' : saatYaz(n));

export function BilgiAlanlari({ b, degis }: { b: TesisBilgisi; degis: (yeni: Partial<TesisBilgisi>) => void }) {
  // Doğrulanan yer eski adrese aittir; adres değişince yeniden doğrulanır.
  const adresDegis = (yeni: Pick<Partial<TesisBilgisi>, 'sehir' | 'semt' | 'adres'>) => degis({ ...yeni, nokta: undefined });
  return (
    <>
    <Bolum ad="Tesis" not="Bu bilgiler tesis sayfanızda müşterilerinize gösterilir.">
      <MetinAlani ad="Tesis adı" value={b.ad} onChangeText={(ad) => degis({ ad })} maxLength={60} autoCapitalize="words" autoCorrect={false} />
      <IlIlceAlani il={b.sehir} ilce={b.semt} degis={(sehir, semt) => (sehir !== b.sehir || semt !== b.semt) && adresDegis({ sehir, semt })} />
      <MetinAlani ad="Açık adres" value={b.adres} onChangeText={(adres) => adresDegis({ adres })} maxLength={200} autoCorrect={false} multiline scrollEnabled={false} />
    </Bolum>
    <Bolum ad="Haritadaki yer">
      <KonumHaritasi il={ilBul(b.sehir)} ilce={b.semt} adres={b.adres} nokta={b.nokta} degis={(nokta) => degis({ nokta })} />
    </Bolum>
    <Bolum ad="İletişim" not="Müşterileriniz tesisinize bu bilgilerle ulaşır. Boş bıraktığınız bilgi gösterilmez.">
      <MetinAlani ad="Yetkili adı (isteğe bağlı)" value={b.iletisimAd ?? ''} onChangeText={(iletisimAd) => degis({ iletisimAd })} maxLength={60} autoCapitalize="words" autoCorrect={false} autoComplete="off" />
      <MetinAlani ad="Telefon (isteğe bağlı)" value={telefonBicimle(b.iletisimTelefon ?? '')} onChangeText={(x) => degis({ iletisimTelefon: tesisTelefonuSade(x) })} keyboardType="phone-pad" autoComplete="off" placeholder="Alan koduyla birlikte" />
    </Bolum>
    </>
  );
}

type Saat = Pick<TesisAyari, 'acilis' | 'kapanis' | 'aksam'>;

export function SaatAlanlari({ a, degis }: { a: Saat; degis: (yeni: Partial<Saat>) => void }) {
  return (
    <Bolum ad="Çalışma saatleri">
      <Sayac ad="Açılış" degerler={SAATLER.slice(0, 24)} deger={a.acilis} yaz={saatYaz} degis={(acilis) => degis({ acilis })} />
      <Sayac ad="Kapanış" degerler={SAATLER.slice(1)} deger={a.kapanis} yaz={kapanisYaz} degis={(kapanis) => degis({ kapanis })} />
      <Sayac ad="Akşam tarifesi" not="Akşam ücreti bu saatten itibaren uygulanır." degerler={SAATLER} deger={a.aksam} yaz={kapanisYaz} degis={(aksam) => degis({ aksam })} />
    </Bolum>
  );
}

export const onaySecenekleri = (aksam: number): { deger: OnayKurali; ad: string; not: string }[] => [
  { deger: 'otomatik', ad: 'Anında onay', not: 'Uygun saatler, tesis onayı beklenmeden kesinleşir.' },
  { deger: 'karisik', ad: 'Akşam saatlerinde onay', not: `Saat ${saatYaz(aksam)} ve sonrası için onayınız gerekir.` },
  { deger: 'onayli', ad: 'Tüm saatlerde onay', not: 'Her rezervasyon onayınızla kesinleşir.' },
];

export function OnayAlani({ onay, aksam, sec }: { onay: OnayKurali; aksam: number; sec: (o: OnayKurali) => void }) {
  return <SecimListesi secenekler={onaySecenekleri(aksam)} secili={onay} sec={sec} />;
}
