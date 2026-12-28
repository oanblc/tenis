import { useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useRef, useState, type ComponentRef } from 'react';
import { PixelRatio, View, useWindowDimensions } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { useOturum } from '@/giris/oturum';
import { GORSEL_ORANI, SonucGorseli, type GorselBoyutu } from '@/rakip/SonucGorseli';
import { kisaAd } from '@/rakip/kurallar';
import { useIslem } from '@/rezervasyon/islem';
import { RezervasyonHatasi } from '@/rezervasyon/kurallar';
import { Bolumler, OnayKutusu } from '@/tasarim/form';
import { geriGit } from '@/tasarim/geri';
import { Adim, AnaDugme, Durum, Hata } from '@/tasarim/parcalar';
import { rakipServisi, useVeri } from '@/tesis/veri';

const PIKSEL = 1080;

export default function SonucGorseliEkrani() {
  const { ids = '' } = useLocalSearchParams<{ ids: string }>();
  const { kullanici } = useOturum();
  const telefon = kullanici?.telefon ?? '';
  const { width, height } = useWindowDimensions();
  const [rakipGoster, setRakipGoster] = useState(false);
  const [boyut, setBoyut] = useState<GorselBoyutu>('hikaye');
  const oran = GORSEL_ORANI[boyut];
  const gorsel = useRef<ComponentRef<typeof View>>(null);
  const { bekliyor, hata, calistir } = useIslem();
  const { veri, hata: yuklenemedi, yenile } = useVeri(`sonuc-gorseli:${telefon}:${ids}`, () => rakipServisi.sonucOzetleri(telefon, ids.split(',')));
  if (!kullanici) return null;
  if (!veri || veri.length === 0) {
    return (
      <Adim baslik="Sonuç görseli" aciklama="" geri={geriGit}>
        {yuklenemedi ? <Durum baslik="Maç bilgileri yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
          : veri ? <Durum baslik="Maç bulunamadı" metin="Sonucuna itiraz edilen veya silinen maç için görsel oluşturulamaz." /> : <Durum />}
      </Adim>
    );
  }
  const paylas = () =>
    calistir(async () => {
      if (!(await Sharing.isAvailableAsync())) throw new RezervasyonHatasi('degistirilemez', 'Bu cihazda paylaşım özelliği kullanılamamaktadır.');
      const boy = PIKSEL / PixelRatio.get();
      const uri = await captureRef(gorsel, { format: 'png', width: boy, height: boy * oran, result: 'tmpfile', fileName: 'federico-sports-sonuc' });
      await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: 'Sonucu paylaş' });
    });
  const genislik = Math.min(width - 36, (height * 0.5) / oran);
  return (
    <Adim
      baslik="Sonuç görseli"
      aciklama=""
      geri={geriGit}
      alt={
        <>
          <Hata metin={hata} />
          <AnaDugme ad="Paylaş" bekliyor={bekliyor} bas={paylas} />
        </>
      }>
      <Bolumler<GorselBoyutu> secenekler={[{ ad: 'Hikâye', deger: 'hikaye' }, { ad: 'Gönderi', deger: 'gonderi' }]} secili={boyut} sec={setBoyut} />
      <View style={{ alignSelf: 'center', marginTop: 12, overflow: 'hidden', borderRadius: 24, marginBottom: 16 }}>
        <SonucGorseli ref={gorsel} ad={kisaAd(kullanici.ad)} maclar={veri} rakipGoster={rakipGoster} genislik={genislik} boyut={boyut} />
      </View>
      {veri.some((m) => m.rakip) && <OnayKutusu ad="Rakibin adını göster" not="Görsel uygulama dışında da görülebileceği için rakibinizin onayını almanızı öneririz." secili={rakipGoster} degis={setRakipGoster} />}
    </Adim>
  );
}
