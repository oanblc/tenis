import * as Location from 'expo-location';
import * as SecureStore from 'expo-secure-store';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, Linking } from 'react-native';

import { sor } from '@/tasarim/Popup';

import { enYakinIl, ilBul, type Nokta } from './iller';

const ANAHTAR = 'il';
/** Bu süreden uzun ara verip dönen kişi uygulamayı yeniden açmış sayılır. */
const YENIDEN_ACILIS_MS = 30 * 60_000;
type Kayit = { il: string; kaynak: 'konum' | 'secim' };
type Sonuc = { il: string; nokta: Nokta } | 'izin' | 'ayarlar' | 'kapali' | 'disarida' | 'alinamadi';

const sureli = <T,>(is: Promise<T>, ms: number) => Promise.race([is, new Promise<never>((_, red) => setTimeout(() => red(new Error('süre doldu')), ms))]);

export async function konumOku(izinIste: boolean): Promise<Sonuc> {
  try {
    const onceki = await Location.getForegroundPermissionsAsync();
    const izin = izinIste && !onceki.granted ? await Location.requestForegroundPermissionsAsync() : onceki;
    // Az önce reddeden kişi ayarlara yönlendirilmez; yalnızca izin penceresi artık açılamıyorsa.
    if (!izin.granted) return onceki.canAskAgain ? 'izin' : 'ayarlar';
    if (!(await Location.hasServicesEnabledAsync())) return 'kapali';
    const yer = (await Location.getLastKnownPositionAsync({ maxAge: 10 * 60_000 })) ?? (await sureli(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }), 12_000).catch(() => Location.getLastKnownPositionAsync()));
    if (!yer) return 'alinamadi';
    const nokta = { enlem: yer.coords.latitude, boylam: yer.coords.longitude };
    const [adres] = await sureli(Location.reverseGeocodeAsync(yer.coords), 6_000).catch(() => []);
    if (adres?.isoCountryCode && adres.isoCountryCode !== 'TR') return 'disarida';
    const il = ilBul(adres?.region) ?? ilBul(adres?.city) ?? enYakinIl(nokta);
    return il ? { il, nokta } : 'disarida';
  } catch {
    return 'alinamadi';
  }
}

type KonumDegeri = {
  /** Kayıtlı seçim okunana kadar false. */
  hazir: boolean;
  /** Açılışta il konumdan belirleniyor. */
  araniyor: boolean;
  il: string | null;
  /** Yalnızca konum kullanılırken bulunur; telefonda saklanmaz. */
  nokta: Nokta | null;
  konumdan: boolean;
  sec(il: string): void;
  /** İzin ister ve ili konumdan belirler; olmadıysa nedenini gösterir. sessiz: pencere gösterilmez. */
  konumuKullan(sessiz?: boolean): Promise<'tamam' | 'izinsiz' | 'bulunamadi'>;
};
const Baglam = createContext<KonumDegeri | null>(null);

export function KonumSaglayici({ children }: { children: ReactNode }) {
  const [hazir, setHazir] = useState(false);
  const [kayit, setKayit] = useState<Kayit | null>(null);
  const [nokta, setNokta] = useState<Nokta | null>(null);

  const [araniyor, setAraniyor] = useState(false);
  /** Elle seçilen il, uygulama yeniden açılana kadar konumun önüne geçer. */
  const elle = useRef(false);
  const suruyor = useRef(false);

  const yaz = (yeni: Kayit, n: Nokta | null) => {
    setKayit(yeni);
    setNokta(n);
    SecureStore.setItemAsync(ANAHTAR, JSON.stringify(yeni)).catch(() => {});
  };
  /** Konum izni varsa ili bulunulan yere göre belirler; izin istemez, sonuç alınamazsa kayıtlı il kalır. */
  const konumaGore = async () => {
    if (elle.current || suruyor.current) return;
    suruyor.current = true;
    setAraniyor(true);
    const sonuc = await konumOku(false);
    // Bu sırada elle il seçildiyse konum onun yerine geçmez.
    if (typeof sonuc === 'object' && !elle.current) yaz({ il: sonuc.il, kaynak: 'konum' }, sonuc.nokta);
    suruyor.current = false;
    setAraniyor(false);
  };

  useEffect(() => {
    (async () => {
      try {
        const metin = await SecureStore.getItemAsync(ANAHTAR);
        const okunan = metin ? (JSON.parse(metin) as Kayit) : null;
        if (okunan && ilBul(okunan.il)) setKayit((simdiki) => simdiki ?? okunan);
      } catch {
        // Okunamayan seçim yeniden sorulur.
      }
      const is = konumaGore();
      setHazir(true);
      await is;
    })();
    let ayrilma = 0;
    const dinleyici = AppState.addEventListener('change', (durum) => {
      if (durum === 'background') ayrilma = Date.now();
      if (durum !== 'active' || !ayrilma) return;
      if (Date.now() - ayrilma > YENIDEN_ACILIS_MS) elle.current = false;
      ayrilma = 0;
      void konumaGore();
    });
    return () => dinleyici.remove();
  }, []);

  const deger: KonumDegeri = {
    hazir,
    araniyor,
    il: kayit?.il ?? null,
    nokta: kayit?.kaynak === 'konum' ? nokta : null,
    konumdan: kayit?.kaynak === 'konum',
    sec: (il) => {
      elle.current = true;
      yaz({ il, kaynak: 'secim' }, null);
    },
    async konumuKullan(sessiz = false) {
      const sonuc = await konumOku(true);
      if (typeof sonuc === 'object') {
        elle.current = false;
        yaz({ il: sonuc.il, kaynak: 'konum' }, sonuc.nokta);
        return 'tamam';
      }
      const yanit = sonuc === 'izin' || sonuc === 'ayarlar' ? 'izinsiz' : 'bulunamadi';
      if (sessiz) return yanit;
      if (sonuc === 'ayarlar') {
        sor('Konum izni kapalı', 'Konumunuzu kullanabilmemiz için telefonunuzun ayarlarından izin vermeniz gerekmektedir. Dilerseniz ilinizi listeden seçebilirsiniz.', [
          { text: 'Vazgeç', style: 'cancel' },
          { text: 'Ayarları aç', onPress: () => void Linking.openSettings() },
        ], 'konum');
      } else if (sonuc !== 'izin') {
        const metin = {
          kapali: 'Telefonunuzun konum hizmeti kapalıdır. Açtıktan sonra yeniden deneyebilir veya ilinizi listeden seçebilirsiniz.',
          disarida: 'Konumunuz Türkiye dışında görünmektedir. Lütfen ilinizi listeden seçiniz.',
          alinamadi: 'Konumunuz belirlenemedi. Yeniden deneyebilir veya ilinizi listeden seçebilirsiniz.',
        }[sonuc];
        sor('Konum kullanılamadı', metin, undefined, 'konum');
      }
      return yanit;
    },
  };
  return <Baglam.Provider value={deger}>{children}</Baglam.Provider>;
}

export function useKonum(): KonumDegeri {
  const deger = useContext(Baglam);
  if (!deger) throw new Error('KonumSaglayici eksik');
  return deger;
}
