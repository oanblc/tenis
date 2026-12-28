import { useCallback, useEffect, useRef, useState, type ComponentRef, type RefObject } from 'react';
import { Keyboard, Platform, TextInput, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollView, type View } from 'react-native';

/** Açık klavyenin yüksekliği; klavye kapalıyken sıfırdır. */
export function useKlavye() {
  const [boy, setBoy] = useState(() => Keyboard.metrics()?.height ?? 0);
  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const ac = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', (e) => setBoy(e.endCoordinates.height));
    const kapa = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setBoy(0));
    return () => {
      ac.remove();
      kapa.remove();
    };
  }, []);
  return boy;
}

/** Alan adı girişin üstünde durduğu için o da görünür kalır. */
const UST_PAY = 56;
const ALT_PAY = 24;
/** Sayfanın yüksekliği klavye hareketi boyunca kademeli değişir; erken kaydırma o anki sınırda durduğu için ikinci kez denetlenir. */
const ILK = 120;
const SON = 600;

/**
 * Klavye açıkken yazılan alanı görünür tutar. Klavye açıldığında sayfa, alanın altındaki içeriği de gösterecek kadar
 * yukarı kayar; sonraki alana geçildiğinde yalnızca alan görünmüyorsa kayar.
 */
export function useAlaniGoster(acik: boolean, disKaydirici?: RefObject<ComponentRef<typeof ScrollView> | null>) {
  const icKaydirici = useRef<ComponentRef<typeof ScrollView>>(null);
  const kaydirici = disKaydirici ?? icKaydirici;
  const cerceve = useRef<ComponentRef<typeof View>>(null);
  const olcu = useRef({ konum: 0, gorunen: 0, toplam: 0 });
  // Arkada açık kalan sayfalar da klavyeyi duyar; yalnızca yazılan alanın bulunduğu sayfa kayar.
  const odakta = useRef(false);
  const acikRef = useRef(acik);
  acikRef.current = acik;
  const bekleyen = useRef<{ z: ReturnType<typeof setTimeout>[]; yukari: boolean } | null>(null);

  const goster = useCallback((yukari: boolean) => {
    const giris = TextInput.State.currentlyFocusedInput();
    // Harici klavyede ekran klavyesi açılmaz. Android'de klavye kapandığında alan odakta kaldığı için orada açık olması aranır.
    if ((!acikRef.current && Platform.OS !== 'ios') || !odakta.current || !giris) return;
    cerceve.current?.measureInWindow((_x, ust) =>
      giris.measureInWindow((_gx, girisUst, _en, boy) => {
        const { konum, gorunen, toplam } = olcu.current;
        const bas = girisUst - ust + konum;
        const son = bas + boy;
        const enCok = Math.max(0, toplam - gorunen);
        const ustSinir = Math.max(0, bas - UST_PAY);
        let hedef = konum;
        if (yukari) hedef = Math.max(konum, ustSinir);
        else if (son + ALT_PAY > konum + gorunen) hedef = son + ALT_PAY - gorunen;
        if (ustSinir < konum && son + ALT_PAY <= ustSinir + gorunen) hedef = ustSinir;
        hedef = Math.min(hedef, enCok);
        if (Math.abs(hedef - konum) > 1) kaydirici.current?.scrollTo({ y: hedef, animated: true });
      }),
    );
  }, []);

  /** Art arda gelen istekler tek kaydırmada birleşir. */
  const planla = useCallback((yukari: boolean) => {
    const birlesik = yukari || (bekleyen.current?.yukari ?? false);
    bekleyen.current?.z.forEach(clearTimeout);
    const son = () => {
      bekleyen.current = null;
      goster(birlesik);
    };
    bekleyen.current = { z: [setTimeout(() => goster(birlesik), ILK), setTimeout(son, SON)], yukari: birlesik };
  }, [goster]);
  useEffect(() => () => bekleyen.current?.z.forEach(clearTimeout), []);

  return {
    cerceve,
    cerceveOlaylari: {
      onLayout: (e: LayoutChangeEvent) => {
        const { height } = e.nativeEvent.layout;
        const daraldi = height < olcu.current.gorunen;
        olcu.current.gorunen = height;
        if (daraldi) planla(true);
      },
      onFocus: () => {
        odakta.current = true;
        planla(false);
      },
      onBlur: () => {
        odakta.current = false;
      },
    },
    kaydirma: {
      ref: kaydirici,
      scrollEventThrottle: 16,
      onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
        olcu.current.konum = e.nativeEvent.contentOffset.y;
      },
      onContentSizeChange: (_en: number, boy: number) => {
        const uzadi = boy > olcu.current.toplam;
        olcu.current.toplam = boy;
        if (uzadi) planla(false);
      },
    },
  };
}
