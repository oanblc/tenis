import { router } from 'expo-router';
import { View } from 'react-native';

import { useOturum } from '@/giris/oturum';
import { MacFormu } from '@/mac/MacFormu';
import { MacSatiri } from '@/mac/Maclar';
import { macBaslatilabilir, macDurumu } from '@/mac/kurallar';
import { useIslem } from '@/rezervasyon/islem';
import { SatirDugme } from '@/tasarim/form';
import { geriGit } from '@/tasarim/geri';
import { Adim, AnaDugme, Durum, Hata, Ikincil } from '@/tasarim/parcalar';
import { sor } from '@/tasarim/Popup';
import { renk } from '@/tasarim/tema';
import { macServisi, rezervasyonServisi, useSimdi, useVeri } from '@/tesis/veri';

const EN_COK_ONERI = 4;

/** Kort rezervasyonu olmadan, kayıtlı olmayan tesiste de skor tutmak için. */
export default function SerbestMac() {
  const telefon = useOturum().kullanici?.telefon ?? '';
  const simdi = useSimdi();
  const { veri, hata: yuklenemedi, tazele } = useVeri(`serbest-mac:${telefon}`, async () => {
    const [maclar, kayitlar] = await Promise.all([macServisi.maclar(telefon), rezervasyonServisi.listele(telefon)]);
    return {
      adlar: [...new Set(maclar.filter((m) => m.sahibi && !m.sirali).map((m) => m.oyuncular[1]))].slice(0, EN_COK_ONERI),
      kort: kayitlar.find((r) => macBaslatilabilir(r, Date.now())),
      suren: maclar.find((m) => m.sahibi && m.basladi && macDurumu(m, Date.now()) === 'devam'),
    };
  });
  const { bekliyor, hata, calistir } = useIslem();
  // Form doldurulmadan önce bilinmesi gerektiği için devam eden maç burada gösterilir.
  if (!veri && !yuklenemedi) return <Adim baslik="Maçı başlat" aciklama="" geri={geriGit}><Durum /></Adim>;
  const suren = veri?.suren;
  if (suren) {
    const bitir = () =>
      sor('Maçı bitir', suren.sayilar === '' ? 'Henüz sayı girilmemiş olan maç sona erdirilecektir.' : 'Maç, mevcut skorla kaydedilecek ve yeni sayı girilemeyecektir.', [
        { text: 'Vazgeç', style: 'cancel' },
        { text: 'Maçı bitir', style: 'destructive', onPress: () => void calistir(async () => { await macServisi.bitir(telefon, suren.id); tazele(); }) },
      ]);
    return (
      <Adim
        baslik="Devam eden maçınız var"
        aciklama="Yeni bir maç başlatabilmek için önce bu maçı bitirmeniz gerekmektedir."
        geri={geriGit}
        alt={
          <View style={{ gap: 10 }}>
            <Hata metin={hata} />
            <Ikincil ad="Maçı bitir ve yenisini başlat" bas={bitir} />
            <AnaDugme ad="Maça dön" bekliyor={bekliyor} bas={() => router.replace({ pathname: '/mac/[id]', params: { id: suren.id } })} />
          </View>
        }>
        <MacSatiri m={suren} simdi={simdi} />
      </Adim>
    );
  }
  const kort = veri?.kort;
  return (
    <MacFormu
      yerSor
      adlar={veri?.adlar ?? []}
      baslat={async (kisi, ayar) => {
        try {
          return await macServisi.serbestBaslat(kisi, ayar);
        } catch (e) {
          // Maç başka bir cihazdan başlatılmış olabilir.
          tazele();
          throw e;
        }
      }}
      ust={kort && (
        <View style={{ marginBottom: 24 }}>
          <SatirDugme simge="bilet" zemin={renk.lime} ad="Rezervasyonunuzla başlatın" not={`Şu anda ${kort.tesisAd}, ${kort.kortAd} adınıza ayrılmıştır.`} bas={() => router.replace({ pathname: '/rezervasyon/[id]', params: { id: kort.id } })} />
        </View>
      )}
    />
  );
}
