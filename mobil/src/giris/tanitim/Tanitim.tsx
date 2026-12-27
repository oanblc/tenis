import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { AccessibilityInfo, Animated, BackHandler, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAltBosluk } from '@/tasarim/guvenli';
import { Kort } from '@/tasarim/Kort';
import { AnaDugme } from '@/tasarim/parcalar';
import { renk, yazi } from '@/tasarim/tema';

import { DersTurnuvaSahnesi, MacAnilariSahnesi, RakipSahnesi, RezervasyonSahnesi, SAHNE } from './Sahneler';

const SAYFALAR = [
  { zemin: 'cim', Sahne: RezervasyonSahnesi, baslik: 'Kortunuzu telefonunuzdan ayırın', metin: 'Tesislerin boş saatlerini görüntüleyebilir, art arda üç saate kadar rezervasyon oluşturabilirsiniz.' },
  { zemin: 'toprak', Sahne: RakipSahnesi, baslik: 'Seviyenize uygun rakip bulun', metin: 'Diğer oyunculara maç teklif edebilir, skoru maç sırasında telefonunuzdan girebilirsiniz.' },
  { zemin: 'sert', Sahne: MacAnilariSahnesi, baslik: 'Maç skorunuzu ve anılarınızı saklayın', metin: 'Rezervasyonunuz olmasa da maç başlatabilir, maç sırasında çekilen fotoğraf ve videoları maçın anılarında görebilirsiniz.' },
  { zemin: 'cim', Sahne: DersTurnuvaSahnesi, baslik: 'Ders ve turnuvalarınızı takip edin', metin: 'Paketinizde kalan ders haklarını, turnuva kayıtlarınızı ve maç programınızı görüntüleyebilirsiniz.' },
] as const;

export function Tanitim({ cal, bitti }: { cal: () => void; bitti: () => void }) {
  const { width: en } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const altBosluk = useAltBosluk();
  const kaydirma = useRef<ComponentRef<typeof ScrollView>>(null);
  const [x] = useState(() => new Animated.Value(0));
  const [sayfa, setSayfa] = useState(0);
  // Sayfa değiştiğinde top sesi çalar; tanıtım açılırken çalmaz.
  const onceki = useRef(sayfa);
  useEffect(() => {
    if (onceki.current === sayfa) return;
    onceki.current = sayfa;
    cal();
  }, [sayfa, cal]);
  const [boy, setBoy] = useState(0);
  // Ayar okunana kadar sahne başlamaz.
  const [sade, setSade] = useState<boolean | null>(null);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setSade, () => setSade(false));
  }, []);

  const son = sayfa === SAYFALAR.length - 1;
  const git = (i: number) => kaydirma.current?.scrollTo({ x: i * en, animated: !sade });
  useEffect(() => {
    const geri = BackHandler.addEventListener('hardwareBackPress', () => {
      if (sayfa === 0) return false;
      git(sayfa - 1);
      return true;
    });
    return () => geri.remove();
  });

  const olcek = Math.min(en / SAHNE.en, Math.max(boy - top - 60, 0) / SAHNE.boy, 1.25);
  return (
    <View style={s.ekran}>
      <Animated.ScrollView
        ref={kaydirma}
        horizontal
        pagingEnabled
        bounces={false}
        overScrollMode="never"
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x } } }], { useNativeDriver: true, listener: (e: { nativeEvent: { contentOffset: { x: number } } }) => setSayfa(Math.min(Math.max(Math.round(e.nativeEvent.contentOffset.x / en), 0), SAYFALAR.length - 1)) })}
        style={{ flex: 1 }}>
        {SAYFALAR.map(({ zemin, Sahne, baslik, metin }, i) => (
          <View key={baslik} style={{ width: en }} accessibilityElementsHidden={i !== sayfa} importantForAccessibility={i === sayfa ? 'auto' : 'no-hide-descendants'}>
            <View style={s.resim} onLayout={(e) => i === 0 && setBoy(e.nativeEvent.layout.height)} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              <View style={StyleSheet.absoluteFill}><Kort zemin={zemin} topsuz /></View>
              {boy > 0 && (
                <View style={[s.sahneYeri, { top: top + 52 }]}>
                  <View style={{ width: SAHNE.en, height: SAHNE.boy, transform: [{ scale: olcek }] }}>
                    <Sahne aktif={i === sayfa && sade !== null} sade={sade === true} />
                  </View>
                </View>
              )}
            </View>
            <ScrollView style={s.metinler} contentContainerStyle={s.icerik}>
              <Text accessibilityRole="header" maxFontSizeMultiplier={1.05} style={s.baslik}>{baslik}</Text>
              <Text maxFontSizeMultiplier={1.2} style={s.aciklama}>{metin}</Text>
            </ScrollView>
          </View>
        ))}
      </Animated.ScrollView>
      <View style={[s.alt, { paddingBottom: altBosluk }]}>
        <View accessible accessibilityLabel={`Sayfa ${sayfa + 1} / ${SAYFALAR.length}`} style={s.noktalar}>
          {SAYFALAR.map((_, i) => (
            <View key={i} style={s.nokta}>
              <Animated.View style={[StyleSheet.absoluteFill, s.noktaDolu, { opacity: x.interpolate({ inputRange: [(i - 1) * en, i * en, (i + 1) * en], outputRange: [0, 1, 0], extrapolate: 'clamp' }) }]} />
            </View>
          ))}
        </View>
        <View style={{ flex: 1 }}><AnaDugme ad={son ? 'Giriş yap' : 'Devam et'} bas={() => (son ? bitti() : git(sayfa + 1))} /></View>
      </View>
      {!son && (
        <Pressable accessibilityRole="button" accessibilityLabel="Tanıtımı geç" hitSlop={6} onPress={bitti} style={({ pressed }) => [s.gec, { top: top + 4 }, pressed && { opacity: 0.75 }]}>
          <Text maxFontSizeMultiplier={1.3} style={s.gecYazi}>Geç</Text>
        </Pressable>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  resim: { flex: 1, minHeight: 120, overflow: 'hidden', borderBottomLeftRadius: 34, borderBottomRightRadius: 34 },
  sahneYeri: { position: 'absolute', left: 0, right: 0, bottom: 8, alignItems: 'center', justifyContent: 'center' },
  metinler: { flexGrow: 0, flexShrink: 1 },
  /* Sayfalar arasında görselin yüksekliği değişmesin diye en az iki satır başlık ve üç satır metin yeri ayrılır. */
  icerik: { minHeight: 204, paddingHorizontal: 20, paddingTop: 24, paddingBottom: 12 },
  baslik: { fontFamily: yazi.orta, fontSize: 34, lineHeight: 38, letterSpacing: -1, color: renk.murekkep },
  aciklama: { marginTop: 12, fontFamily: yazi.normal, fontSize: 17, lineHeight: 25, color: renk.soluk },
  alt: { flexDirection: 'row', alignItems: 'center', gap: 24, paddingHorizontal: 20, paddingTop: 8 },
  noktalar: { flexDirection: 'row', gap: 8, paddingLeft: 4 },
  nokta: { width: 12, height: 12, borderRadius: 6, backgroundColor: renk.pasif },
  noktaDolu: { borderRadius: 6, backgroundColor: renk.murekkep },
  gec: { position: 'absolute', right: 20, minWidth: 64, minHeight: 40, paddingHorizontal: 18, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: renk.kart },
  gecYazi: { fontFamily: yazi.orta, fontSize: 15, color: renk.murekkep },
});
