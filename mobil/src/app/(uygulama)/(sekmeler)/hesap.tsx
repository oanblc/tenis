import { router } from 'expo-router';

import { HesapSayfasi } from '@/giris/HesapSayfasi';
import { useOturum } from '@/giris/oturum';
import { SatirDugme } from '@/tasarim/form';

export default function Hesap() {
  const { kullanici } = useOturum();
  return <HesapSayfasi satirlar={<>
    <SatirDugme simge="top" ad="Oyuncu profili" not="Bilgileriniz ve paylaştığınız maçlar" bas={() => router.push('/profilim')} />
    <SatirDugme simge="dersler" ad="Derslerim" not="Paketler ve yaklaşan dersler" bas={() => router.push('/dersler')} />
    {kullanici && !kullanici.tesisId && <SatirDugme simge="bina" ad="Tesisinizi ekleyin" not="Kortlarınızı kiraya açabilirsiniz" bas={() => router.push('/tesis-ekle')} />}
  </>} />;
}
