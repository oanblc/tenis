import { baslangicMs, durumu, type Kayit, type Kisi, type Rezervasyon } from '@/rezervasyon/kurallar';
import { trSimdi } from '@/tesis/saat';
import type { Gun } from '@/tesis/tipler';

import type { Izin } from './izinler';
import type { HaftaSaatleri } from './saatler';

export type Odeme = 'Nakit' | 'Kart' | 'Havale';
export const ODEMELER: Odeme[] = ['Nakit', 'Kart', 'Havale'];

export type Paket = {
  id: string;
  telefon: string;
  ad: string;
  tesisId: string;
  tesisAd: string;
  ders: number;
  fiyat: number;
  antrenorId: string;
  antrenorAd: string;
  /** iptal: tanımlanmış paket sonlandırıldı, kalan ders hakları geçersizdir. */
  kayit: 'talep' | 'aktif' | 'reddedildi' | 'geri-cekildi' | 'iptal';
  /** Son kullanım günü (dahil); paket tanımlanana kadar null. */
  sonGun: Gun | null;
  /** Tesisin paketi tanımladığı gün; talepte ve bu bilgi eklenmeden önceki paketlerde bulunmaz. */
  satis?: Gun;
  /** null: tesiste ödenecek. */
  odeme: Odeme | null;
  uzatma?: 'istendi' | 'reddedildi';
};

export type PaketDurumu = Paket['kayit'] | 'suresi-doldu' | 'tamamlandi';
/** kalan = henüz düşmemiş, ayrilan = tarihi alınmış, bos = tarih alınabilir. */
export type Sayim = { kullanilan: number; ayrilan: number; kalan: number; bos: number };
export type PaketOzeti = { paket: Paket; sayim: Sayim };
export type PaketAyrintisi = PaketOzeti & { dersler: Rezervasyon[] };
export type DersSaati = { saat: number; kortId: string; kortAd: string };
export type PaketSecimi = { tesisId: string; ders: number; antrenorId: string };

export interface DersServisi {
  paketler(telefon: string): Promise<PaketOzeti[]>;
  paket(telefon: string, id: string): Promise<PaketAyrintisi | null>;
  talepEt(kisi: Kisi, secim: PaketSecimi): Promise<Paket>;
  talebiGeriCek(telefon: string, id: string): Promise<void>;
  /** Antrenörün ve en az bir kortun birlikte uygun olduğu saatler. */
  uygunSaatler(telefon: string, paketId: string, gun: Gun): Promise<DersSaati[]>;
  dersAyir(telefon: string, paketId: string, gun: Gun, saat: number): Promise<Rezervasyon>;
  uzatmaIste(telefon: string, id: string): Promise<void>;
  /** Antrenörün öğrenciyle paylaştığı not; paylaşılmadıysa null. */
  antrenorNotu(telefon: string, dersId: string): Promise<string | null>;
}

export const NOT_SINIRI = 500;
/** Not, paylaşılmadıkça yalnızca antrenöre görünür. */
export type AntrenorNotu = { metin: string; paylasildi: boolean };
/** Saklanan not; paylaşılmamış not, antrenörün numarası veya dersin antrenörü değişse de yalnızca yazana gösterilir. */
export type KayitliNot = AntrenorNotu & { yazan?: string };
export type AntrenorDersi = Kayit & { not: AntrenorNotu | null };
export type AntrenorDersAyrintisi = { ders: AntrenorDersi; paket: { ders: number; kalan: number } | null; /** Aynı öğrencinin daha önceki dersleri, yeniden eskiye. */ onceki: AntrenorDersi[] };
/** Kişinin antrenör olarak tanımlı olduğu tesis. */
export type Hocalik = { tesisId: string; tesisAd: string; antrenorId: string };

export interface AntrenorServisi {
  tesisler(telefon: string): Promise<Hocalik[]>;
  /** Tüm tesislerdeki dersler, eskiden yeniye. */
  program(telefon: string): Promise<AntrenorDersi[]>;
  ders(telefon: string, id: string): Promise<AntrenorDersAyrintisi | null>;
  katilim(telefon: string, id: string, katilim: 'geldi' | 'gelmedi'): Promise<void>;
  /** Her tesis için ayrı çalışma saati; null, henüz belirtilmediğini gösterir. */
  saatler(telefon: string): Promise<{ yer: Hocalik; saatler: HaftaSaatleri | null }[]>;
  /** Daha önce ayrılmış dersler değişmez. */
  saatKaydet(telefon: string, tesisId: string, saatler: HaftaSaatleri): Promise<void>;
  /** Bugün ve sonrasındaki izinler, tarih sırasıyla; kişinin tüm tesislerinde geçerlidir. */
  izinler(telefon: string): Promise<Izin[]>;
  /** Daha önce ayrılmış dersler iptal edilmez. */
  izinEkle(telefon: string, izin: Izin): Promise<void>;
  izinKaldir(telefon: string, bas: Gun): Promise<void>;
  /** Boş metin notu siler. */
  notKaydet(telefon: string, id: string, not: AntrenorNotu): Promise<void>;
}

/** Ders kimlikleri. */
export type AktarmaPlani = { aktarilan: string[]; iptal: string[] };

export interface DersPaneli {
  paketler(tesisId: string): Promise<PaketOzeti[]>;
  paket(tesisId: string, id: string): Promise<PaketAyrintisi | null>;
  tanimla(tesisId: string, id: string, antrenorId: string, odeme: Odeme | null): Promise<void>;
  /** Müşteri uygulamadan talep etmeden, tesiste satılan paket. */
  dogrudanTanimla(kisi: Kisi, secim: PaketSecimi, odeme: Odeme | null): Promise<Paket>;
  reddet(tesisId: string, id: string): Promise<void>;
  odemeAl(tesisId: string, id: string, odeme: Odeme): Promise<void>;
  uzat(tesisId: string, id: string, gun: number): Promise<void>;
  uzatmayiReddet(tesisId: string, id: string): Promise<void>;
  /** Başlamamış derslerin, yeni antrenörün uygunluğuna göre ne olacağı; hiçbir şeyi değiştirmez. */
  aktarmaPlani(tesisId: string, id: string, antrenorId: string): Promise<AktarmaPlani>;
  /** Paketi yeni antrenöre geçirir; antrenörün uygun olmadığı dersler iptal edilir ve hakkı pakete döner. */
  antrenorDegistir(tesisId: string, id: string, antrenorId: string, plan: AktarmaPlani): Promise<void>;
  /** Kalan ders hakları geçersiz olur, başlamamış dersler iptal edilir. */
  iptal(tesisId: string, id: string): Promise<void>;
  /** Başlamış ama katılımı işlenmemiş dersler. */
  isaretlenecek(tesisId: string): Promise<Rezervasyon[]>;
  katilim(tesisId: string, dersId: string, katilim: 'geldi' | 'gelmedi'): Promise<void>;
  iade(tesisId: string, dersId: string): Promise<void>;
}

/** Ders paketten düştü mü: katılım işlendi ya da geç iptal edildi ve geri verilmedi. */
export const dersDustu = (r: Kayit) => Boolean(r.ders && !r.ders.iade && (r.ders.katilim || r.ders.gecIptal));

/** Başlamış ve iptal edilmemiş dersin katılımı işlenir. */
export const katilimBekler = (r: Kayit, ms: number) => Boolean(r.ders && !r.ders.katilim && r.kayit === 'onayli' && ms >= baslangicMs(r.gun, r.saat));

/** Sayaç saklanmaz, derslerden hesaplanır; böylece iki kez düşme ya da eksik düşme olamaz. */
export function say(p: Paket, dersler: Rezervasyon[]): Sayim {
  const kendi = dersler.filter((r) => r.ders?.paketId === p.id);
  const kullanilan = kendi.filter(dersDustu).length;
  const ayrilan = kendi.filter((r) => r.kayit === 'onayli' && !r.ders?.katilim).length;
  const kalan = p.ders - kullanilan;
  return { kullanilan, ayrilan, kalan, bos: Math.max(0, kalan - ayrilan) };
}

export function paketDurumu({ paket, sayim }: PaketOzeti, ms: number): PaketDurumu {
  if (paket.kayit !== 'aktif') return paket.kayit;
  if (sayim.kalan === 0) return 'tamamlandi';
  return paket.sonGun !== null && trSimdi(ms).gun > paket.sonGun ? 'suresi-doldu' : 'aktif';
}

export const PAKET_DURUM_ADI: Record<PaketDurumu, string> = {
  talep: 'Tesis onayı bekleniyor',
  aktif: 'Kullanımda',
  reddedildi: 'Onaylanmadı',
  'geri-cekildi': 'Geri çekildi',
  iptal: 'İptal edildi',
  'suresi-doldu': 'Süresi doldu',
  tamamlandi: 'Tamamlandı',
};

/** Dersin paketteki karşılığı. */
export function dersNotu(r: Kayit, ms: number): string {
  const d = r.ders;
  if (!d) return '';
  if (d.iade) return 'Ders hakkı iade edildi';
  if (d.katilim === 'geldi') return 'Katılım sağlandı, 1 ders düşüldü';
  if (d.katilim === 'gelmedi') return 'Katılım sağlanmadı, 1 ders düşüldü';
  if (d.gecIptal) return 'Geç iptal edildi, 1 ders düşüldü';
  if (r.kayit === 'iptal') return r.iptalEden === 'tesis' ? 'Tesis iptal etti, ders düşülmedi' : 'İptal edildi, ders düşülmedi';
  return durumu(r, ms) === 'tamamlandi' || katilimBekler(r, ms) ? 'Katılım bilgisi bekleniyor' : 'Ders ayrıldı';
}
