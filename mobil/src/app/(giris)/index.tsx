import { router } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useOturum } from '@/giris/oturum';
import { Tanitim } from '@/giris/tanitim/Tanitim';
import { Izinler } from '@/izin/Izinler';
import { izinleriTamamla, izinlerSoruldu } from '@/izin/cihaz';
import { useVurusSesi } from '@/ses/vurus';
import { useAltBosluk } from '@/tasarim/guvenli';
import { Kort } from '@/tasarim/Kort';
import { Logo } from '@/tasarim/Logo';
import { AnaDugme, Ikincil } from '@/tasarim/parcalar';
import { renk, yazi } from '@/tasarim/tema';

const TANITIM = 'tanitim';
/** Tanıtım bir kez kendiliğinden açılır; kayıt okunamazsa yeniden gösterilir. */
function tanitimGoruldu() {
  try {
    return SecureStore.getItem(TANITIM) !== null;
  } catch {
    return false;
  }
}

export default function Karsilama() {
  const [tanitim, setTanitim] = useState(() => !tanitimGoruldu());
  const [izin, setIzin] = useState(() => !izinlerSoruldu());
  // Tanıtım ve izin adımları aynı top sesini kullanır; son sesi karşılama ekranında da sürsün diye burada durur.
  const cal = useVurusSesi();
  const { top } = useSafeAreaInsets();
  const altBosluk = useAltBosluk();
  const { setTesisNiyeti } = useOturum();
  const basla = (tesis: boolean) => {
    setTesisNiyeti(tesis);
    router.push('/telefon');
  };
  if (tanitim) {
    return (
      <Tanitim
        cal={cal}
        bitti={() => {
          setTanitim(false);
          SecureStore.setItemAsync(TANITIM, '1').catch(() => {});
        }}
      />
    );
  }
  if (izin) return <Izinler cal={cal} bitti={() => { izinleriTamamla(); setIzin(false); }} />;
  return (
    <View style={s.ekran}>
      <View style={s.resim}>
        <Kort />
        <Pressable accessibilityRole="button" hitSlop={6} onPress={() => { setTanitim(true); if (__DEV__) setIzin(true); /* Geliştirmede izin adımları da yeniden denenebilsin. */ }} style={({ pressed }) => [s.tanitim, { top: top + 4 }, pressed && { opacity: 0.75 }]}>
          <Text maxFontSizeMultiplier={1.3} style={s.tanitimYazi}>Tanıtımı izle</Text>
        </Pressable>
      </View>
      <ScrollView style={s.metinler} contentContainerStyle={s.icerik}>
        <View style={s.marka}>
          <Logo genislik={76} />
          <View style={s.adlar}>
            <Text style={s.ad} maxFontSizeMultiplier={1.2}>Federico Sports</Text>
            <Text accessibilityRole="header" style={s.baslik} maxFontSizeMultiplier={1.1}>Tenis kortu{'\n'}rezervasyonu</Text>
          </View>
        </View>
        <Text style={s.aciklama} maxFontSizeMultiplier={1.4}>Tesislerin güncel uygunluk durumunu görüntüleyebilir, rezervasyon oluşturabilir ve rezervasyonlarınızı takip edebilirsiniz. Ödemeler tesiste yapılır.</Text>
      </ScrollView>
      <View style={[s.alt, { paddingBottom: altBosluk }]}>
        <AnaDugme ad="Telefon numarası ile devam et" bas={() => basla(false)} />
        <Ikincil ad="Tesisimi eklemek istiyorum" bas={() => basla(true)} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  /* Metin önce kendi yerini alır; görsel kalan alanı doldurur. */
  resim: { flex: 1, minHeight: 96, overflow: 'hidden', borderBottomLeftRadius: 34, borderBottomRightRadius: 34, backgroundColor: renk.lime },
  tanitim: { position: 'absolute', right: 20, minHeight: 40, paddingHorizontal: 18, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: renk.kart },
  tanitimYazi: { fontFamily: yazi.orta, fontSize: 15, color: renk.murekkep },
  metinler: { flexGrow: 0, flexShrink: 1 },
  icerik: { paddingHorizontal: 20, paddingTop: 28, paddingBottom: 12 },
  marka: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  adlar: { flex: 1 },
  ad: { marginBottom: 2, fontFamily: yazi.orta, fontSize: 17, lineHeight: 23, color: renk.soluk },
  baslik: { fontFamily: yazi.orta, fontSize: 37, lineHeight: 40, letterSpacing: -1.2, color: renk.murekkep },
  aciklama: { marginTop: 16, fontFamily: yazi.normal, fontSize: 17, lineHeight: 25, color: renk.soluk },
  alt: { paddingHorizontal: 20, paddingTop: 8, gap: 8 },
});
