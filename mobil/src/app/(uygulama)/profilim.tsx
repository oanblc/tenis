import { router } from 'expo-router';
import { View } from 'react-native';

import { useOturum } from '@/giris/oturum';
import { Dereceler } from '@/rakip/Dereceler';
import { PaylasilanMaclar } from '@/rakip/PaylasilanMaclar';
import { kisaAd, profilAcik, profilIli, seviyeAdi, vakitYaz } from '@/rakip/kurallar';
import { BilgiKutusu } from '@/tasarim/BilgiKutusu';
import { Avatar } from '@/tasarim/form';
import { geriGit } from '@/tasarim/geri';
import { Adim, AnaDugme, Durum, Ikincil } from '@/tasarim/parcalar';
import { renk } from '@/tasarim/tema';
import { Vurgu } from '@/tasarim/Vurgu';
import { rakipServisi, useVeri } from '@/tesis/veri';

/** Kişinin kendi oyuncu profili; diğer oyuncuların gördüğü biçimde. */
export default function Profilim() {
  const { kullanici } = useOturum();
  const telefon = kullanici?.telefon ?? '';
  const { veri, hata, yenile } = useVeri(`profilim:${telefon}`, async () => {
    const profil = await rakipServisi.profil(telefon);
    const [maclar, dereceler, paylasilabilir] = await Promise.all([profil ? rakipServisi.paylasilanMaclar(telefon, profil.no) : [], profil ? rakipServisi.dereceler(telefon, profil.no) : [], rakipServisi.paylasilabilirMaclar(telefon)]);
    return { profil, maclar, dereceler, onaylanan: paylasilabilir.filter((m) => m.onayli).length };
  });
  if (!kullanici) return null;
  const p = veri?.profil;
  const duzenle = () => router.push('/oyuncu-profili');
  if (!p) {
    return (
      <Adim baslik="Oyuncu profili" aciklama="" geri={geriGit}>
        {hata ? <Durum baslik="Profil bilgileri yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
          : veri ? <Durum simge="top" baslik="Oyuncu profilinizi oluşturunuz" metin="Seviyenizi belirterek rakip bulabilir ve oynadığınız maçları profilinizde paylaşabilirsiniz." dugme="Profili oluştur" bas={duzenle} /> : <Durum />}
      </Adim>
    );
  }
  return (
    <Adim
      baslik={kisaAd(kullanici.ad)}
      aciklama={seviyeAdi(p.seviye)}
      geri={geriGit}
      sag={<Avatar ad={kullanici.ad} boy={44} zemin={renk.lime} />}
      alt={
        <View style={{ gap: 8 }}>
          <AnaDugme ad="Paylaşılacak maçları seç" bas={() => router.push('/mac-paylas')} />
          <Ikincil ad="Profili düzenle" bas={duzenle} />
        </View>
      }>
      {!profilAcik(p) && <Vurgu simge="kapali" zemin={renk.bekleme} bosluk={12} baslik="Profiliniz diğer oyunculara kapalı" metin="Paylaştığınız maçları yalnızca siz görürsünüz." />}
      <View style={{ marginBottom: 24, gap: 12 }}>
        {veri.dereceler.length > 0 && <Dereceler liste={veri.dereceler} />}
        <BilgiKutusu metin={p.tanitim || undefined} satirlar={[['İlçeler', `${p.semtler.join(', ')} (${profilIli(p)})`], ['Zamanlar', vakitYaz(p.vakitler)], ['Onaylanmış maç', String(veri.onaylanan)]]} />
      </View>
      {veri.maclar.length === 0 ? <Durum simge="kupa" baslik="Paylaşılan maç bulunmuyor" metin="Seçtiğiniz maçlar burada ve diğer oyuncuların gördüğü profilinizde yer alır." /> : <PaylasilanMaclar liste={veri.maclar} gorsel />}
    </Adim>
  );
}
