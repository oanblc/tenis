import { ilBul } from '@/konum/iller';
import { baslangicMs, type Secim } from '@/rezervasyon/kurallar';
import type { Gun, Zemin } from '@/tesis/tipler';

import type { PaylasilabilirDerece, PaylasilabilirMac, PaylasilanMac, TurnuvaDerecesi } from './paylasim';

export type Seviye = 1 | 2 | 3 | 4 | 5;
export const SEVIYELER: { deger: Seviye; ad: string; not: string }[] = [
  { deger: 1, ad: 'Başlangıç', not: 'Temel vuruşları ve kuralları öğreniyorum' },
  { deger: 2, ad: 'Gelişen', not: 'Sayı oynayabiliyorum' },
  { deger: 3, ad: 'Orta', not: 'Düzenli olarak maç yapıyorum' },
  { deger: 4, ad: 'İleri', not: 'Turnuva düzeyinde oynuyorum' },
  { deger: 5, ad: 'Lisanslı', not: 'Lisanslıyım veya lisanslı oynadım' },
];
export const seviyeAdi = (s: Seviye) => SEVIYELER[s - 1].ad;

export type Vakit = 'ici-gunduz' | 'ici-aksam' | 'sonu-gunduz' | 'sonu-aksam';
export const VAKITLER: { deger: Vakit; ad: string }[] = [
  { deger: 'ici-gunduz', ad: 'Hafta içi gündüz' },
  { deger: 'ici-aksam', ad: 'Hafta içi akşam' },
  { deger: 'sonu-gunduz', ad: 'Hafta sonu gündüz' },
  { deger: 'sonu-aksam', ad: 'Hafta sonu akşam' },
];
const AKSAM_BASI = 18;
export function vakti(gun: Gun, saat: number): Vakit {
  const g = new Date(`${gun}T00:00:00Z`).getUTCDay();
  return `${g === 0 || g === 6 ? 'sonu' : 'ici'}-${saat >= AKSAM_BASI ? 'aksam' : 'gunduz'}`;
}
/** "Hafta içi akşam, hafta sonu gündüz" */
/** Dar ekranda satır yalnızca virgülden sonra bölünür. */
export const vakitYaz = (l: Vakit[]) => {
  if (VAKITLER.every((v) => l.includes(v.deger))) return 'Tüm zamanlar';
  const metin = VAKITLER.filter((v) => l.includes(v.deger)).map((v) => v.ad.toLocaleLowerCase('tr').replaceAll(' ', '\u00A0')).join(', ');
  return metin.charAt(0).toLocaleUpperCase('tr') + metin.slice(1);
};

export type ProfilBilgisi = {
  seviye: Seviye;
  /** Eski profillerde bulunmaz; bkz. profilIli. */
  sehir?: string;
  semtler: string[];
  vakitler: Vakit[];
  tanitim: string;
  /** Kapalıysa oyuncu listesinde yer almaz ve teklif gönderip alamaz. */
  gorunur: boolean;
};
/** Şikâyet incelemesinde verilen karar; kapalı profili yalnızca platform yönetimi açar. */
export type YonetimKarari = { tur: 'uyari' | 'kapali'; aciklama: string; zaman: number };
export type OyuncuProfili = ProfilBilgisi & { no: string; yonetim: YonetimKarari | null };
/** Uyarının oyuncu profilinde gösterilme süresi. */
export const UYARI_GUN = 30;
export const profilAcik = (p: { gorunur: boolean; yonetim?: YonetimKarari | null }) => p.gorunur && p.yonetim?.tur !== 'kapali';
export const EN_UZUN_TANITIM = 160;
export const EN_UZUN_MESAJ = 120;

/** İl bilgisi eklenmeden önceki bütün tesisler İstanbul'daydı. */
export const profilIli = (p: { sehir?: string }) => p.sehir ?? 'İstanbul';

export function profilHatasi(p: ProfilBilgisi): string | null {
  if (!SEVIYELER.some((s) => s.deger === p.seviye)) return 'Oyun seviyenizi seçiniz.';
  if (!ilBul(profilIli(p))) return 'Lütfen geçerli bir il adı giriniz.';
  if (p.semtler.length === 0) return 'Oynayabileceğiniz en az bir semt seçiniz.';
  if (p.vakitler.length === 0) return 'Uygun olduğunuz en az bir zaman seçiniz.';
  if (p.tanitim.trim().length > EN_UZUN_TANITIM) return `Tanıtım yazısı en fazla ${EN_UZUN_TANITIM} karakter olabilir.`;
  return null;
}

/** Diğer oyunculara gösterilen bilgi; telefon numarası bulunmaz, soyadın yalnızca ilk harfi yer alır. */
export type OyuncuKarti = Omit<OyuncuProfili, 'gorunur' | 'yonetim'> & { ad: string; /** Sonucu onaylanmış maçlar. */ mac: number };

/** "Ayşe Nur Yılmaz" -> "Ayşe Nur Y." */
export function kisaAd(ad: string): string {
  const k = ad.trim().split(/\s+/);
  return k.length < 2 ? ad : `${k.slice(0, -1).join(' ')} ${k.at(-1)![0].toLocaleUpperCase('tr')}.`;
}

export const yakinSeviye = (a: Seviye, b: Seviye) => Math.abs(a - b) <= 1;
export type OyuncuFiltresi = { yakin: boolean; semt: string | null };
const ortak = <T,>(a: T[], b: T[]) => a.filter((x) => b.includes(x)).length;

/** Seviyesi yakın, semti ve zamanı ortak olan oyuncular önce gelir. */
export function uygunOyuncular(liste: OyuncuKarti[], ben: ProfilBilgisi, f: OyuncuFiltresi): OyuncuKarti[] {
  const puan = (o: OyuncuKarti) => (ortak(o.semtler, ben.semtler) > 0 ? 4 : 0) + (ortak(o.vakitler, ben.vakitler) > 0 ? 3 : 0) - 2 * Math.abs(o.seviye - ben.seviye);
  return liste
    .filter((o) => (!f.yakin || yakinSeviye(o.seviye, ben.seviye)) && (!f.semt || o.semtler.includes(f.semt)))
    .sort((a, b) => puan(b) - puan(a) || a.ad.localeCompare(b.ad, 'tr'));
}

const SAAT_MS = 3_600_000;
/** Yanıt ve tesis onayı için zaman kalsın diye maç en erken bu kadar saat sonrasına teklif edilir. */
export const EN_ERKEN_SAAT = 3;
/** Teklif, maça bu kadar saat kala yanıtlanmadıysa sona erer. */
export const SON_YANIT_SAAT = 2;
export const YANIT_SURESI_SAAT = 24;
/** Aynı anda yanıt bekleyebilecek gönderilmiş teklif. */
export const EN_COK_TEKLIF = 3;
export const teklifSonu = (gun: Gun, saat: number, ms: number) => Math.min(ms + YANIT_SURESI_SAAT * SAAT_MS, baslangicMs(gun, saat) - SON_YANIT_SAAT * SAAT_MS);
export const teklifEdilebilir = (gun: Gun, saat: number, ms: number) => ms <= baslangicMs(gun, saat) - EN_ERKEN_SAAT * SAAT_MS;

export type Paylasim = 'ortak' | 'gonderen';
/** karsi: alan oyuncu başka bir saat önerdi. dolu: kabul edildiği sırada kort ayrılamadı. */
export type TeklifKaydi = 'bekliyor' | 'kabul' | 'ret' | 'karsi' | 'geri' | 'dolu';
export type TeklifDurumu = TeklifKaydi | 'suresi-doldu';
export const TEKLIF_DURUM_ADI: Record<TeklifDurumu, string> = { bekliyor: 'Yanıt bekleniyor', kabul: 'Kabul edildi', ret: 'Kabul edilmedi', karsi: 'Yeni saat önerildi', geri: 'Geri çekildi', dolu: 'Kort ayrılamadı', 'suresi-doldu': 'Süresi doldu' };
export const teklifDurumu = (t: { durum: TeklifKaydi; sonYanit: number }, ms: number): TeklifDurumu => (t.durum === 'bekliyor' && ms >= t.sonYanit ? 'suresi-doldu' : t.durum);

/** Kabul edilen teklif için kortun neden ayrılamadığı. */
export type DoluNedeni = 'dolu' | 'sinir' | 'ucret' | 'kural' | 'cakisma';
const GIDEN = 'Rakibiniz teklifi kabul etmiştir; ancak';
export const DOLU_METNI: Record<DoluNedeni, { gelen: string; giden: string; /** Gönderene giden bildirimdeki neden cümlesi. */ bildirim: string }> = {
  dolu: { gelen: 'Teklif edilen saat, siz kabul etmeden önce dolmuştur.', giden: `${GIDEN} seçilen saat bu sırada dolmuştur.`, bildirim: 'Seçilen saat bu sırada dolmuştur.' },
  sinir: { gelen: 'Rakibiniz bu tesisteki rezervasyon sınırına ulaşmıştır.', giden: `${GIDEN} bu tesisteki rezervasyon sınırınıza ulaştığınız için kort ayrılamamıştır.`, bildirim: 'Bu tesisteki rezervasyon sınırınıza ulaşmış bulunmaktasınız.' },
  ucret: { gelen: 'Tesis, teklif gönderildikten sonra ücretini değiştirmiştir.', giden: `${GIDEN} tesis bu sırada ücretini değiştirmiştir.`, bildirim: 'Tesis bu sırada ücretini değiştirmiştir.' },
  kural: { gelen: 'Tesisin rezervasyon koşulları, teklif gönderildikten sonra değişmiştir.', giden: `${GIDEN} tesisin rezervasyon koşulları bu sırada değişmiştir.`, bildirim: 'Tesisin rezervasyon koşulları bu sırada değişmiştir.' },
  cakisma: { gelen: 'Rakibinizin aynı saatte başka bir kaydı bulunmaktadır.', giden: `${GIDEN} aynı saatte başka bir kaydınız bulunduğu için kort ayrılmamıştır.`, bildirim: 'Aynı saatte başka bir kaydınız bulunmaktadır.' },
};

export type TeklifYeri = { tesisId: string; tesisAd: string; semt: string; kortId: string; kortAd: string; zemin: Zemin; kapali: boolean; gun: Gun; saat: number; sure: number; tutar: number };
/** Kişiye gösterilen teklif. Soyad yalnızca teklif kabul edildiğinde açık yazılır; telefon numarası hiç yer almaz. */
export type TeklifGorunumu = TeklifYeri & {
  id: string;
  gelen: boolean;
  rakip: { no: string; ad: string };
  paylasim: Paylasim;
  mesaj: string;
  durum: TeklifKaydi;
  /** Yalnızca durum 'dolu' iken; eski kayıtlarda bulunmaz. */
  doluNedeni?: DoluNedeni;
  sonYanit: number;
  /** Kabul edildiğinde oluşan rezervasyon. */
  rezId: string | null;
};
export type TeklifIstegi = { rakipNo: string; secim: Secim & { sure: number; tutar: number }; paylasim: Paylasim; mesaj: string };

/** Kişinin kendi payı; ücret tesiste ödenir. */
export const payi = (t: Pick<TeklifGorunumu, 'tutar' | 'paylasim' | 'gelen'>) => (t.paylasim === 'ortak' ? Math.ceil(t.tutar / 2) : t.gelen ? 0 : t.tutar);

export interface RakipServisi {
  profil(telefon: string): Promise<OyuncuProfili | null>;
  profilKaydet(kisi: { telefon: string; ad: string }, bilgi: ProfilBilgisi): Promise<void>;
  /** Kişinin kendisi, gizli profiller ve engellenenler listede yer almaz. */
  oyuncular(telefon: string): Promise<OyuncuKarti[]>;
  oyuncu(telefon: string, no: string): Promise<OyuncuKarti | null>;
  /** Oyuncunun profilinde paylaştığı maçlar; kişi kendi numarasıyla kendi profiline de bakabilir. */
  paylasilanMaclar(telefon: string, no: string): Promise<PaylasilanMac[]>;
  /** Kişinin oynadığı ve paylaşabileceği maçlar, oynanış sırasıyla. Oyuncu profili olmayan kişi de görür. */
  paylasilabilirMaclar(telefon: string): Promise<PaylasilabilirMac[]>;
  /** Bakan kişinin bu oyuncuyla onaylanmış maçları, bakan kişinin gözünden; başkası göremez. */
  aradakiMaclar(telefon: string, no: string): Promise<PaylasilanMac[]>;
  /** Oyuncunun profilinde paylaştığı turnuva dereceleri. */
  dereceler(telefon: string, no: string): Promise<TurnuvaDerecesi[]>;
  paylasilabilirDereceler(telefon: string): Promise<PaylasilabilirDerece[]>;
  /** Sonuç görselinde kullanılacak maçlar; profil gerekmez, kişinin oynamadığı maç dönmez. */
  sonucOzetleri(telefon: string, idler: string[]): Promise<PaylasilanMac[]>;
  /** Maç ve derece kimliklerini birlikte alır. Sonradan itiraz edilen maç profilde kendiliğinden gizlenir. */
  paylasimDegistir(telefon: string, degisiklik: { ekle?: string[]; cikar?: string[] }): Promise<void>;
  /** İki oyuncu birbirini görmez; aralarındaki bekleyen teklifler kapanır. */
  engelle(telefon: string, no: string): Promise<void>;
  engelKaldir(telefon: string, no: string): Promise<void>;
  engelliler(telefon: string): Promise<{ no: string; ad: string }[]>;
  teklifEt(kisi: { telefon: string; ad: string }, istek: TeklifIstegi): Promise<string>;
  /** Yeniden eskiye. */
  teklifler(telefon: string): Promise<TeklifGorunumu[]>;
  teklif(telefon: string, id: string): Promise<TeklifGorunumu | null>;
  geriCek(telefon: string, id: string): Promise<void>;
  /** Kabulde kort, teklifi gönderen adına ayrılır ve rakip rezervasyona eklenir. */
  yanitla(telefon: string, id: string, yanit: 'kabul' | 'ret'): Promise<void>;
}
