import { useEffect, useRef, type ComponentRef } from 'react';
import { AccessibilityInfo, Keyboard, type LayoutChangeEvent, type ScrollView } from 'react-native';

/** Yapılan seçim kısa bir an görünür, sonra sayfa ilerler. */
const BEKLE = 180;
const UST_PAY = 4;

/** Seçim yapıldıkça sayfayı sıradaki bölüme kaydırır. Bölümler, sayfa içeriğinin doğrudan altında durmalıdır. */
export function useAdimAdim<T extends string>() {
  const kaydirici = useRef<ComponentRef<typeof ScrollView>>(null);
  const yerler = useRef<Partial<Record<T, number>>>({});
  const sayac = useRef<ReturnType<typeof setTimeout>>(undefined);
  const azHareket = useRef(false);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then((x) => { azHareket.current = x; }).catch(() => {});
    return () => clearTimeout(sayac.current);
  }, []);
  return {
    /** Adim'in kaydirici özelliğine verilir. */
    kaydirici,
    /** Bölümü saran View'a verilir. */
    yer: (ad: T) => ({ collapsable: false as const, onLayout: (e: LayoutChangeEvent) => { yerler.current[ad] = e.nativeEvent.layout.y; } }),
    gec(ad: T) {
      Keyboard.dismiss();
      clearTimeout(sayac.current);
      sayac.current = setTimeout(() => {
        const y = yerler.current[ad];
        if (y !== undefined) kaydirici.current?.scrollTo({ y: Math.max(0, y - UST_PAY), animated: !azHareket.current });
      }, BEKLE);
    },
  };
}
