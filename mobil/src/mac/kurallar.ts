import type { Kisi, Kayit } from '@/rezervasyon/kurallar';
import { baslangicMs, bitisi } from '@/rezervasyon/kurallar';
import { saatDakika, saatYaz } from '@/tesis/saat';
import type { Gun } from '@/tesis/tipler';

import type { SiraliAyar, SiraliGorunumu } from './sirali';

/** 0 rezervasyon sahibi, 1 rakip. */
export type Taraf = 0 | 1;
export type Format = 'kisa' | 'dokuz' | 'tek-set' | 'uc-set' | 'serbest';

export const FORMATLAR: { deger: Format; ad: string; not: string }[] = [
  { deger: 'dokuz', ad: "9'luk set", not: "9 oyuna 2 farkla ulaşan kazanır. 8-8'de tie-break oynanır." },
  { deger: 'kisa', ad: 'Kısa set', not: "4 oyuna 2 farkla ulaşan kazanır. 4-4'te tie-break oynanır." },
  { deger: 'tek-set', ad: 'Tek set', not: "6 oyuna 2 farkla ulaşan kazanır. 6-6'da tie-break oynanır." },
  { deger: 'uc-set', ad: '2 set', not: 'İki set kazanan maçı kazanır. Setlerde 1-1 eşitlikte üçüncü set oynanır.' },
  { deger: 'serbest', ad: 'Serbest', not: 'Oyunlar siz maçı bitirene kadar sayılır.' },
];
export const formatAdi = (f: Format) => FORMATLAR.find((x) => x.deger === f)!.ad;

/** hedef: seti kazandıran oyun; esit: tie-break oynanan eşitlik; set: maçı kazandıran set. */
export const KURAL: Record<Format, { hedef: number; esit: number; set: number }> = {
  kisa: { hedef: 4, esit: 4, set: 1 },
  dokuz: { hedef: 9, esit: 8, set: 1 },
  'tek-set': { hedef: 6, esit: 6, set: 1 },
  'uc-set': { hedef: 6, esit: 6, set: 2 },
  serbest: { hedef: Infinity, esit: Infinity, set: 1 },
};

type Cift = [number, number];
export type Skor = { setler: Cift[]; oyun: Cift; puan: [string, string]; tiebreak: boolean; servis: Taraf; kazanan: Taraf | null };

/** Skor saklanmaz, sayı dizisinden hesaplanır; böylece son sayıyı geri almak dizinin sonunu silmektir. */
export function skorHesapla(format: Format, ilkServis: Taraf, sayilar: string): Skor {
  const { hedef, esit, set } = KURAL[format];
  const setler: Cift[] = [];
  const alinan: Cift = [0, 0];
  let oyun: Cift = [0, 0];
  let puan: Cift = [0, 0];
  let oynanan = 0;
  let kazanan: Taraf | null = null;
  const esitlik = () => oyun[0] === esit && oyun[1] === esit;
  for (const c of sayilar) {
    if (kazanan !== null) break;
    const t: Taraf = c === '0' ? 0 : 1;
    const d = 1 - t;
    const tb = esitlik();
    puan[t] += 1;
    if (puan[t] < (tb ? 7 : 4) || puan[t] - puan[d] < 2) continue;
    oyun[t] += 1;
    oynanan += 1;
    puan = [0, 0];
    if (!tb && (oyun[t] < hedef || oyun[t] - oyun[d] < 2)) continue;
    setler.push(oyun);
    oyun = [0, 0];
    alinan[t] += 1;
    if (alinan[t] === set) kazanan = t;
  }
  const tiebreak = esitlik();
  // Tie-break'te ilk servisten sonra servis iki sayıda bir el değiştirir.
  const degisim = oynanan + (tiebreak ? Math.floor((puan[0] + puan[1] + 1) / 2) : 0);
  const yaz = (t: Taraf): string => {
    if (tiebreak) return String(puan[t]);
    if (puan[0] >= 3 && puan[1] >= 3) return puan[t] > puan[1 - t] ? 'Av.' : '40';
    return ['0', '15', '30', '40'][puan[t]];
  };
  return { setler, oyun, puan: [yaz(0), yaz(1)], tiebreak, servis: ((ilkServis + degisim) % 2) as Taraf, kazanan };
}

export type KritikSayi = 'mac' | 'set' | 'oyun';
/** Sıradaki sayıyı aldığında oyunu, seti ya da maçı kazanacak taraf. */
export function kritikSayi(format: Format, ilkServis: Taraf, sayilar: string): { taraf: Taraf; tur: KritikSayi } | null {
  const once = skorHesapla(format, ilkServis, sayilar);
  if (once.kazanan !== null) return null;
  for (const taraf of [0, 1] as const) {
    const sonra = skorHesapla(format, ilkServis, `${sayilar}${taraf}`);
    if (sonra.kazanan !== null) return { taraf, tur: 'mac' };
    if (sonra.setler.length > once.setler.length) return { taraf, tur: 'set' };
    if (sonra.oyun[taraf] > once.oyun[taraf]) return { taraf, tur: 'oyun' };
  }
  return null;
}
export const KRITIK_ADI: Record<KritikSayi, string> = { mac: 'Maç sayısı', set: 'Set sayısı', oyun: 'Oyun sayısı' };

/** Biten setler ve varsa oynanmakta olan set. */
export const acikSetler = ({ setler, oyun, kazanan }: Skor): [number, number][] => (kazanan === null && (oyun[0] + oyun[1] > 0 || setler.length === 0) ? [...setler, oyun] : setler);

/** "9-7" ya da "6-4, 3-2"; bitmeyen set de yazılır. */
export function skorYazisi(skor: Skor): string {
  return acikSetler(skor).map(([a, b]) => `${a}-${b}`).join(', ');
}

export type MacYeri = { tesisAd: string; kortAd: string; gun: Gun; saat: number };
export type Mac = {
  id: string;
  rezId: string;
  sahip: Kisi;
  rakip: string;
  /** Rakip katılanlardan seçildiyse maçı başlatanın yazdığı ad; seçim kaldırılınca geri gelir. */
  rakipYazilan?: string;
  /** Yalnızca sıralı maçta: oynayan iki kişi. Rezervasyon sahibi bunlardan biri olmayabilir. */
  taraflar?: [Kisi, Kisi];
  format: Format;
  ilkServis: Taraf;
  /** Her sayıyı kazanan taraf, oynanış sırasıyla: "0110…". */
  sayilar: string;
  bitirildi?: boolean;
  /** Biten maçın skoru düzeltilmek üzere yeniden açıldıysa açıldığı an; süreler buradan işler. */
  acildi?: number;
  /** Rakip olarak belirlenen katılımcının numarası ve sonuca yanıtı. */
  rakipTelefon?: string;
  sonuc?: 'onaylandi' | 'itiraz';
  kod: string;
  /** Skoru giren kişinin numarası; null ise maçı başlatan girer. */
  yetkili: string | null;
  /** Sıralı maçı başlatan oyuncu; rezervasyonun sahibi olmayabilir. */
  baslatan?: string;
  yer: MacYeri;
  /** Kort kullanımının sona erdiği an; rezervasyonsuz maçta başlangıçtan SERBEST_MS sonrası. */
  sureSonu: number;
  /** Yalnızca kort rezervasyonu olmadan başlatılan maçta: başladığı an. */
  basladi?: number;
  /** Skorun herkese açık gösterilmesine izin veren oyuncuların numaraları. */
  yayin?: string[];
};

export type MacDurumu = 'devam' | 'tamamlandi' | 'bitirildi';
export const UNUTULAN_MS = 3 * 3_600_000;
/** Rezervasyonsuz maçın kort süresi bilinmediği için onay ve kapanma süreleri bu varsayımla işler. */
export const SERBEST_MS = 3 * 3_600_000;
export const YER_YOK = 'Yer belirtilmedi';
/** Serbest maçta başlatıldığı an, rezervasyonlu maçta kortun saati. */
export const macSaati = (m: Pick<Mac, 'basladi' | 'yer'>) => (m.basladi === undefined ? saatYaz(m.yer.saat) : saatDakika(m.basladi));

const sureBasi = (m: Pick<Mac, 'sureSonu' | 'acildi'>) => Math.max(m.sureSonu, m.acildi ?? 0);

export function macDurumu(m: Pick<Mac, 'format' | 'ilkServis' | 'sayilar' | 'bitirildi' | 'sureSonu' | 'acildi'>, ms: number): MacDurumu {
  if (skorHesapla(m.format, m.ilkServis, m.sayilar).kazanan !== null) return 'tamamlandi';
  return m.bitirildi || ms >= sureBasi(m) + UNUTULAN_MS ? 'bitirildi' : 'devam';
}
export const MAC_DURUM_ADI: Record<MacDurumu, string> = { devam: 'Devam ediyor', tamamlandi: 'Tamamlandı', bitirildi: 'Sona erdi' };

/** Rakip, kort süresi bittikten sonra bu süre içinde yanıtlamazsa sonuç onaysız kalır. */
export const ONAY_SURESI_SAAT = 48;
export type SonucDurumu = 'bekliyor' | 'onaylandi' | 'itiraz' | 'onaysiz';

/** Devam eden ya da hiç sayı girilmemiş maçın onaylanacak sonucu yoktur. */
export function sonucDurumu(m: Parameters<typeof macDurumu>[0] & Pick<Mac, 'sonuc'>, ms: number): SonucDurumu | null {
  if (m.sayilar === '' || macDurumu(m, ms) === 'devam') return null;
  return m.sonuc ?? (ms < sureBasi(m) + ONAY_SURESI_SAAT * 3_600_000 ? 'bekliyor' : 'onaysiz');
}
export const SONUC_ADI: Record<SonucDurumu, string> = { bekliyor: 'Rakip onayı bekleniyor', onaylandi: 'Sonuç onaylandı', itiraz: 'Rakip sonuca itiraz etti', onaysiz: 'Onaysız sonuç' };
/** Sonuç, rakibin kendi ekranında ona hitaben yazılır. */
export const sonucAdi = (s: SonucDurumu, rakibi: boolean, onaylayanAd?: string | null) => {
  if (s !== 'bekliyor' && s !== 'itiraz') return SONUC_ADI[s];
  if (rakibi) return s === 'bekliyor' ? 'Onayınız bekleniyor' : 'Sonuca itiraz ettiniz';
  return !onaylayanAd ? SONUC_ADI[s] : s === 'bekliyor' ? `Onay bekleniyor: ${onaylayanAd}` : `Sonuca itiraz eden: ${onaylayanAd}`;
};

/** Kişiye gösterilen maç; başkalarının numarası bulunmaz. Kod ve katılanlar yalnızca maçı başlatana gider. */
export type MacGorunumu = Pick<Mac, 'id' | 'format' | 'ilkServis' | 'sayilar' | 'bitirildi' | 'acildi' | 'sonuc' | 'yer' | 'sureSonu' | 'basladi'> & {
  /** Görüntüleyen kişi maçın oyuncusu mu; değilse maçı yalnızca izler. */
  oyuncu: boolean;
  /** Görüntüleyen kişi rakip olarak belirlenmiş mi. */
  rakibi: boolean;
  rakipBelirli: boolean;
  /** Sıralı maçta rezervasyonun kimliği, diğerlerinde null. */
  sirali: string | null;
  /** Sıralı maçta sonucu onaylayacak, yani maçı kaybeden oyuncu. */
  onaylayanAd: string | null;
  oyuncular: [string, string];
  sahibi: boolean;
  /** Skoru bu kişi mi giriyor. */
  giriyor: boolean;
  girenAd: string;
  /** Maçta oynamayan kişide null. */
  yayin: { ben: boolean; diger: boolean } | null;
  yonetim: { kod: string; katilanlar: { no: number; ad: string }[]; girenNo: number | null; rakipNo: number | null } | null;
};
export type MacAyari = { rakip: string; format: Format; ilkServis: Taraf };

export interface MacServisi {
  baslat(kisi: Kisi, rezId: string, ayar: MacAyari): Promise<string>;
  /** Kort rezervasyonu olmadan, uygulamada kayıtlı olmayan bir yerde de maç başlatır. */
  serbestBaslat(kisi: Kisi, ayar: MacAyari & { yer: string }): Promise<string>;
  katil(kisi: Kisi, kod: string): Promise<string>;
  mac(telefon: string, id: string): Promise<MacGorunumu | null>;
  /** Kişinin başlattığı ve katıldığı maçlar, yeniden eskiye. */
  maclar(telefon: string): Promise<MacGorunumu[]>;
  rezervasyonMaci(telefon: string, rezId: string): Promise<MacGorunumu | null>;
  /** Bir sayı ekler ya da son sayıyı siler; skor bu arada değişmişse işlenmez. */
  skorYaz(telefon: string, id: string, onceki: string, yeni: string): Promise<void>;
  /** null, yetkiyi maçı başlatana döndürür. */
  yetkiVer(telefon: string, id: string, katilanNo: number | null): Promise<void>;
  /** Sonucu onaylayacak katılımcı; null, seçimi kaldırır. */
  rakipBelirle(telefon: string, id: string, katilanNo: number | null): Promise<void>;
  /** Yalnızca rakip yanıtlar; itiraz sonradan onaya çevrilebilir. */
  sonucYanitla(telefon: string, id: string, gorulen: string, yanit: 'onaylandi' | 'itiraz'): Promise<void>;
  bitir(telefon: string, id: string): Promise<void>;
  /** Oyuncu, skorun web sitesinde ve uygulamada yayınlanmasına izin verir veya iznini geri alır; maç bittikten sonra da değiştirilebilir. */
  yayinla(telefon: string, id: string, acik: boolean): Promise<void>;
  /** Onaylanmamış sonucu düzeltmek için maçı yeniden açar; tamamlanan maçın son sayısı da geri alınır. */
  yenidenAc(telefon: string, id: string): Promise<void>;
  /** Sıralamayı kurar ya da değiştirir; oynanmış maçlar korunur. */
  siraliKaydet(telefon: string, rezId: string, ayar: SiraliAyar): Promise<void>;
  /** Sıralama kurulmadıysa ya da kişi rezervasyonda yer almıyorsa null. */
  sirali(telefon: string, rezId: string): Promise<SiraliGorunumu | null>;
  /** gorulen: ekranda gösterilen eşleşme; bu arada değiştiyse maç başlamaz. */
  siradakiniBaslat(telefon: string, rezId: string, gorulen: [string, string], ilkServis: Taraf): Promise<string>;
}

/** Maç, kort kullanım süresi içinde başlatılır. */
export const macBaslatilabilir = (r: Kayit, ms: number) =>
  !r.ders && r.kayit === 'onayli' && ms >= baslangicMs(r.gun, r.saat) && ms < baslangicMs(r.gun, bitisi(r));

export const SURE_UYARISI_MS = 10 * 60_000;
