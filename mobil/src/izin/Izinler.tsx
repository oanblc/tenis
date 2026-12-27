import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useKonum } from '@/konum/Konum';
import { ANDROID, useAltBosluk } from '@/tasarim/guvenli';
import { Kort } from '@/tasarim/Kort';
import { Cizim, type SimgeAdi } from '@/tasarim/simge';
import { renk, yazi } from '@/tasarim/tema';

import { bildirimIzniVar, iletisimSakla } from './cihaz';

type Tur = 'konum' | 'bildirim' | 'iletisim';
const SAYFALAR: { tur: Tur; zemin: 'cim' | 'toprak' | 'sert'; simge: SimgeAdi; baslik: string; metin: string }[] = [
  { tur: 'konum', zemin: 'cim', simge: 'konum', baslik: 'Konum izni', metin: 'Bulunduğunuz ildeki tesisleri yakınlığına göre listelemek için kullanılır. Yalnızca iliniz hatırlanır, konumunuz kaydedilmez.' },
  { tur: 'bildirim', zemin: 'toprak', simge: 'zil', baslik: 'Bildirim izni', metin: 'Rezervasyon onayı, iptal ve saat değişikliklerini gerçekleştiği anda iletebilmek için kullanılır.' },
  { tur: 'iletisim', zemin: 'sert', simge: 'ahize', baslik: 'İletişim izni', metin: 'Etkinlik, duyuru ve kampanyaları SMS ile iletebilmemiz için onayınız gerekmektedir. Onayınızı bildirim ayarlarından geri alabilirsiniz.' },
];

/**
 * Tanıtımdan sonra bir kez gösterilir; hiçbir izin uygulamayı kullanmak için zorunlu değildir.
 * Telefonun kendi izin penceresi yalnızca burada devam edenlere açılır; onun görünümü değiştirilemez.
 */
export function Izinler({ cal, bitti }: { cal: () => void; bitti: () => void }) {
  const kenar = useSafeAreaInsets();
  const altBosluk = useAltBosluk(12);
  const { konumuKullan } = useKonum();
  const [sira, setSira] = useState(0);
  const [bekliyor, setBekliyor] = useState(false);
  const [sonuc, setSonuc] = useState<boolean | null>(null);
  const [boyut] = useState(() => new Animated.Value(1));
  const [giris] = useState(() => new Animated.Value(0));
  const [sade, setSade] = useState(false);
  const sayac = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setSade, () => {});
    return () => clearTimeout(sayac.current);
  }, []);
  const { tur, zemin, simge, baslik, metin } = SAYFALAR[sira];
  useEffect(() => {
    giris.setValue(0);
    Animated.timing(giris, { toValue: 1, duration: 320, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [sira]);

  const yanitla = async (onay: boolean) => {
    if (bekliyor) return;
    setBekliyor(true);
    let verildi = onay;
    if (tur === 'iletisim') iletisimSakla(onay);
    else if (!onay) verildi = false;
    else if (tur === 'konum') verildi = (await konumuKullan(true)) !== 'izinsiz';
    else verildi = await bildirimIzniVar(true);
    setSonuc(verildi);
    cal();
    AccessibilityInfo.announceForAccessibility(verildi ? 'İzin verildi' : 'İzin verilmedi');
    if (!sade) {
      boyut.setValue(0.7);
      Animated.timing(boyut, { toValue: 1, duration: 450, easing: Easing.out(Easing.back(2)), useNativeDriver: true }).start();
    }
    sayac.current = setTimeout(() => {
      if (sira === SAYFALAR.length - 1) return bitti();
      setSonuc(null);
      setBekliyor(false);
      setSira(sira + 1);
    }, 1700);
  };

  const [evet, hayir] = tur === 'iletisim' ? ['Onaylıyorum', 'Onaylamıyorum'] : ['Devam et', 'Şimdi değil'];
  const dugme = (ad: string, onay: boolean) => (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: bekliyor }} disabled={bekliyor} onPress={() => yanitla(onay)} style={({ pressed }) => [s.dugme, onay && { backgroundColor: renk.murekkep }, (pressed || bekliyor) && { opacity: 0.6 }]}>
      <Text maxFontSizeMultiplier={1.1} numberOfLines={1} adjustsFontSizeToFit style={[s.dugmeYazi, onay && { color: '#FFFFFF' }]}>{ad}</Text>
    </Pressable>
  );
  return (
    <View style={s.ekran}>
      <View style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><Kort zemin={zemin} topsuz /></View>
      <View style={[s.yer, { paddingTop: kenar.top + 24, paddingBottom: ANDROID ? altBosluk : Math.max(kenar.bottom - 8, 12) }]}>
        <Animated.View style={[s.kutu, { opacity: giris, transform: [{ translateY: sade ? 0 : giris.interpolate({ inputRange: [0, 1], outputRange: [64, 0] }) }] }]}>
          <ScrollView bounces={false} style={{ flexGrow: 0, flexShrink: 1 }} contentContainerStyle={{ gap: 8 }}>
            <View style={s.ust}>
              <Animated.View style={[s.daire, sonuc === true && { backgroundColor: renk.murekkep }, sonuc === false && { backgroundColor: renk.zemin }, { transform: [{ scale: boyut }] }]}>
                <Cizim ad={sonuc ? 'onay' : simge} boy={34} renk={sonuc ? renk.lime : renk.murekkep} />
              </Animated.View>
              <View accessible accessibilityLabel={`Adım ${sira + 1} / ${SAYFALAR.length}`} style={s.noktalar}>
                {SAYFALAR.map((x, i) => <View key={x.tur} style={[s.nokta, i === sira && { backgroundColor: renk.murekkep }]} />)}
              </View>
            </View>
            <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={s.baslik}>{baslik}</Text>
            <Text maxFontSizeMultiplier={1.5} style={s.metin}>{metin}</Text>
          </ScrollView>
          <View style={s.dugmeler}>
            {dugme(hayir, false)}
            {dugme(evet, true)}
          </View>
        </Animated.View>
      </View>
    </View>
  );
}

/* Kutu, uygulamanın diğer pencereleriyle (tasarim/Popup) aynı ölçülerdedir. */
const s = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  yer: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', paddingHorizontal: 12 },
  kutu: { width: '100%', maxWidth: 480, flexShrink: 1, borderRadius: 38, padding: 22, gap: 24, backgroundColor: renk.kart },
  ust: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  daire: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', backgroundColor: renk.lime },
  noktalar: { flexDirection: 'row', gap: 8 },
  nokta: { width: 10, height: 10, borderRadius: 5, backgroundColor: renk.pasif },
  baslik: { marginTop: 10, fontFamily: yazi.orta, fontSize: 26, lineHeight: 33, letterSpacing: -0.6, color: renk.murekkep },
  metin: { fontFamily: yazi.normal, fontSize: 16, lineHeight: 24, color: renk.soluk },
  dugmeler: { flexDirection: 'row', gap: 8 },
  dugme: { flex: 1, minHeight: 58, borderRadius: 29, paddingHorizontal: 12, paddingVertical: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: renk.zemin },
  dugmeYazi: { textAlign: 'center', fontFamily: yazi.orta, fontSize: 17, color: renk.murekkep },
});
