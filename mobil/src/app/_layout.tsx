import { Geist_300Light, Geist_400Regular, Geist_500Medium, useFonts } from '@expo-google-fonts/geist';
import { Stack } from 'expo-router';
import * as Linking from 'expo-linking';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';

import { bildirimSayfasiniAc } from '@/bildirim/ac';
import { hedefi } from '@/bildirim/kurallar';
import { bildirimleriDinle, telefonuKaydet, type AcilacakBildirim } from '@/bildirim/telefon';
import { OturumSaglayici, useOturum } from '@/giris/oturum';
import { gorunumler } from '@/giris/servis';
import { izinleriAktar } from '@/izin/cihaz';
import { KonumSaglayici } from '@/konum/Konum';
import { bekleyenKod, qrdakiKod } from '@/mac/kodBaglantisi';
import { vurusSesiniHazirla } from '@/ses/vurus';
import { anaSayfaBelirle } from '@/tasarim/geri';
import { PopupYuvasi } from '@/tasarim/Popup';
import { renk } from '@/tasarim/tema';

SplashScreen.preventAutoHideAsync();
// Tanıtımın ilk geçişinde ses hazır olsun diye açılışta indirilir.
const sesHazirlaniyor = vurusSesiniHazirla();

export default function Kok() {
  return (
    <OturumSaglayici>
      <StatusBar style="dark" />
      <KonumSaglayici>
        <Yollar />
      </KonumSaglayici>
      <PopupYuvasi />
    </OturumSaglayici>
  );
}

function Yollar() {
  const { yukleniyor, kullanici, gorunum, gorunumSec, yetkileriYenile } = useOturum();
  const [yaziHazir, yaziHatasi] = useFonts({ Geist_300Light, Geist_400Regular, Geist_500Medium });
  const [sesHazir, setSesHazir] = useState(false);
  useEffect(() => void sesHazirlaniyor.then(() => setSesHazir(true)), []);
  const [baglanti, setBaglanti] = useState<{ url: string | null } | null>(null);
  const hazir = !yukleniyor && baglanti !== null && sesHazir && (yaziHazir || yaziHatasi !== null);

  useEffect(() => {
    if (hazir) SplashScreen.hideAsync();
  }, [hazir]);

  useEffect(() => anaSayfaBelirle(kullanici ? gorunum : 'giris'), [kullanici, gorunum]);

  // Aktarılamazsa bir sonraki açılışta yeniden denenir.
  useEffect(() => {
    if (kullanici) izinleriAktar(kullanici.telefon).then(() => telefonuKaydet(kullanici.telefon)).catch(() => {});
  }, [kullanici?.telefon]);

  // Dokunulan bildirim, ait olduğu görünümde açılır.
  const [dokunulan, setDokunulan] = useState<AcilacakBildirim | null>(null);
  useEffect(() => bildirimleriDinle(setDokunulan), []);
  useEffect(() => {
    if (!hazir || !kullanici || !dokunulan) return;
    const istenen = dokunulan.hedef.startsWith('t_') ? 'tesis' : dokunulan.hedef.startsWith('a_') ? 'antrenor' : 'oyuncu';
    if (hedefi(kullanici, istenen) === dokunulan.hedef) {
      if (!gorunumler(kullanici).includes(istenen)) {
        // Yetki yeni verilmiş olabilir; verilmemişse bildirim açılmaz.
        void yetkileriYenile(istenen).catch(() => null).then((k) => { if (!k || !gorunumler(k).includes(istenen)) setDokunulan(null); });
        return;
      }
      if (gorunum !== istenen) return void gorunumSec(istenen);
      bildirimSayfasiniAc(dokunulan.yol);
    }
    setDokunulan(null);
  }, [hazir, kullanici, gorunum, dokunulan]);

  // Maç bağlantısı giriş yapılmadan veya başka bir görünümdeyken de açılabilir.
  const islenen = useRef<object | null>(null);
  useEffect(() => {
    const abonelik = Linking.addEventListener('url', ({ url }) => setBaglanti({ url }));
    // Uygulamayı açan bağlantı. Oyuncu sayfaları açılırken okunduğu için kod, sayfalar gösterilmeden yazılır.
    void Linking.getInitialURL().catch(() => null).then((url) => {
      const kod = qrdakiKod(url ?? '');
      if (kod) bekleyenKod.yaz(kod);
      setBaglanti((b) => b ?? { url: null });
    });
    return () => abonelik.remove();
  }, []);
  useEffect(() => {
    if (!hazir || !baglanti) return;
    if (islenen.current !== baglanti) {
      islenen.current = baglanti;
      const kod = qrdakiKod(baglanti.url ?? '');
      if (kod && !(kullanici && gorunum === 'oyuncu')) bekleyenKod.yaz(kod);
    }
    if (kullanici && gorunum !== 'oyuncu' && bekleyenKod.var()) void gorunumSec('oyuncu');
  }, [hazir, baglanti, kullanici, gorunum]);

  if (!hazir) return null;
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: renk.zemin } }}>
      <Stack.Protected guard={kullanici !== null && gorunum === 'oyuncu'}>
        <Stack.Screen name="(uygulama)" options={{ animation: 'fade' }} />
      </Stack.Protected>
      <Stack.Protected guard={kullanici !== null && gorunum === 'antrenor'}>
        <Stack.Screen name="antrenor" options={{ animation: 'fade' }} />
      </Stack.Protected>
      <Stack.Protected guard={kullanici !== null && gorunum === 'tesis'}>
        <Stack.Screen name="panel" options={{ animation: 'fade' }} />
      </Stack.Protected>
      <Stack.Protected guard={kullanici !== null && gorunum === 'yonetim'}>
        <Stack.Screen name="yonetim" options={{ animation: 'fade' }} />
      </Stack.Protected>
      <Stack.Protected guard={kullanici !== null}>
        <Stack.Screen name="hesap-bilgileri" />
        <Stack.Screen name="bildirimler" />
        <Stack.Screen name="bildirim-ayarlari" />
        <Stack.Screen name="bildirim-izni" options={{ animation: 'slide_from_bottom' }} />
      </Stack.Protected>
      <Stack.Protected guard={kullanici === null}>
        <Stack.Screen name="(giris)" options={{ animation: 'fade' }} />
      </Stack.Protected>
      <Stack.Screen name="aydinlatma" />
    </Stack>
  );
}
