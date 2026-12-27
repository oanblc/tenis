import { router } from 'expo-router';

import { Zil } from '@/bildirim/Zil';
import { useOturum } from '@/giris/oturum';
import { Bolum, SatirDugme } from '@/tasarim/form';
import { Adim, Durum } from '@/tasarim/parcalar';
import { renk } from '@/tasarim/tema';
import { useVeri, yonetimServisi } from '@/tesis/veri';
import type { Dogrulama } from '@/tesis/tipler';

const BOLUMLER: { durum: Dogrulama['durum']; ad: string; zemin?: string }[] = [
  { durum: 'bekliyor', ad: 'İnceleme bekleyenler', zemin: renk.bekleme },
  { durum: 'duzeltme', ad: 'Düzeltme istenenler' },
  { durum: 'onayli', ad: 'Yayındaki tesisler' },
];

export default function Basvurular() {
  const telefon = useOturum().kullanici?.telefon ?? '';
  const { veri, hata, yenile } = useVeri(`basvurular:${telefon}`, () => yonetimServisi.basvurular(telefon));
  return (
    <Adim baslik="Tesis incelemeleri" sag={<Zil />} aciklama="Yeni tesisler, onayınızın ardından oyunculara gösterilir.">
      {hata ? (
        <Durum baslik="Tesisler yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
      ) : !veri ? (
        <Durum />
      ) : veri.length === 0 ? (
        <Durum simge="bina" baslik="Eklenen tesis bulunmuyor" metin="Yeni tesis kayıtları burada listelenir." />
      ) : (
        BOLUMLER.map(({ durum, ad, zemin }) => {
          const liste = veri.filter((b) => b.dogrulama.durum === durum);
          return liste.length === 0 ? null : (
            <Bolum key={durum} ad={ad}>
              {liste.map(({ tesis, yetkili }) => (
                <SatirDugme key={tesis.id} simge="bina" ad={tesis.ad} not={`${tesis.semt}, ${tesis.sehir}\n${yetkili.ad}`} zemin={zemin} bas={() => router.push({ pathname: '/yonetim/tesis/[id]', params: { id: tesis.id } })} />
              ))}
            </Bolum>
          );
        })
      )}
    </Adim>
  );
}
