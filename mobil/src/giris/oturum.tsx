import * as SecureStore from 'expo-secure-store';
import { createContext, use, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { popupAcik, sor } from '@/tasarim/Popup';
import { hesapServisi, roller } from '@/tesis/veri';

import { apiServisi } from './apiServisi';
import { sahteServis } from './sahteServis';
import { GirisHatasi, gorunumler, yetkiDegisimi, type GirisServisi, type Gorunum, type Kullanici } from './servis';
import { smsHizmeti } from './smsBaglantisi';

const OTURUM = 'oturum';
const YETKI_YOKLAMA_MS = 60_000;

/** Yalnızca geliştirmede: tek cihazda her rolü denemek için. */
export const ORNEK_HESAPLAR = [
  { telefon: '5321234567', ad: 'Ayşe Yılmaz, oyuncu' },
  { telefon: '5337654321', ad: 'Mert Can, oyuncu' },
  { telefon: '5550000001', ad: 'Selin Kaya, tesis yetkilisi' },
  { telefon: '5550000011', ad: 'Kerem Aslan, antrenör' },
  { telefon: '5550000099', ad: 'Ece Duman, platform yöneticisi' },
];

export const ORNEK_HESAP = 'Geliştirme sürümü: Örnek hesap kullanıyorsunuz. Maçlarınız yalnızca bu telefonda kalır ve web sitesinde görünmez. Sunucuya bağlanmak için oturumu kapatıp SMS ile girişe açık bir numarayla giriş yapınız.';

const depo = { oku: SecureStore.getItemAsync, yaz: SecureStore.setItemAsync };
// Sahte servis yayın sürümüne sızarsa herkes 123456 ile girerdi; orada yalnızca sunucu kullanılır.
const servis: GirisServisi = apiServisi({
  kasa: { ...depo, sil: SecureStore.deleteItemAsync },
  ...(__DEV__ ? { roller, yedek: sahteServis(depo, Date.now, 500, roller, smsHizmeti) } : {}),
});

type Oturum = {
  yukleniyor: boolean;
  kullanici: Kullanici | null;
  gorunum: Gorunum;
  gorunumSec(g: Gorunum): Promise<void>;
  /** Tesisin sonradan verdiği yetkileri alır; gecis verilirse yetki varsa o görünüm açılır. */
  yetkileriYenile(gecis?: Gorunum): Promise<Kullanici | null>;
  /** Kişi kayda tesisini eklemek için başladıysa giriş sonrası tesis kaydı açılır. */
  tesisNiyeti: boolean;
  setTesisNiyeti(v: boolean): void;
  /** Kayıt sırasında girilen numara; ekranlar arasında taşınır. */
  telefon: string;
  tekrarZamani: number;
  /** Son kod SMS ile gönderildi; geliştirmede SMS gitmeyen numaralar deneme kodunu kullanır. */
  smsGitti: boolean;
  dogrulandi: boolean;
  kodIste(telefon: string): Promise<void>;
  /** Kişi zaten üyeyse oturum açılır ve true döner. */
  koduDogrula(kod: string): Promise<boolean>;
  kaydol(ad: string): Promise<void>;
  cik(): Promise<void>;
  adDegistir(ad: string): Promise<void>;
  /** Hesap silinince oturum da kapanır. */
  hesapSil(): Promise<void>;
  /** Yalnızca geliştirmede. */
  ornekHesabaGec(telefon: string): Promise<void>;
};

type Kayit = { kullanici: Kullanici; gorunum: Gorunum };
/** En yetkili görünüm ilk açılandır. */
const kayitKur = (kullanici: Kullanici, istenen?: Gorunum): Kayit => {
  const olan = gorunumler(kullanici);
  return { kullanici, gorunum: istenen && olan.includes(istenen) ? istenen : olan[olan.length - 1] };
};

const Baglam = createContext<Oturum | null>(null);

export function OturumSaglayici({ children }: { children: ReactNode }) {
  const [yukleniyor, setYukleniyor] = useState(true);
  const [kayit, setKayit] = useState<Kayit | null>(null);
  const acikTelefon = useRef('');
  const [tesisNiyeti, setTesisNiyeti] = useState(false);
  const [telefon, setTelefon] = useState('');
  const [tekrarZamani, setTekrarZamani] = useState(0);
  const [smsGitti, setSmsGitti] = useState(false);
  const [dogrulandi, setDogrulandi] = useState(false);

  useEffect(() => {
    SecureStore.getItemAsync(OTURUM)
      .then((metin) => {
        if (!metin) return;
        const { gorunum, ...k } = JSON.parse(metin) as Kullanici & { gorunum?: Gorunum };
        acikTelefon.current = k.telefon;
        setKayit(kayitKur(k, gorunum));
      })
      .catch(() => {}) // Kayıt okunamazsa kişi yeniden giriş yapar.
      .finally(() => setYukleniyor(false));
  }, []);

  const deger = useMemo<Oturum>(() => {
    const kullanici = kayit?.kullanici ?? null;
    const gorunum = kayit?.gorunum ?? 'oyuncu';
    const ac = async (k: Kullanici, istenen?: Gorunum) => {
      const yeni = kayitKur(k, istenen);
      acikTelefon.current = k.telefon;
      await SecureStore.setItemAsync(OTURUM, JSON.stringify({ ...k, gorunum: yeni.gorunum }));
      setKayit(yeni);
    };
    const cik = async () => {
      acikTelefon.current = '';
      void servis.cik().catch(() => {});
      await SecureStore.deleteItemAsync(OTURUM);
      setTesisNiyeti(false);
      setTelefon('');
      setDogrulandi(false);
      setKayit(null);
    };
    return {
      yukleniyor,
      kullanici,
      gorunum,
      async gorunumSec(g) {
        if (kullanici) await ac(kullanici, g);
      },
      async yetkileriYenile(gecis) {
        if (!kullanici) return null;
        const yeni = await servis.yetkileriYenile(kullanici).catch(async (e) => {
          if (!(e instanceof GirisHatasi && e.tur === 'oturum')) throw e;
          // Hesap başka bir cihazdan silinmiş veya oturumun süresi dolmuş olabilir.
          if (acikTelefon.current === kullanici.telefon) {
            await cik();
            sor('Oturumunuz sona erdi', 'Devam edebilmek için lütfen yeniden giriş yapınız.');
          }
          return null;
        });
        if (!yeni) return null;
        // Yanıt beklenirken oturum kapanmış ya da değişmiş olabilir.
        if (acikTelefon.current !== yeni.telefon) return null;
        const degisim = gecis ? null : yetkiDegisimi(kullanici, yeni, gorunum);
        // Açık bir soru varsa değişiklik bir sonraki yoklamada bildirilir.
        if (degisim && popupAcik()) return kullanici;
        if (gecis || JSON.stringify(yeni) !== JSON.stringify(kullanici)) await ac(yeni, gecis ?? (gorunumler(yeni).includes(gorunum) ? gorunum : 'oyuncu'));
        if (degisim) {
          const { tur, gorunum: yetki } = degisim;
          const antrenor = yetki === 'antrenor';
          if (tur === 'kaldirildi') sor(antrenor ? 'Antrenörlük kaydınız sona erdi' : 'Tesis yetkiniz sona erdi', `${antrenor ? 'Tesis, sizi antrenör listesinden çıkarmıştır.' : 'Tesisin yetkilisi olarak tanımlı değilsiniz.'} Uygulamayı oyuncu görünümüyle kullanmaya devam edebilirsiniz.`);
          else
            sor(antrenor ? 'Antrenör olarak eklendiniz' : 'Tesis yetkilisi oldunuz', `${antrenor ? 'Ders programınız ve çalışma saatleriniz antrenör görünümünde yer alır.' : 'Takvim ve onay talepleri tesis görünümünde yer alır.'} Oyuncu hesabınız değişmemiştir. Hesabım sayfasından görünümler arasında geçiş yapabilirsiniz.`, [
              { text: 'Daha sonra', style: 'cancel' },
              { text: antrenor ? 'Antrenör görünümünü aç' : 'Tesis görünümünü aç', onPress: () => void ac(yeni, yetki) },
            ], antrenor ? 'dersler' : 'bina');
        }
        return yeni;
      },
      tesisNiyeti,
      setTesisNiyeti,
      telefon,
      tekrarZamani,
      smsGitti,
      dogrulandi,
      async kodIste(yeni) {
        const { tekrarSaniye, sms = false } = await servis.kodGonder(yeni);
        setSmsGitti(sms);
        setTelefon(yeni);
        setDogrulandi(false);
        setTekrarZamani(Date.now() + tekrarSaniye * 1000);
      },
      async koduDogrula(kod) {
        const uye = await servis.kodDogrula(telefon, kod);
        if (uye) await ac(uye, tesisNiyeti && !uye.tesisId ? 'oyuncu' : undefined);
        else setDogrulandi(true);
        return uye !== null;
      },
      async kaydol(ad) {
        const yeni = await servis.kaydol(telefon, ad);
        await ac(yeni, tesisNiyeti && !yeni.tesisId ? 'oyuncu' : undefined);
      },
      cik,
      async adDegistir(ad) {
        if (!kullanici) return;
        // Sunucu kabul etmezse cihazdaki kayıtlar eski adla kalır.
        await servis.adDegistir(kullanici.telefon, ad);
        await hesapServisi.adDegistir(kullanici.telefon, ad);
        await ac({ ...kullanici, ad }, gorunum);
      },
      async hesapSil() {
        if (!kullanici) return;
        const { telefon: no, sunucu } = kullanici;
        if (sunucu) {
          // Sunucu kabul etmezse telefondaki kayıtlar korunur; kabul ettiyse telefondaki kopyalar silmeyi engellemez.
          await servis.hesapSil(no);
          await hesapServisi.sil(no).catch(() => {});
        } else {
          await hesapServisi.sil(no);
          await servis.hesapSil(no);
        }
        await cik();
      },
      async ornekHesabaGec(no) {
        const hesap = ORNEK_HESAPLAR.find((h) => h.telefon === no);
        if (!__DEV__ || !hesap) return;
        await servis.cik();
        await ac(await servis.yetkileriYenile({ telefon: no, ad: hesap.ad.split(',')[0] }));
      },
    };
  }, [yukleniyor, kayit, tesisNiyeti, telefon, tekrarZamani, smsGitti, dogrulandi]);

  // Açılışta oturumun sunucuda sürdüğü denetlenir.
  useEffect(() => {
    if (kayit) deger.yetkileriYenile().catch(() => {});
  }, [kayit?.kullanici.telefon]);

  // Tesis, kişi uygulamayı kullanırken antrenör ekleyebilir veya çıkarabilir.
  const guncel = useRef(deger);
  guncel.current = deger;
  useEffect(() => {
    const yokla = () => void (AppState.currentState === 'active' && guncel.current.kullanici && guncel.current.yetkileriYenile().catch(() => {}));
    const sayac = setInterval(yokla, YETKI_YOKLAMA_MS);
    const abonelik = AppState.addEventListener('change', yokla);
    return () => {
      clearInterval(sayac);
      abonelik.remove();
    };
  }, []);

  return <Baglam value={deger}>{children}</Baglam>;
}

export function useOturum(): Oturum {
  const oturum = use(Baglam);
  if (!oturum) throw new Error('useOturum, OturumSaglayici içinde kullanılmalı');
  return oturum;
}

export function hataMetni(hata: unknown): string {
  return hata instanceof GirisHatasi ? hata.message : 'Bağlantı kurulamadı. Lütfen internet bağlantınızı kontrol ederek tekrar deneyiniz.';
}
