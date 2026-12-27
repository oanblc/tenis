import { router } from 'expo-router';

import { geriGit } from '@/tasarim/geri';
import { izinYaz, type Izin } from '@/ders/izinler';
import { useOturum } from '@/giris/oturum';
import { useIslem } from '@/rezervasyon/islem';
import { Liste } from '@/tasarim/grup';
import { KayitSatiri } from '@/tasarim/form';
import { sor } from '@/tasarim/Popup';
import { Adim, AnaDugme, Durum, Hata } from '@/tasarim/parcalar';
import { antrenorServisi, useVeri } from '@/tesis/veri';

export default function Izinler() {
  const telefon = useOturum().kullanici?.telefon ?? '';
  const { veri, hata: yuklenemedi, yenile, tazele } = useVeri(`izinler:${telefon}`, () => antrenorServisi.izinler(telefon));
  const { hata, calistir } = useIslem();
  const kaldirSor = (i: Izin) =>
    sor('İzni kaldır', `${izinYaz(i)} izniniz kaldırılacak ve bu tarihler yeniden ders ayrılmasına açılacaktır.`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'İzni kaldır', style: 'destructive', onPress: () => calistir(() => antrenorServisi.izinKaldir(telefon, i.bas).finally(tazele), undefined, 'İzin kaldırıldı.') },
    ]);
  return (
    <Adim
      baslik="İzin günleri"
      aciklama="İzinli olduğunuz günlerde görev yaptığınız hiçbir tesiste size ders ayrılamaz."
      geri={geriGit}
      alt={<><Hata metin={hata} /><AnaDugme simge="arti" ad="İzin ekle" bas={() => router.push('/antrenor/izin-ekle')} /></>}>
      {yuklenemedi ? (
        <Durum baslik="İzin günleri yüklenemedi" metin="Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz." dugme="Tekrar dene" bas={yenile} />
      ) : !veri ? (
        <Durum />
      ) : veri.length === 0 ? (
        <Durum simge="takvim" baslik="Planlanmış izniniz bulunmuyor" metin="Tatil ve izin günlerinizi ekleyerek bu tarihlere ders ayrılmasını engelleyebilirsiniz." />
      ) : (
        <Liste>
          {veri.map((i) => (
            <KayitSatiri key={i.bas} simge="takvim" ad={izinYaz(i)} kaldir={{ ad: `${izinYaz(i)} iznini kaldır`, bas: () => kaldirSor(i) }} />
          ))}
        </Liste>
      )}
    </Adim>
  );
}
