import { router } from 'expo-router';

import { izinYaz } from '@/ders/izinler';
import { saatOzeti } from '@/ders/saatler';
import { HesapSayfasi } from '@/giris/HesapSayfasi';
import { useOturum } from '@/giris/oturum';
import { Bolum, SatirDugme } from '@/tasarim/form';
import { antrenorServisi, useVeri } from '@/tesis/veri';

export default function AntrenorHesap() {
  const telefon = useOturum().kullanici?.telefon ?? '';
  const { veri } = useVeri(`saatler:${telefon}`, async () => {
    const [saatler, izinler] = await Promise.all([antrenorServisi.saatler(telefon), antrenorServisi.izinler(telefon)]);
    return { saatler, izinler };
  });
  return (
    <HesapSayfasi gorev="Antrenör">
      {veri && veri.saatler.length > 0 && (
        <Bolum ad="Çalışma düzeni">
          {veri.saatler.map(({ yer, saatler }) => (
            <SatirDugme key={yer.tesisId} simge="gecmis" ad={yer.tesisAd} not={saatOzeti(saatler)} bas={() => router.push({ pathname: '/antrenor/saatler/[tesis]', params: { tesis: yer.tesisId } })} />
          ))}
          <SatirDugme simge="takvim" ad="İzin günleri" not={veri.izinler[0] ? `Sıradaki izin: ${izinYaz(veri.izinler[0])}` : 'Planlanmış izin bulunmuyor'} bas={() => router.push('/antrenor/izinler')} />
        </Bolum>
      )}
    </HesapSayfasi>
  );
}
