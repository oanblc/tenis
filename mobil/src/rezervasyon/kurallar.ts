import { ilBul, ilMerkezi, uzaklikKm } from '@/konum/iller';
import { ilceBul } from '@/konum/ilceler';
import { adGecerli } from '@/giris/ad';
import { telefonGecerli, tesisTelefonuGecerli } from '@/giris/telefon';
import type { Izin } from '@/ders/izinler';
import type { HaftaSaatleri } from '@/ders/saatler';
import { gunEkle, onayGerekir, trSimdi, zamanYaz } from '@/tesis/saat';
import type { OzetDonemi, TesisOzeti } from '@/panel/ozet';
import type { AntrenorKaydi, Dogrulama, DoluSaatler, Gun, Tesis, TesisAyari, TesisBilgisi, YeniTesis, Zemin } from '@/tesis/tipler';

export type KayitDurumu = 'bekliyor' | 'onayli' | 'reddedildi' | 'iptal';
export type Durum = KayitDurumu | 'suresi-doldu' | 'tamamlandi';

/** Tesis ve ücret bilgisi kopyalanır; tesis sonradan ücreti değiştirse de rezervasyon değişmez. */
export type Rezervasyon = {
  id: string;
  /** Müşterinin numarası; telefonla alınan kayıtta boş olabilir. */
  telefon: string;
  ad: string;
  kaynak: 'uygulama' | 'telefon';
  tesisId: string;
  tesisAd: string;
  semt: string;
  kortId: string;
  kortAd: string;
  zemin: Zemin;
  kapali: boolean;
  gun: Gun;
  saat: number;
  /** Art arda ayrılan saat sayısı; bulunmuyorsa 1'dir. */
  sure?: number;
  /** Toplam ücret. */
  tutar: number;
  /** Her saatin ücreti; derslerde bulunmaz. */
  ucretler?: number[];
  kayit: KayitDurumu;
  /** Onay talebinin son yanıt zamanı; onay gerektirmeyenlerde null. */
  sonYanit: number | null;
  kod: string;
  iptalEden?: 'musteri' | 'tesis';
  /** Kort kapatıldığı için iptal edildiyse nedeni. */
  iptalNedeni?: KapatmaNedeni;
  /** Kort kapatıldığı için başka korta alındıysa. */
  tasima?: { eskiKortAd: string; neden: KapatmaNedeni };
  /** Oyun sürerken kort kapatıldığı için erken bitirildiyse. */
  kisaltma?: { eskiBitis: number; neden: KapatmaNedeni };
  /** Müşterinin iptal süresi; kural sonradan değişse de rezervasyon anındaki geçerli kalır. */
  iptalSaat?: number;
  /** Yalnızca derslerde bulunur. */
  ders?: Ders;
};

/** Kişisel ve ücret bilgisi içermeyen rezervasyon. */
export type Kayit = Omit<Rezervasyon, 'telefon' | 'kod' | 'tutar' | 'ucretler'>;

export type Ders = {
  paketId: string;
  antrenorId: string;
  antrenorAd: string;
  katilim?: 'geldi' | 'gelmedi';
  gecIptal?: boolean;
  /** Düşen ders tesis tarafından pakete geri verildi. */
  iade?: boolean;
};

export type KapatmaNedeni = 'yagmur' | 'bakim' | 'diger';
/** bas dahil, bit hariç. */
export type KapatmaIstegi = { tesisId: string; gun: Gun; bas: number; bit: number; kortIdler: string[]; neden: KapatmaNedeni };
export type Kapatma = KapatmaIstegi & { id: string; acildi?: boolean };
/** İsteğin henüz kapalı olmayan bölümleri; aynı kort ve saat iki kez kapatılmaz, açıldığında tek kayıt kalkar. */
export function kapatmaAraliklari({ bas, bit, kortIdler }: KapatmaIstegi, onceki: Kapatma[]): Pick<KapatmaIstegi, 'bas' | 'bit' | 'kortIdler'>[] {
  const sonuc: Pick<KapatmaIstegi, 'bas' | 'bit' | 'kortIdler'>[] = [];
  for (const kort of kortIdler) {
    const acik = (x: number) => !onceki.some((k) => k.kortIdler.includes(kort) && x >= k.bas && x < k.bit);
    for (let x = bas; x < bit; x++) {
      if (!acik(x)) continue;
      const ilk = x;
      while (x + 1 < bit && acik(x + 1)) x++;
      const ayni = sonuc.find((y) => y.bas === ilk && y.bit === x + 1);
      if (ayni) ayni.kortIdler.push(kort);
      else sonuc.push({ bas: ilk, bit: x + 1, kortIdler: [kort] });
    }
  }
  return sonuc;
}
/** Kapatmadan etkilenen kayıt; başlamışsa kapatma saatinde biter, başlamamışsa yeniKort null iken iptal edilir. */
export type PlanSatiri = { id: string; ad: string; saat: number; bit: number; kortAd: string; ders: boolean; kisalir: boolean; /** Turnuva maçı; kort bulunamazsa iptal olmaz, yeni saat bekler. */ turnuva?: true; yeniKort: { id: string; ad: string } | null };

export type SaatDisiKayit = { ad: string; kortAd: string; gun: Gun; saat: number; sure: number };

export const NEDEN_ADI: Record<KapatmaNedeni, string> = { yagmur: 'Yağmur', bakim: 'Bakım', diger: 'Diğer' };
export const NEDENIYLE: Record<KapatmaNedeni, string> = { yagmur: 'yağmur nedeniyle', bakim: 'bakım nedeniyle', diger: 'tesis kaynaklı bir nedenle' };

export type Secim = { tesisId: string; kortId: string; gun: Gun; saat: number; sure?: number; /** Oyuncunun gördüğü toplam ücret; tesis bu sırada ücreti değiştirdiyse kayıt oluşturulmaz. */ tutar?: number };
/** Kişinin aynı saatteki başka bir kaydı. */
export type Cakisma = { ad: string; yer: string; saat: number; sure: number };

/** Tek istekte art arda kiralanabilecek en fazla saat. */
export const EN_COK_SURE = 3;
export const suresi = (r: { sure?: number }) => r.sure ?? 1;
/** Son saatin bitişi. */
export const bitisi = (r: { saat: number; sure?: number }) => r.saat + suresi(r);
export const saatleri = (r: { saat: number; sure?: number }) => Array.from({ length: suresi(r) }, (_, i) => r.saat + i);
const sureGecerli = (sure: number) => Number.isInteger(sure) && sure >= 1 && sure <= EN_COK_SURE;
/** İstenen saatlerin tamamı bu listede mi. */
export const aralikUygun = (s: { saat: number; sure?: number }, bos: number[]) => sureGecerli(suresi(s)) && saatleri(s).every((x) => bos.includes(x));

export type SaatAraligi = { saat: number; sure: number };
/** Bitişik saat seçimi uzatır, uçtaki saat seçimden çıkar, diğer saatler yeni seçim başlatır. */
export function saatSec(s: SaatAraligi | null, x: number, enCok = EN_COK_SURE): SaatAraligi | null {
  if (!s) return { saat: x, sure: 1 };
  const son = s.saat + s.sure - 1;
  if (s.sure === 1 && x === son) return null;
  if (s.sure > 1 && x === s.saat) return { saat: x + 1, sure: s.sure - 1 };
  if (x === son) return { ...s, sure: s.sure - 1 };
  if (s.sure < enCok && x === son + 1) return { ...s, sure: s.sure + 1 };
  if (s.sure < enCok && x === s.saat - 1) return { saat: x, sure: s.sure + 1 };
  return { saat: x, sure: 1 };
}

export type Kisi = { telefon: string; ad: string };

export class RezervasyonHatasi extends Error {
  constructor(readonly tur: 'dolu' | 'sinir' | 'degistirilemez' | 'gecersiz' | 'plan-degisti' | 'ucret-degisti', mesaj: string) {
    super(mesaj);
  }
}

export interface RezervasyonServisi {
  olustur(kisi: Kisi, secim: Secim): Promise<Rezervasyon>;
  listele(telefon: string): Promise<Rezervasyon[]>;
  getir(telefon: string, id: string): Promise<Rezervasyon | null>;
  iptal(telefon: string, id: string): Promise<Rezervasyon>;
  /** Kişinin bu saatlerle çakışan rezervasyonu, dersi, davetli olduğu rezervasyon ve turnuva maçı; tesis fark etmez. */
  cakisanlar(telefon: string, secim: Pick<Secim, 'gun' | 'saat' | 'sure'>): Promise<Cakisma[]>;
}

/** Takvimde görünen kayıt; id'si null olanlar örnek doluluktan üretilir. */
export type TakvimKaydi = { id: string | null; kortId: string; saat: number; ad: string; durum: Durum; kaynak: Rezervasyon['kaynak']; ders?: boolean; tasindi?: boolean; /** Turnuva maçının kimliği. */ turnuvaMac?: string };

/** Tesis yetkilisinin yapabildikleri. */
export interface PanelServisi {
  takvim(tesisId: string, gun: Gun): Promise<TakvimKaydi[]>;
  /** Doluluk ve ücret toplamları; kişisel bilgi içermez. */
  ozet(tesisId: string, donem: OzetDonemi): Promise<TesisOzeti>;
  talepler(tesisId: string): Promise<Rezervasyon[]>;
  getir(tesisId: string, id: string): Promise<Rezervasyon | null>;
  yanitla(tesisId: string, id: string, yanit: 'onayli' | 'reddedildi'): Promise<void>;
  kaydet(kisi: Kisi, secim: Secim): Promise<Rezervasyon>;
  iptal(tesisId: string, id: string): Promise<void>;
  /** Yalnızca verilen alanlar değişir. */
  ayarKaydet(tesisId: string, ayar: Partial<Omit<TesisAyari, 'antrenorler'>>): Promise<void>;
  bilgiKaydet(tesisId: string, bilgi: TesisBilgisi): Promise<void>;
  /** Yeni tesis, ekleyen kişinin yönetimine verilir. */
  tesisEkle(kisi: Kisi, tesis: YeniTesis): Promise<string>;
  /** Örnek ve eski tesisler onaylı sayılır. */
  dogrulama(tesisId: string): Promise<Dogrulama>;
  /** Düzeltilen tesisi yeniden incelemeye gönderir. */
  incelemeyeGonder(tesisId: string): Promise<void>;
  antrenorler(tesisId: string): Promise<(AntrenorKaydi & { saatler: HaftaSaatleri | null; izinler: Izin[] })[]>;
  /** id verilmezse yeni antrenör eklenir. */
  antrenorKaydet(tesisId: string, antrenor: Omit<AntrenorKaydi, 'id'> & { id?: string }): Promise<void>;
  antrenorCikar(tesisId: string, id: string): Promise<void>;
  kapatmalar(tesisId: string, gun: Gun): Promise<Kapatma[]>;
  /** Kapatmanın mevcut kayıtlara etkisi; hiçbir şeyi değiştirmez. */
  kapatmaPlani(istek: KapatmaIstegi): Promise<PlanSatiri[]>;
  /** Şu anki çalışma saatleri içinde olup verilen saatlerin dışında kalacak yaklaşan kayıtlar, zaman sırasıyla. */
  saatDisi(tesisId: string, acilis: number, kapanis: number): Promise<SaatDisiKayit[]>;
  /** Plan, yetkilinin gördüğünden farklıysa uygulanmaz. */
  kapat(istek: KapatmaIstegi, plan: PlanSatiri[]): Promise<void>;
  kortAc(tesisId: string, kapatmaId: string): Promise<void>;
}

export const baslangicMs = (gun: Gun, saat: number) => Date.parse(`${gun}T00:00:00+03:00`) + saat * 3_600_000;

type YanitKurali = Pick<Tesis, 'acilis' | 'kapanis' | 'yanitDakika'>;

/** Yanıt süresi yalnızca tesisin açık olduğu saatlerde işler. */
function sureninSonu(t: YanitKurali, ms: number, sure = t.yanitDakika * 60_000): number {
  let kalan = sure;
  for (let g = trSimdi(ms).gun; ; g = gunEkle(g, 1)) {
    const bas = Math.max(ms, baslangicMs(g, t.acilis));
    const acikSure = Math.max(0, baslangicMs(g, t.kapanis) - bas);
    if (acikSure >= kalan) return bas + kalan;
    kalan -= acikSure;
  }
}

/** Yanıt süresi rezervasyonun başlangıcını geçemez. */
export const sonYanitMs = (t: YanitKurali, gun: Gun, saat: number, ms: number) => Math.min(sureninSonu(t, ms), baslangicMs(gun, saat));

/** Yanıt süresinin yarısının dolduğu an; tesisin kapalı olduğu saatler sayılmaz. */
export function yanitYarisi(t: YanitKurali, sonYanit: number, ms: number): number {
  let acikSure = 0;
  for (let g = trSimdi(ms).gun; baslangicMs(g, t.acilis) < sonYanit; g = gunEkle(g, 1)) {
    acikSure += Math.max(0, Math.min(sonYanit, baslangicMs(g, t.kapanis)) - Math.max(ms, baslangicMs(g, t.acilis)));
  }
  return sureninSonu(t, ms, acikSure / 2);
}

/** O günün açılışından önce gelen ve açılıştan sonra yanıt süresi tamamlanmadan başlayacak talep. */
export const yanitYetismez = (t: YanitKurali, gun: Gun, saat: number, ms: number) =>
  ms < baslangicMs(gun, t.acilis) && sureninSonu(t, ms) > baslangicMs(gun, saat);

/** Rezervasyon şu anda oluşturulursa tesisin onayını bekler mi; saatlerden biri onay gerektiriyorsa tamamı bekler. */
export const onayBekler = (t: Tesis, gun: Gun, saat: number, ms: number, sure = 1) =>
  onayGerekir(t, saat + sure - 1) && !(t.yetismeyen === 'onayla' && yanitYetismez(t, gun, saat, ms));

/** Talep göndermeden önce oyuncuya gösterilen yanıt bilgisi. */
export function yanitBilgisi(t: Tesis, gun: Gun, saat: number, ms: number): string {
  const simdi = trSimdi(ms).saat;
  const kapali = simdi < t.acilis || simdi >= t.kapanis;
  return `${kapali ? 'Tesis şu anda kapalıdır. ' : ''}Yanıt için son zaman: ${zamanYaz(sonYanitMs(t, gun, saat, ms), ms)}.`;
}

/** Süreye bağlı durumlar saklanmaz, her okumada hesaplanır. */
export function durumu(r: Kayit, ms: number): Durum {
  if (r.kayit === 'bekliyor' && r.sonYanit !== null && ms >= r.sonYanit) return 'suresi-doldu';
  if (r.kayit === 'onayli' && ms >= baslangicMs(r.gun, bitisi(r))) return 'tamamlandi';
  return r.kayit;
}

export function acik(r: Kayit, ms: number): boolean {
  const d = durumu(r, ms);
  return d === 'bekliyor' || d === 'onayli';
}

export const iptalEdilebilir = (r: Rezervasyon, ms: number) => acik(r, ms) && ms < baslangicMs(r.gun, r.saat);

/** Müşteri iptal ederse ne olur: serbest, dersi düşürerek ya da hiç edemez. */
export function musteriIptali(r: Rezervasyon, ms: number): 'serbest' | 'ders-duser' | 'kapali' {
  if (!iptalEdilebilir(r, ms)) return 'kapali';
  // Kortu tesis değiştirdiyse müşteri süreye bakılmadan vazgeçebilir.
  if (r.kayit === 'bekliyor' || r.tasima || ms <= baslangicMs(r.gun, r.saat) - (r.iptalSaat ?? 0) * 3_600_000) return 'serbest';
  return r.ders ? 'ders-duser' : 'kapali';
}

/** Kişinin uygulamadan o gün için ayırdığı kort saati; iptal edilen ve onaylanmayanlar sayılmaz. */
export const ayrilanSaat = (kisininkiler: Rezervasyon[], tesisId: string, gun: Gun, ms: number) =>
  kisininkiler
    .filter((r) => r.tesisId === tesisId && r.gun === gun && r.kaynak === 'uygulama' && !r.ders && (acik(r, ms) || durumu(r, ms) === 'tamamlandi'))
    .reduce((n, r) => n + suresi(r), 0);

/** Kaydedilemeyecek ayarın nedeni; sorun yoksa null. */
/** Oyuncu, derse gelemeyeceğini en az bu kadar saat önce bildirir; tesis daha kısa bir süre seçemez. */
export const EN_AZ_DERS_IPTAL = 6;

export function ayarHatasi(a: TesisAyari): string | null {
  if (a.acilis >= a.kapanis) return 'Kapanış saati açılış saatinden sonra olmalıdır.';
  if (a.aksam < a.acilis || a.aksam > a.kapanis) return 'Akşam tarifesi çalışma saatleri içinde başlamalıdır.';
  if (!sureGecerli(a.enAzSure)) return `En az kiralama süresi 1 ile ${EN_COK_SURE} saat arasında olmalıdır.`;
  if (!Number.isInteger(a.gunlukSinir) || a.gunlukSinir < a.enAzSure) return 'Günlük saat sınırı, en az kiralama süresinden kısa olamaz.';
  if (a.dersIptalSaat < EN_AZ_DERS_IPTAL) return `Ders iptal süresi en az ${EN_AZ_DERS_IPTAL} saat olmalıdır.`;
  const ucret = (n: number) => Number.isInteger(n) && n > 0 && n <= 1_000_000;
  if (a.kortlar.length === 0) return 'Tesiste en az bir kort bulunmalıdır.';
  if (a.kortlar.some((k) => k.ad.trim().length < 2)) return 'Her kort için ad belirtilmelidir.';
  if (new Set(a.kortlar.map((k) => k.ad.trim().toLocaleLowerCase('tr'))).size < a.kortlar.length) return 'Aynı ada sahip birden fazla kort tanımlanamaz.';
  if (!a.kortlar.every((k) => ucret(k.gunduzFiyat) && ucret(k.aksamFiyat))) return 'Her kort için gündüz ve akşam ücreti sıfırdan büyük bir tutar olmalıdır.';
  if (!a.paketler.every((p) => ucret(p.fiyat) && Number.isInteger(p.ders) && p.ders > 0 && p.ders <= 100)) return 'Her paket için ders sayısı ve ücret belirtilmelidir.';
  if (new Set(a.paketler.map((p) => p.ders)).size < a.paketler.length) return 'Aynı ders sayısına sahip birden fazla paket tanımlanamaz.';
  if (a.paketler.length > 0 && a.antrenorler.length === 0) return 'Ders paketi sunabilmek için en az bir antrenör tanımlanmalıdır.';
  return null;
}

export function bilgiHatasi(b: TesisBilgisi): string | null {
  if (b.ad.trim().length < 3) return 'Tesis adı en az 3 karakter olmalıdır.';
  if (b.sehir.trim().length < 2 || b.semt.trim().length < 2) return 'İl ve ilçe seçilmelidir.';
  if (!ilBul(b.sehir)) return 'Lütfen geçerli bir il seçiniz.';
  if (!ilceBul(b.sehir, b.semt)) return 'Lütfen ilçenizi listeden seçiniz.';
  const merkez = ilMerkezi(ilBul(b.sehir)!);
  if (b.nokta && merkez && !(uzaklikKm(b.nokta, merkez) < 250)) return 'Haritada belirlediğiniz yer, seçtiğiniz ilde görünmemektedir.';
  if (b.adres.trim().length < 10) return 'Açık adres belirtilmelidir.';
  if (b.iletisimAd?.trim() && b.iletisimAd.trim().length < 3) return 'Yetkili adı en az 3 karakter olmalıdır.';
  if (b.iletisimTelefon && !tesisTelefonuGecerli(b.iletisimTelefon)) return 'İletişim telefonu alan koduyla birlikte, geçerli bir numara olmalıdır.';
  return null;
}

export function antrenorHatasi(liste: Omit<AntrenorKaydi, 'id'>[]): string | null {
  if (!liste.every((a) => adGecerli(a.ad))) return 'Antrenörün adı ve soyadı birlikte belirtilmelidir.';
  if (!liste.every((a) => telefonGecerli(a.telefon))) return 'Antrenör için geçerli bir cep telefonu numarası girilmelidir.';
  if (new Set(liste.map((a) => a.telefon)).size < liste.length) return 'Bu cep telefonu numarası başka bir antrenöre tanımlıdır.';
  return null;
}

/** Saat bitmediyse ve tesis açıksa tesis yetkilisi kayıt açabilir. */
export const kayitAcilabilir = (t: Tesis, gun: Gun, saat: number, ms: number) =>
  saat >= t.acilis && saat < t.kapanis && ms < baslangicMs(gun, saat + 1);

/** Tesisin kayıt açabileceği boş saatler. */
export const kayitSaatleri = (t: Tesis, kortId: string, gun: Gun, dolu: DoluSaatler, ms: number) =>
  Array.from({ length: t.kapanis - t.acilis }, (_, i) => t.acilis + i).filter((x) => kayitAcilabilir(t, gun, x, ms) && !dolu[kortId]?.includes(x));

export function ayir<T extends Kayit>(liste: T[], ms: number) {
  const sirala = (yon: 1 | -1) => (a: T, b: T) => yon * (baslangicMs(a.gun, a.saat) - baslangicMs(b.gun, b.saat));
  return {
    yaklasan: liste.filter((r) => acik(r, ms)).sort(sirala(1)),
    gecmis: liste.filter((r) => !acik(r, ms)).sort(sirala(-1)),
  };
}

export const DURUM_ADI: Record<Durum, string> = {
  bekliyor: 'Onay bekleniyor',
  onayli: 'Onaylandı',
  reddedildi: 'Onaylanmadı',
  iptal: 'İptal edildi',
  'suresi-doldu': 'Süresi doldu',
  tamamlandi: 'Tamamlandı',
};

export function kalanSure(ms: number): string {
  const sn = Math.max(0, Math.ceil(ms / 1000));
  if (sn >= 3600) {
    const dk = Math.ceil(sn / 60);
    return `${Math.floor(dk / 60)} sa${dk % 60 ? ` ${dk % 60} dk` : ''}`;
  }
  return `${String(Math.floor(sn / 60)).padStart(2, '0')}:${String(sn % 60).padStart(2, '0')}`;
}
