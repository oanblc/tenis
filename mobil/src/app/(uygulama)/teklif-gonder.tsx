import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { izinSor } from '@/bildirim/izinSor';
import { useOturum } from '@/giris/oturum';
import { EN_UZUN_MESAJ, payi, teklifEdilebilir, teklifSonu, type Paylasim } from '@/rakip/kurallar';
import { cakismaSor } from '@/rezervasyon/cakisma';
import { useIslem } from '@/rezervasyon/islem';
import { BilgiKarti } from '@/rezervasyon/Kart';
import { aralikUygun, onayBekler } from '@/rezervasyon/kurallar';
import { Bolum, Cipler } from '@/tasarim/form';
import { geriGit } from '@/tasarim/geri';
import { Adim, AnaDugme, Durum, Hata, MetinAlani } from '@/tasarim/parcalar';
import { bosSaatler, kortNotu, saatUcretleri, tl, topla, zamanYaz } from '@/tesis/saat';
import { rakipServisi, tesisServisi, useSimdi, useVeri } from '@/tesis/veri';

export default function TeklifGonder() {
  const p = useLocalSearchParams<{ rakip: string; tesis: string; kort: string; gun: string; saat: string; sure: string }>();
  const { kullanici } = useOturum();
  const telefon = kullanici?.telefon ?? '';
  const simdi = useSimdi();
  const [paylasim, setPaylasim] = useState<Paylasim>('ortak');
  const [mesaj, setMesaj] = useState('');
  const { bekliyor, hata, calistir } = useIslem();
  const [saat, sure] = [Number(p.saat), Number(p.sure)];
  const { veri, hata: yuklenemedi, yenile } = useVeri(`teklif-ozet:${telefon}:${p.rakip}:${p.tesis}:${p.gun}`, async () => {
    const [oyuncu, tesis, dolu] = await Promise.all([rakipServisi.oyuncu(telefon, p.rakip), tesisServisi.tesis(p.tesis), tesisServisi.doluSaatler(p.tesis, p.gun)]);
    return { oyuncu, tesis, dolu };
  });
  const { oyuncu, tesis } = veri ?? {};
  const kort = tesis?.kortlar.find((k) => k.id === p.kort);
  const bos = tesis && kort && veri ? teklifEdilebilir(p.gun, saat, simdi) && aralikUygun({ saat, sure }, bosSaatler(tesis, kort.id, p.gun, veri.dolu, simdi)) : false;
  if (!kullanici) return null;
  if (!oyuncu || !tesis || !kort || !bos) {
    return (
      <Adim baslik="Maç teklifi" aciklama="" geri={geriGit}>
        {yuklenemedi ? (
          <Durum baslik="Teklif bilgileri yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
        ) : !veri ? (
          <Durum />
        ) : !oyuncu ? (
          <Durum baslik="Bu oyuncuya teklif gönderilemiyor" metin="Oyuncu, profilini kapatmış olabilir." dugme="Oyuncuları görüntüle" bas={() => router.dismissTo('/rakip-bul')} />
        ) : (
          <Durum baslik="Seçtiğiniz saatler artık uygun değil" metin="Farklı bir saat seçerek işleminize devam edebilirsiniz." dugme="Uygun saatleri görüntüle" bas={geriGit} />
        )}
      </Adim>
    );
  }
  const tutar = topla(saatUcretleri(tesis, kort, saat, sure));
  const onay = onayBekler(tesis, p.gun, saat, simdi, sure);
  const gonder = () =>
    calistir(async () => {
      if (!(await cakismaSor(telefon, { gun: p.gun, saat, sure }, 'Yine de teklif et', 'Bu kaydınız iptal edilmediği sürece, teklifiniz kabul edilse de kort ayrılmaz.'))) return;
      const id = await rakipServisi.teklifEt({ telefon, ad: kullanici.ad }, { rakipNo: p.rakip, secim: { tesisId: tesis.id, kortId: kort.id, gun: p.gun, saat, sure, tutar }, paylasim, mesaj });
      // Gönderilen teklifin seçim adımlarına geri dönülmesin.
      router.dismissTo({ pathname: '/rakip-bul', params: { bolum: 'teklifler' } });
      router.push({ pathname: '/teklif/[id]', params: { id } });
      izinSor(telefon);
    });
  return (
    <Adim
      baslik="Maç teklifi"
      aciklama={`${oyuncu.ad} teklifi kabul ettiğinde kort adınıza ayrılır${onay ? ' ve tesisin onayına sunulur' : ''}. O zamana kadar başka bir oyuncu bu saati alabilir.`}
      geri={geriGit}
      alt={<><Hata metin={hata} /><AnaDugme ad="Teklifi gönder" bekliyor={bekliyor} bas={gonder} /></>}>
      <View style={{ gap: 20 }}>
        <BilgiKarti
          zemin={kort.zemin}
          gun={p.gun}
          saat={saat}
          sure={sure}
          satirlar={[['Tesis', `${tesis.ad}, ${tesis.semt}`], ['Kort', `${kort.ad}, ${kortNotu(kort).toLocaleLowerCase('tr')}`], ['Kort ücreti', `${tl(tutar)}, tesiste ödenir`], ['Sizin payınız', tl(payi({ tutar, paylasim, gelen: false }))], ['Son yanıt', zamanYaz(teklifSonu(p.gun, saat, simdi), simdi)]]}
        />
        <View>
          <Bolum ad="Ücret paylaşımı">
            <Cipler esit secenekler={[{ deger: 'ortak', ad: 'Yarı yarıya' }, { deger: 'gonderen', ad: 'Tamamını ben öderim' }]} secili={[paylasim]} sec={setPaylasim} />
          </Bolum>
          <Bolum ad="Not">
            <MetinAlani ad="Rakibinize iletmek istedikleriniz (isteğe bağlı)" value={mesaj} onChangeText={setMesaj} maxLength={EN_UZUN_MESAJ} multiline />
          </Bolum>
        </View>
      </View>
    </Adim>
  );
}
