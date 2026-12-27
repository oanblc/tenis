import { router } from 'expo-router';

import { View } from 'react-native';

import { aniSayisi } from '@/ani/kurallar';
import { SatirDugme } from '@/tasarim/form';
import { Durum, Ikincil } from '@/tasarim/parcalar';
import { renk } from '@/tasarim/tema';
import { gunAdi, saatYaz } from '@/tesis/saat';
import { aniServisi, macServisi, useVeri } from '@/tesis/veri';

import { SkorKarti } from './SkorKarti';
import { MAC_DURUM_ADI, acikSetler, formatAdi, macDurumu, sonucDurumu, skorHesapla, skorYazisi, sonucAdi, type MacGorunumu } from './kurallar';
import { galip } from './sirali';

export function MacSatiri({ m, simdi }: { m: MacGorunumu; simdi: number }) {
  const durum = macDurumu(m, simdi);
  const sonuc = sonucDurumu(m, simdi);
  const skor = skorHesapla(m.format, m.ilkServis, m.sayilar);
  const canli = durum === 'devam';
  const durumAdi = sonuc ? sonucAdi(sonuc, m.rakibi, m.onaylayanAd) : MAC_DURUM_ADI[durum];
  const yer = `${gunAdi(m.yer.gun, simdi)} ${saatYaz(m.yer.saat)}, ${m.yer.tesisAd}`;
  const zemin = canli ? renk.lime : sonuc === 'bekliyor' && m.rakibi ? renk.bekleme : undefined;
  return (
    <SkorKarti
      ust={formatAdi(m.format)}
      durum={{ ad: durumAdi, renk: sonuc === 'itiraz' ? renk.hataZemin : sonuc === 'onaylandi' ? renk.lime : undefined }}
      oyuncular={m.oyuncular.map((ad) => ({ ad }))}
      setler={acikSetler(skor)}
      puan={canli ? skor.puan : undefined}
      servis={canli ? skor.servis : undefined}
      kazanan={canli ? null : galip(m)}
      alt={{ simge: 'takvim', metin: yer }}
      zemin={zemin}
      etiket={[m.oyuncular.join(' ile '), skorYazisi(skor), durumAdi, yer].join(', ')}
      bas={() => router.push({ pathname: '/mac/[id]', params: { id: m.id } })}
    />
  );
}

export function Maclar({ telefon, simdi }: { telefon: string; simdi: number }) {
  const { veri, hata, yenile } = useVeri(`maclar:${telefon}`, () => macServisi.maclar(telefon));
  const { veri: anilar } = useVeri(`anilar:${telefon}`, () => aniServisi.liste(telefon));
  return (
    <>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}><Ikincil tekSatir simge="top" ad="Maç başlat" bas={() => router.push('/serbest-mac')} /></View>
        <View style={{ flex: 1 }}><Ikincil tekSatir simge="qr" ad="Maça katıl" bas={() => router.push('/mac-katil')} /></View>
      </View>
      {anilar && anilar.length > 0 && <SatirDugme simge="gorsel" ad="Maç anıları" not={aniSayisi(anilar.flatMap((x) => x.anilar))} bas={() => router.push('/anilar')} />}
      {hata ? (
        <Durum baslik="Maçlarınız yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
      ) : !veri ? (
        <Durum />
      ) : veri.length === 0 ? (
        <Durum baslik="Kayıtlı maçınız bulunmuyor" metin="Kort rezervasyonunuz olmasa da maç başlatabilir veya başka bir maça kodla katılabilirsiniz." />
      ) : (
        veri.map((m) => <MacSatiri key={m.id} m={m} simdi={simdi} />)
      )}
    </>
  );
}
