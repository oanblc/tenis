import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { useOturum } from '@/giris/oturum';
import { profilIli, seviyeAdi, teklifDurumu, vakitYaz } from '@/rakip/kurallar';
import { PaylasilanMaclar } from '@/rakip/PaylasilanMaclar';
import { Dereceler } from '@/rakip/Dereceler';
import { gecmisOzeti, setYazisi } from '@/rakip/paylasim';
import { TeklifSatiri } from '@/rakip/TeklifSatiri';
import { useIslem } from '@/rezervasyon/islem';
import { BilgiKutusu } from '@/tasarim/BilgiKutusu';
import { Avatar, Bolum } from '@/tasarim/form';
import { geriGit } from '@/tasarim/geri';
import { Adim, AnaDugme, Durum, Hata, Ikincil } from '@/tasarim/parcalar';
import { sor } from '@/tasarim/Popup';
import { renk } from '@/tasarim/tema';
import { Olcumler } from '@/tasarim/Vurgu';
import { gunParcala } from '@/tesis/saat';
import { rakipServisi, useSimdi, useVeri } from '@/tesis/veri';

export default function OyuncuEkrani() {
  const { no } = useLocalSearchParams<{ no: string }>();
  const telefon = useOturum().kullanici?.telefon ?? '';
  const simdi = useSimdi();
  const { veri, hata, yenile } = useVeri(`oyuncu:${telefon}:${no}`, async () => {
    const [oyuncu, teklifler, maclar, aradaki, dereceler] = await Promise.all([rakipServisi.oyuncu(telefon, no), rakipServisi.teklifler(telefon), rakipServisi.paylasilanMaclar(telefon, no), rakipServisi.aradakiMaclar(telefon, no), rakipServisi.dereceler(telefon, no)]);
    return { oyuncu, maclar, aradaki, dereceler, teklifler: teklifler.filter((t) => t.rakip.no === no) };
  });
  const islem = useIslem();
  const o = veri?.oyuncu;
  if (!o) {
    return (
      <Adim baslik="Oyuncu" aciklama="" geri={geriGit}>
        {hata ? <Durum baslik="Oyuncu bilgileri yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
          : veri ? <Durum baslik="Oyuncu bulunamadı" metin="Bu oyuncunun profili görüntülenememektedir." dugme="Geri dön" bas={geriGit} /> : <Durum />}
      </Adim>
    );
  }
  const bekleyen = veri.teklifler.filter((t) => teklifDurumu(t, simdi) === 'bekliyor');
  const gecmis = gecmisOzeti(veri.aradaki);
  const sonMac = veri.aradaki.reduce<(typeof veri.aradaki)[number] | null>((a, m) => (!a || `${m.gun}${String(m.saat).padStart(2, '0')}` >= `${a.gun}${String(a.saat).padStart(2, '0')}` ? m : a), null);
  const engelSor = () =>
    sor('Oyuncuyu engelle', `${o.ad} ile birbirinizi listede göremez ve teklif gönderemezsiniz. Aranızda bekleyen teklifler kapatılır, kesinleşmiş maçlar değişmez.`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Engelle', style: 'destructive', onPress: () => islem.calistir(() => rakipServisi.engelle(telefon, no), geriGit, 'Oyuncu engellendi.') },
    ]);
  return (
    <Adim
      baslik={o.ad}
      aciklama={seviyeAdi(o.seviye)}
      geri={geriGit}
      sag={<Avatar ad={o.ad.replace('.', '')} boy={44} zemin={renk.lime} />}
      alt={
        <View style={{ gap: 8 }}>
          <Hata metin={islem.hata} />
          {!bekleyen.some((t) => !t.gelen) && <AnaDugme ad={bekleyen.length > 0 ? 'Farklı saat öner' : sonMac ? 'Rövanş teklif et' : 'Maç teklif et'} bas={() => router.push({ pathname: '/teklif-tesis', params: { rakip: no } })} />}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}><Ikincil tekSatir ad="Şikâyet et" bas={() => router.push({ pathname: '/sikayet/[no]', params: { no } })} /></View>
            <View style={{ flex: 1 }}><Ikincil tekSatir tehlikeli ad="Engelle" bas={engelSor} /></View>
          </View>
        </View>
      }>
      <View style={{ gap: 12 }}>
        {veri.dereceler.length > 0 && <Dereceler liste={veri.dereceler} />}
        {bekleyen.map((t) => <TeklifSatiri key={t.id} t={t} simdi={simdi} />)}
        <BilgiKutusu metin={o.tanitim || undefined} satirlar={[['Semtler', `${o.semtler.join(', ')} (${profilIli(o)})`], ['Zamanlar', vakitYaz(o.vakitler)], ['Onaylanmış maç', String(o.mac)]]} />
      </View>
      {sonMac && (
        <View style={{ marginTop: 24, marginBottom: -48 }}>
          <Bolum ad="Aranızdaki maçlar" not={`Son maç: ${setYazisi(sonMac)}, ${gunParcala(sonMac.gun).kisaTarih}`}>
            <Olcumler liste={[{ deger: gecmis.mac, ad: 'maç' }, { deger: gecmis.galibiyet, ad: 'galibiyetiniz' }, { deger: gecmis.maglubiyet, ad: 'mağlubiyetiniz' }, ...(gecmis.berabere ? [{ deger: gecmis.berabere, ad: 'berabere' }] : [])]} />
          </Bolum>
        </View>
      )}
      {veri.maclar.length > 0 && <View style={{ marginTop: 24 }}><PaylasilanMaclar liste={veri.maclar} /></View>}
    </Adim>
  );
}
