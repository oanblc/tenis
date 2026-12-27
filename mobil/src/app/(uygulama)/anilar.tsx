import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { AniIzgarasi } from '@/ani/Izgara';
import { EN_COK_ANI, type MacAnilari } from '@/ani/kurallar';
import { useOturum } from '@/giris/oturum';
import { Bolum } from '@/tasarim/form';
import { geriGit } from '@/tasarim/geri';
import { Adim, AnaDugme, Durum } from '@/tasarim/parcalar';
import { gunParcala } from '@/tesis/saat';
import { aniServisi, useVeri } from '@/tesis/veri';

const macSatiri = (m: MacAnilari) => [m.oyuncular.join(' - '), m.skor].filter(Boolean).join(', ');

/** Bütün maçların veya mac verildiyse tek maçın anıları. */
export default function Anilar() {
  const { mac } = useLocalSearchParams<{ mac?: string }>();
  const telefon = useOturum().kullanici?.telefon ?? '';
  const { veri, hata, yenile } = useVeri(`anilar:${telefon}:${mac ?? ''}`, async () => {
    if (!mac) return aniServisi.liste(telefon);
    const tek = await aniServisi.mac(telefon, mac);
    return tek ? [tek] : [];
  });
  const tek = mac ? veri?.[0] : undefined;
  const cek = () => mac && router.push({ pathname: '/ani-cek/[mac]', params: { mac } });
  return (
    <Adim
      baslik="Maç anıları"
      aciklama={tek ? `${gunParcala(tek.gun).uzun}, ${tek.tesisAd}\n${macSatiri(tek)}` : ''}
      geri={geriGit}
      alt={tek && tek.kalan > 0 ? <AnaDugme simge="arti" ad="Anı çek" bas={cek} /> : undefined}>
      {hata ? (
        <Durum baslik="Maç anıları yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
      ) : !veri ? (
        <Durum />
      ) : tek ? (
        <View style={{ gap: 16 }}>
          {tek.anilar.length > 0 ? <AniIzgarasi macId={tek.macId} anilar={tek.anilar} /> : <Durum simge="gorsel" baslik="Henüz çekim bulunmuyor" metin={`Bir maça en fazla ${EN_COK_ANI} fotoğraf ve video eklenebilir.`} />}
          {!tek.oyuncu && <Durum simge="kisiler" baslik="Yalnızca kendi çekimleriniz" metin="Maçtaki bütün çekimleri maçın oyuncuları görür." />}
        </View>
      ) : veri.length === 0 ? (
        <Durum simge="gorsel" baslik="Maç anınız bulunmuyor" metin="Maç sırasında kamera düğmesine dokunarak fotoğraf ve kısa video çekebilirsiniz." />
      ) : (
        veri.map((m) => (
          <Bolum key={m.macId} ad={gunParcala(m.gun).uzun} not={`${m.tesisAd}\n${macSatiri(m)}`}>
            <AniIzgarasi macId={m.macId} anilar={m.anilar} />
          </Bolum>
        ))
      )}
    </Adim>
  );
}
