import { Stack, router } from 'expo-router';
import { useEffect } from 'react';

import { useOturum } from '@/giris/oturum';
import { bekleyenKod } from '@/mac/kodBaglantisi';
import { renk } from '@/tasarim/tema';

export default function UygulamaYollari() {
  const { kullanici, tesisNiyeti, setTesisNiyeti } = useOturum();
  useEffect(() => {
    if (!tesisNiyeti) return;
    setTesisNiyeti(false);
    if (!kullanici?.tesisId) router.push('/tesis-ekle');
  }, [tesisNiyeti]);
  useEffect(() => {
    const kod = bekleyenKod.al();
    // Bağlantıyı yönlendirici de açmışsa sayfa ikinci kez eklenmez.
    if (kod) router.navigate({ pathname: '/mac-katil', params: { kod } });
  }, []);
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: renk.zemin } }} />
  );
}
