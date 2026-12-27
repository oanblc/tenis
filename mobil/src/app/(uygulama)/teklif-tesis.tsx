import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { useOturum } from '@/giris/oturum';
import { EN_ERKEN_SAAT, profilIli } from '@/rakip/kurallar';
import { sunucuda } from '@/sunucu/kimlik';
import { Bolum, SatirDugme } from '@/tasarim/form';
import { geriGit } from '@/tasarim/geri';
import { Adim, Durum } from '@/tasarim/parcalar';
import { enDusukFiyat, gunAdi, saatYaz, tl } from '@/tesis/saat';
import { rakipServisi, tesisServisi, useSimdi, useVeri } from '@/tesis/veri';

/** Maçın oynanacağı tesis; rakibin semtlerindeki tesisler önce gelir. */
export default function TeklifTesis() {
  const { rakip } = useLocalSearchParams<{ rakip: string }>();
  const telefon = useOturum().kullanici?.telefon ?? '';
  const simdi = useSimdi();
  const { veri, hata, yenile } = useVeri(`teklif-tesis:${telefon}:${rakip}`, async () => {
    const oyuncu = await rakipServisi.oyuncu(telefon, rakip);
    // Örnek oyuncuyla yalnızca örnek tesislerde, gerçek oyuncuyla yalnızca gerçek tesislerde oynanabilir.
    const tesisler = oyuncu ? (await tesisServisi.tesisler(EN_ERKEN_SAAT, profilIli(oyuncu))).filter((x) => sunucuda(x.tesis.id) === sunucuda(rakip)) : [];
    return { oyuncu, tesisler };
  });
  const o = veri?.oyuncu;
  const satir = ({ tesis: t, enYakin }: NonNullable<typeof veri>['tesisler'][number]) => (
    <SatirDugme
      key={t.id}
      simge="bina"
      ad={t.ad}
      not={`${t.semt}, saatlik en az ${tl(enDusukFiyat(t))}\n${enYakin ? `İlk uygun: ${gunAdi(enYakin.gun, simdi)} ${saatYaz(enYakin.saat)}` : 'Uygun saat yok'}`}
      bas={() => router.push({ pathname: '/tesis/[id]', params: { id: t.id, rakip } })}
    />
  );
  const uygun = veri?.tesisler.filter((x) => o?.semtler.includes(x.tesis.semt)) ?? [];
  const diger = veri?.tesisler.filter((x) => !uygun.includes(x)) ?? [];
  return (
    <Adim baslik="Tesis seçimi" aciklama={o ? `Rakibiniz: ${o.ad}` : ''} geri={geriGit}>
      {hata ? (
        <Durum baslik="Tesisler yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
      ) : !veri ? (
        <Durum />
      ) : !o ? (
        <Durum baslik="Bu oyuncuya teklif gönderilemiyor" metin="Oyuncunun profili kapalı olabilir veya sizin oyuncu profiliniz bulunmayabilir." dugme="Oyuncuları görüntüle" bas={() => router.dismissTo('/rakip-bul')} />
      ) : (
        <View>
          {uygun.length > 0 && <Bolum ad="Rakibinizin tercih ettiği ilçeler">{uygun.map(satir)}</Bolum>}
          {diger.length > 0 && <Bolum ad="Diğer tesisler">{diger.map(satir)}</Bolum>}
        </View>
      )}
    </Adim>
  );
}
