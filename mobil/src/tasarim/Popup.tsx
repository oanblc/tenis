import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ANDROID, useAltBosluk } from './guvenli';
import { SimgeKutu, type SimgeAdi } from './simge';
import { renk, yazi } from './tema';

export type PopupDugmesi = { text: string; style?: 'cancel' | 'destructive'; onPress?: () => void };
type Istek = { no: number; baslik: string; metin?: string; dugmeler: PopupDugmesi[]; simge?: SimgeAdi; gorsel?: ReactNode; ek?: ReactNode };
type Bildirim = { no: number; metin: string };

// Ekranlar bileşen ağacından bağımsız çağırır; yuva kökte bir kez durur.
let durum: { istek: Istek | null; bildirim: Bildirim | null } = { istek: null, bildirim: null };
let no = 0;
const dinleyen = new Set<() => void>();
const degistir = (yeni: Partial<typeof durum>) => {
  durum = { ...durum, ...yeni };
  dinleyen.forEach((d) => d());
};
const abone = (d: () => void) => {
  dinleyen.add(d);
  return () => void dinleyen.delete(d);
};

/** Karar gerektiren işlemlerden önce gösterilir. */
export const sor = (baslik: string, metin?: string, dugmeler: PopupDugmesi[] = [{ text: 'Tamam' }], simge?: SimgeAdi) => degistir({ istek: { no: ++no, baslik, metin, dugmeler, simge } });
/** Açık pencere varken kendiliğinden çıkan bir pencere onun yerini almamalıdır. */
export const popupAcik = () => durum.istek !== null;
/** Bilgi penceresi: görsel simgenin yerini alır, ek metnin altında yer alır. */
export const goster = (baslik: string, metin: string, gorsel?: ReactNode, ek?: ReactNode) => degistir({ istek: { no: ++no, baslik, metin, gorsel, ek, dugmeler: [{ text: 'Kapat' }] } });
/** İşlemin tamamlandığını ekranın üstünde kısa süre bildirir. */
export const bildir = (metin: string) => degistir({ bildirim: { no: ++no, metin } });

export function PopupYuvasi() {
  const { istek, bildirim } = useSyncExternalStore(abone, () => durum);
  return (
    <>
      {bildirim && <BildirimKutusu key={bildirim.no} b={bildirim} />}
      {istek && <PopupKutusu key={istek.no} i={istek} />}
    </>
  );
}

/** 0'dan 1'e ilerler; hareketi azalt seçeneği açıkken yalnızca belirir. */
export function useGecis() {
  const [d] = useState(() => new Animated.Value(0));
  const [sade, setSade] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setSade);
  }, []);
  const git = (hedef: 0 | 1, sonra?: () => void) =>
    Animated.timing(d, { toValue: hedef, duration: hedef === 1 ? 260 : 170, easing: hedef === 1 ? Easing.out(Easing.cubic) : Easing.in(Easing.quad), useNativeDriver: true }).start(sonra);
  const kay = (uzaklik: number) => (sade ? 0 : d.interpolate({ inputRange: [0, 1], outputRange: [uzaklik, 0] }));
  return { d, git, kay };
}

function PopupKutusu({ i }: { i: Istek }) {
  const kenar = useSafeAreaInsets();
  const altBosluk = useAltBosluk(12);
  const { d, git, kay } = useGecis();
  const kapaniyor = useRef(false);
  const vazgec = i.dugmeler.find((x) => x.style === 'cancel');
  const digerleri = i.dugmeler.filter((x) => x !== vazgec);
  const tehlikeli = digerleri.some((x) => x.style === 'destructive');
  const kapat = (dugme?: PopupDugmesi) => {
    if (kapaniyor.current) return;
    kapaniyor.current = true;
    git(0, () => {
      // Düğmenin işi yeni bir popup açarsa bu kapanış onu silmemelidir.
      if (durum.istek === i) degistir({ istek: null });
      dugme?.onPress?.();
    });
  };
  const tekDugme = !vazgec && digerleri.length === 1;
  const disari = () => (vazgec || tekDugme ? kapat(vazgec ?? digerleri[0]) : undefined);
  return (
    <Modal transparent visible animationType="none" statusBarTranslucent navigationBarTranslucent onShow={() => git(1)} onRequestClose={disari}>
      <Animated.View style={[StyleSheet.absoluteFill, s.perde, { opacity: d }]}>
        <Pressable accessible={false} style={{ flex: 1 }} onPress={disari} />
      </Animated.View>
      <View pointerEvents="box-none" style={[s.yer, { paddingTop: kenar.top + 24, paddingBottom: ANDROID ? altBosluk : Math.max(kenar.bottom - 8, 12) }]}>
        <Animated.View accessibilityViewIsModal style={[s.kutu, { opacity: d, transform: [{ translateY: kay(64) }] }]}>
          <ScrollView bounces={false} style={{ flexGrow: 0, flexShrink: 1 }} contentContainerStyle={{ gap: 8 }}>
            {i.gorsel ?? <SimgeKutu ad={i.simge ?? (tehlikeli ? 'uyari' : vazgec ? 'soru' : 'bilgi')} boy={56} zemin={tehlikeli ? renk.hataZemin : vazgec ? renk.lime : renk.bekleme} renk={tehlikeli ? renk.hata : renk.murekkep} />}
            <Text accessibilityRole="header" style={s.baslik} maxFontSizeMultiplier={1.3}>{i.baslik}</Text>
            {i.metin && <Text style={s.metin}>{i.metin}</Text>}
            {i.ek && <View style={{ marginTop: 8 }}>{i.ek}</View>}
          </ScrollView>
          <View style={{ gap: 8 }}>
            {digerleri.map((x) => (
              <Pressable key={x.text} accessibilityRole="button" onPress={() => kapat(x)} style={({ pressed }) => [s.dugme, { backgroundColor: x.style === 'destructive' ? renk.hata : renk.murekkep }, pressed && { opacity: 0.8 }]}>
                <Text maxFontSizeMultiplier={1.5} style={[s.dugmeYazi, { color: '#FFFFFF' }]}>{x.text}</Text>
              </Pressable>
            ))}
            {vazgec && (
              <Pressable accessibilityRole="button" onPress={() => kapat(vazgec)} style={({ pressed }) => [s.dugme, { backgroundColor: renk.zemin }, pressed && { opacity: 0.7 }]}>
                <Text style={s.dugmeYazi} maxFontSizeMultiplier={1.5}>{vazgec.text}</Text>
              </Pressable>
            )}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

function BildirimKutusu({ b }: { b: Bildirim }) {
  const kenar = useSafeAreaInsets();
  const { d, git, kay } = useGecis();
  useEffect(() => {
    git(1);
    AccessibilityInfo.announceForAccessibility(b.metin);
    const z = setTimeout(kapat, 3200);
    return () => clearTimeout(z);
    // Her bildirim kendi kutusuyla gelir; süre yalnızca bir kez başlar.
  }, []);
  function kapat() {
    git(0, () => durum.bildirim === b && degistir({ bildirim: null }));
  }
  return (
    <Animated.View pointerEvents="box-none" style={[s.bildirimYeri, { top: kenar.top + 4, opacity: d, transform: [{ translateY: kay(-24) }] }]}>
      <Pressable accessibilityLabel={b.metin} accessibilityHint="Bildirimi kapatır" onPress={kapat} style={s.bildirim}>
        <SimgeKutu ad="onay" boy={36} zemin={renk.lime} />
        <Text style={s.bildirimYazi}>{b.metin}</Text>
      </Pressable>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  perde: { backgroundColor: 'rgba(20,20,22,0.48)' },
  yer: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', paddingHorizontal: 12 },
  kutu: { width: '100%', maxWidth: 480, flexShrink: 1, borderRadius: 38, padding: 22, gap: 24, backgroundColor: renk.kart },
  baslik: { marginTop: 10, fontFamily: yazi.orta, fontSize: 26, lineHeight: 31, letterSpacing: -0.6, color: renk.murekkep },
  metin: { fontFamily: yazi.normal, fontSize: 16, lineHeight: 24, color: renk.soluk },
  dugme: { minHeight: 58, borderRadius: 29, paddingHorizontal: 20, paddingVertical: 12, alignItems: 'center', justifyContent: 'center' },
  dugmeYazi: { textAlign: 'center', fontFamily: yazi.orta, fontSize: 17, color: renk.murekkep },
  bildirimYeri: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: 20 },
  bildirim: { maxWidth: 480, minHeight: 56, borderRadius: 28, paddingLeft: 10, paddingRight: 22, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: renk.murekkep },
  bildirimYazi: { flexShrink: 1, fontFamily: yazi.orta, fontSize: 16, lineHeight: 21, color: '#FFFFFF' },
});
