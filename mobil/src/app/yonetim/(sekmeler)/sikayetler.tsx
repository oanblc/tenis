import { router } from 'expo-router';

import { Zil } from '@/bildirim/Zil';
import { sonYaz } from '@/bildirim/kurallar';
import { useOturum } from '@/giris/oturum';
import { KARAR_ADI, nedenAdi } from '@/sikayet/kurallar';
import { Bolum, SatirDugme } from '@/tasarim/form';
import { Adim, Durum } from '@/tasarim/parcalar';
import { renk } from '@/tasarim/tema';
import { sikayetPaneli, useVeri } from '@/tesis/veri';

export default function Sikayetler() {
  const telefon = useOturum().kullanici?.telefon ?? '';
  const { veri, hata, yenile } = useVeri(`sikayetler:${telefon}`, () => sikayetPaneli.listele(telefon));
  return (
    <Adim baslik="Şikâyetler" sag={<Zil />} aciklama="Oyuncuların birbirleri hakkında ilettiği şikâyetler.">
      {hata ? (
        <Durum baslik="Şikâyetler yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
      ) : !veri ? (
        <Durum />
      ) : veri.length === 0 ? (
        <Durum simge="kisiler" baslik="Şikâyet bulunmuyor" metin="Yeni şikâyetler burada listelenir." />
      ) : (
        [{ ad: 'İnceleme bekleyenler', liste: veri.filter((s) => !s.karar), zemin: renk.bekleme }, { ad: 'Sonuçlananlar', liste: veri.filter((s) => s.karar), zemin: undefined }].map(({ ad, liste, zemin }) =>
          liste.length === 0 ? null : (
            <Bolum key={ad} ad={ad}>
              {liste.map((s) => (
                <SatirDugme key={s.id} kisi ad={s.edilen} zemin={zemin} not={`${nedenAdi(s.neden)}\n${s.karar ? KARAR_ADI[s.karar.tur] : sonYaz(s.zaman)}`} bas={() => router.push({ pathname: '/yonetim/sikayet/[id]', params: { id: s.id } })} />
              ))}
            </Bolum>
          ),
        )
      )}
    </Adim>
  );
}
