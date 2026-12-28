import { GUN_KISA, HAFTA, calisiyor, saatHatasi, type HaftaSaatleri } from '@/ders/saatler';
import { adGecerli } from '@/giris/ad';
import { telefonGecerli } from '@/giris/telefon';
import { FORMATLAR, type Format } from '@/mac/kurallar';
import type { Kisi } from '@/rezervasyon/kurallar';
import { gunEkle, gunParcala, tl, trSimdi } from '@/tesis/saat';
import type { Gun } from '@/tesis/tipler';

import type { HukmenNedeni, MacYeri, SetSkoru, TurnuvaMaci, Yan } from './maclar';

export type Kategori = { id: string; ad: string; /** Grup sayısı; kontenjanı ve eleme turlarını belirler. */ grup: number };
export type MacBicimi = Exclude<Format, 'serbest'>;

/** Tesisin belirlediği turnuva bilgileri. Elemeler, grup sayısı ile çıkan oyuncu sayısının çarpımıyla başlar. */
export type TurnuvaAyari = {
  ad: string;
  /** Bu günün sonuna kadar kayıt alınır. */
  sonKayit: Gun;
  bas: Gun;
  bit: Gun;
  kategoriler: Kategori[];
  grupKisi: number;
  /** Her gruptan elemelere kalan oyuncu. */
  cikan: number;
  grupBicimi: MacBicimi;
  elemeBicimi: MacBicimi;
  grupErteleme: number;
  /** Tüm eleme turları için toplam. */
  elemeErteleme: number;
  /** Erteleme talebi maça en az bu kadar saat kala iletilir. */
  ertelemeSaat: number;
  varisDakika: number;
  beklemeDakika: number;
  /** 0, ücretsiz demektir; ödeme tesiste yapılır. */
  ucret: number;
  ekKural: string;
  /** Program ve sonuçlar web sitesinde, oyuncu adları kısaltılarak yayınlanır. */
  webde?: boolean;
};
export type Turnuva = TurnuvaAyari & { id: string; tesisId: string; iptal?: boolean; /** Kura çekildikten sonra kayıt alınmaz; taslağı yalnızca tesis görür. */ program?: 'taslak' | 'yayinda'; /** Ek kuralların kayıtlar başladıktan sonraki son değişikliği. */ kuralDegisti?: number };

export const VARSAYILAN = {
  grupKisi: 4, cikan: 2, grupBicimi: 'dokuz', elemeBicimi: 'uc-set', grupErteleme: 1, elemeErteleme: 1, ertelemeSaat: 24, varisDakika: 10, beklemeDakika: 15, ucret: 0, ekKural: '', webde: true,
} as const satisfies Partial<TurnuvaAyari>;
export const HAZIR_KATEGORILER = ['Master', 'A', 'B', 'C'];
export const SECENEK = {
  grup: [1, 2, 4, 8], grupKisi: [3, 4, 5], cikan: [1, 2], erteleme: [0, 1, 2, 3], ertelemeSaat: [2, 6, 12, 24, 48], varisDakika: [0, 5, 10, 15, 20, 30], beklemeDakika: [0, 5, 10, 15, 20, 30],
};
export const EN_COK_GUN = 60;
export const EN_COK_KATEGORI = 8;
export const EK_KURAL_SINIRI = 450;

export const kontenjan = (t: Pick<TurnuvaAyari, 'grupKisi'>, k: Kategori) => k.grup * t.grupKisi;
export const grupAdi = (n: number) => `${n} grup`;

const TUR_ADI: Record<number, string> = { 16: 'son 16 turu', 8: 'çeyrek final', 4: 'yarı final', 2: 'final' };
/** Eleme turlarının sırasıyla adları. */
export function turlar(elemeKisi: number): string[] {
  return [16, 8, 4, 2].filter((n) => n <= elemeKisi).map((n) => TUR_ADI[n]);
}

/** Planlama için ayrılan süre; iki set alanın kazandığı maç daha uzun sürer. */
export const macSaati = (f: MacBicimi) => (f === 'uc-set' ? 2 : 1);
/** Kontenjanlar dolduğunda oynanacak maç sayısı ve gereken yaklaşık kort saati. */
export function ihtiyac(t: Pick<TurnuvaAyari, 'kategoriler' | 'grupKisi' | 'cikan' | 'grupBicimi' | 'elemeBicimi'>) {
  const grup = t.kategoriler.reduce((n, k) => n + (k.grup * t.grupKisi * (t.grupKisi - 1)) / 2, 0);
  const eleme = t.kategoriler.reduce((n, k) => n + k.grup * t.cikan - 1, 0);
  return { grup, eleme, saat: grup * macSaati(t.grupBicimi) + eleme * macSaati(t.elemeBicimi) };
}

export type TurnuvaDurumu = 'kayit' | 'hazirlik' | 'devam' | 'bitti' | 'iptal';
/** Maçlar verilirse, bitiş tarihi geçse de oynanmamış maçı kalan turnuva devam eder. */
export function turnuvaDurumu(t: Turnuva, ms: number, maclar: TurnuvaMaci[] = []): TurnuvaDurumu {
  const { gun } = trSimdi(ms);
  if (t.iptal) return 'iptal';
  if (gun <= t.sonKayit && !t.program) return 'kayit';
  if (gun < t.bas) return 'hazirlik';
  return gun <= t.bit || (t.program === 'yayinda' && !oynandi(t, maclar)) ? 'devam' : 'bitti';
}
/** Grup maçları bitip eleme tablosu kurulmamış kategori de tamamlanmamış sayılır. */
const oynandi = (t: Turnuva, maclar: TurnuvaMaci[]) =>
  maclar.every((m) => m.sonuc) && t.kategoriler.every((k) => { const l = maclar.filter((m) => m.kategoriId === k.id); return l.length === 0 || l.some((m) => m.tur > 0); });
/** Başlamış turnuva da iptal edilebilir ve uzatılabilir; bütün maçları oynanmış turnuva değiştirilemez. */
export const sonlandirilabilir = (t: Turnuva, ms: number, maclar: TurnuvaMaci[]) => !t.iptal && (t.program !== 'yayinda' || turnuvaDurumu(t, ms, maclar) !== 'bitti');
export const TURNUVA_DURUM_ADI: Record<TurnuvaDurumu, string> = { kayit: 'Kayıtlar açık', hazirlik: 'Kayıtlar kapandı', devam: 'Devam ediyor', bitti: 'Sona erdi', iptal: 'İptal edildi' };
/** Turnuva başlamadan kayıtlar ve bilgiler düzenlenebilir. */
export const baslamadi = (t: Turnuva, ms: number) => ['kayit', 'hazirlik'].includes(turnuvaDurumu(t, ms));
/** Kura çekilene kadar kayıtlar değiştirilebilir. */
export const kayitlarAcik = (t: Turnuva, ms: number) => !t.program && !['bitti', 'iptal'].includes(turnuvaDurumu(t, ms));
/** "A" gibi kısa kategori adları grup adlarıyla karışmasın. */
export const kategoriEtiketi = (ad: string) => (ad.length <= 2 ? `${ad} kategorisi` : ad);
export const tarihYaz = (t: Pick<TurnuvaAyari, 'bas' | 'bit'>) => (t.bas === t.bit ? gunParcala(t.bas).kisaTarih : `${gunParcala(t.bas).kisaTarih} - ${gunParcala(t.bit).kisaTarih}`);

/** Oyuncunun turnuva süresince oynayabileceği saatler: haftalık düzen ve uygun olmadığı tarihler. */
export type Musaitlik = { hafta: HaftaSaatleri; kapaliGunler: Gun[] };
export const musait = (m: Musaitlik, gun: Gun, saat: number) => !m.kapaliGunler.includes(gun) && calisiyor(m.hafta, gun, saat);
export const turnuvaGunleri = (t: Pick<TurnuvaAyari, 'bas' | 'bit'>): Gun[] => {
  const gunler: Gun[] = [];
  for (let g = t.bas; g <= t.bit && gunler.length <= EN_COK_GUN; g = gunEkle(g, 1)) gunler.push(g);
  return gunler;
};
export function musaitSaat(t: Pick<TurnuvaAyari, 'bas' | 'bit'>, m: Musaitlik): number {
  return turnuvaGunleri(t).reduce((n, g) => n + Array.from({ length: 24 }, (_, s) => s).filter((s) => musait(m, g, s)).length, 0);
}
export function musaitlikHatasi(t: TurnuvaAyari, m: Musaitlik): string | null {
  if (saatHatasi(m.hafta)) return saatHatasi(m.hafta);
  const enAz = t.grupKisi - 1;
  return musaitSaat(t, m) < enAz ? `Turnuva tarihlerinde en az ${enAz} uygun saat belirtilmelidir.` : null;
}
export function musaitlikOzeti(m: Musaitlik): [ad: string, deger: string][] {
  const saat = (n: number) => `${String(n).padStart(2, '0')}:00`;
  // Saatleri aynı olan ardışık günler tek satırda yazılır.
  const gruplar: { gunler: string[]; deger: string }[] = [];
  let ardisik = false;
  for (const g of HAFTA) {
    const x = m.hafta[g];
    const deger = x ? `${saat(x.bas)} - ${saat(x.bit)}` : '';
    const son = gruplar.at(-1);
    if (x && ardisik && son?.deger === deger) son.gunler.push(GUN_KISA[g]);
    else if (x) gruplar.push({ gunler: [GUN_KISA[g]], deger });
    ardisik = x !== null;
  }
  const satirlar = gruplar.map(({ gunler, deger }): [string, string] => [gunler.length === 7 ? 'Her gün' : gunler.length === 1 ? gunler[0] : `${gunler[0]} - ${gunler.at(-1)}`, deger]);
  return m.kapaliGunler.length > 0 ? [...satirlar, ['Uygun olmayan tarihler', m.kapaliGunler.map((g) => gunParcala(g).kisaTarih).join(', ')]] : satirlar;
}

export type BasvuruDurumu = 'bekliyor' | 'onayli' | 'yedek' | 'reddedildi' | 'cekildi';
export type Basvuru = Kisi & {
  id: string;
  turnuvaId: string;
  kategoriId: string;
  /** Oyuncunun seçtiği kategori; tesis değiştirdiyse kategoriId farklıdır. */
  istenen: string;
  durum: BasvuruDurumu;
  neden?: string;
  ekleyen: 'oyuncu' | 'tesis';
  /** Kaydı tesis sonlandırdıysa. */
  cikaran?: 'tesis';
  musaitlik: Musaitlik;
};
export const BASVURU_DURUM_ADI: Record<BasvuruDurumu, string> = { bekliyor: 'Onay bekliyor', onayli: 'Onaylandı', yedek: 'Yedek listede', reddedildi: 'Onaylanmadı', cekildi: 'Çekildi' };
export const etkin = (b: Pick<Basvuru, 'durum'>) => b.durum === 'bekliyor' || b.durum === 'onayli' || b.durum === 'yedek';

const tamsayi = (n: number, enAz: number, enCok: number) => Number.isInteger(n) && n >= enAz && n <= enCok;
/** Kaydedilemeyecek turnuvanın nedeni; eski, düzenlenen turnuvanın kayıtlı hâlidir. */
export function turnuvaHatasi(t: TurnuvaAyari, ms: number, eski?: TurnuvaAyari): string | null {
  const bugun = trSimdi(ms).gun;
  if (t.ad.trim().length < 3 || t.ad.trim().length > 60) return 'Turnuva adı 3 ile 60 karakter arasında olmalıdır.';
  if (t.bit < t.bas) return 'Bitiş tarihi başlangıç tarihinden önce olamaz.';
  if (t.bas <= bugun) return 'Turnuva en erken yarın başlayabilir.';
  if (t.bit > gunEkle(t.bas, EN_COK_GUN - 1)) return `Turnuva en fazla ${EN_COK_GUN} gün sürebilir.`;
  if (t.sonKayit >= t.bas) return 'Son kayıt günü, turnuvanın başlangıcından önce olmalıdır.';
  if (t.sonKayit < bugun && t.sonKayit !== eski?.sonKayit) return 'Son kayıt günü geçmiş bir tarih olamaz.';
  if (t.kategoriler.length === 0) return 'En az bir kategori belirlenmelidir.';
  if (t.kategoriler.length > EN_COK_KATEGORI) return `En fazla ${EN_COK_KATEGORI} kategori belirlenebilir.`;
  if (t.kategoriler.some((k) => k.ad.trim() === '' || k.ad.length > 30)) return 'Kategori adı 1 ile 30 karakter arasında olmalıdır.';
  if (new Set(t.kategoriler.map((k) => k.ad.trim().toLocaleLowerCase('tr'))).size < t.kategoriler.length) return 'Aynı ada sahip birden fazla kategori belirlenemez.';
  if (!t.kategoriler.every((k) => SECENEK.grup.includes(k.grup)) || !SECENEK.grupKisi.includes(t.grupKisi) || !SECENEK.cikan.includes(t.cikan)) return 'Grup bilgileri geçersizdir.';
  if (t.kategoriler.some((k) => k.grup * t.cikan < 2)) return 'Tek gruplu kategoride elemelere en az 2 oyuncu kalmalıdır.';
  if (![t.grupErteleme, t.elemeErteleme].every((n) => tamsayi(n, 0, 3)) || ![t.ertelemeSaat, t.varisDakika, t.beklemeDakika].every((n) => tamsayi(n, 0, 60))) return 'Erteleme ve geliş kuralları geçersizdir.';
  if (!tamsayi(t.ucret, 0, 1_000_000)) return 'Katılım ücreti geçerli bir tutar olmalıdır.';
  if (t.ekKural.length > EK_KURAL_SINIRI) return `Ek kurallar en fazla ${EK_KURAL_SINIRI} karakter olabilir.`;
  return null;
}

/** Oyuncular bu bilgilere göre kaydolduğu için ilk kayıttan sonra değiştirilemez. */
const KILITLI = ['kategoriler', 'grupKisi', 'cikan', 'grupBicimi', 'elemeBicimi', 'grupErteleme', 'elemeErteleme', 'ertelemeSaat', 'varisDakika', 'beklemeDakika', 'ucret'] as const;
export const kilitliDegisti = (eski: TurnuvaAyari, yeni: TurnuvaAyari) => KILITLI.some((a) => JSON.stringify(eski[a]) !== JSON.stringify(yeni[a]))
  // Oyuncular bilmeden yayın açılamaz; kapatılması her zaman mümkündür.
  || Boolean(yeni.webde && !eski.webde);

export function oyuncuHatasi(k: Kisi): string | null {
  if (!adGecerli(k.ad)) return 'Oyuncunun adı ve soyadı birlikte belirtilmelidir.';
  return k.telefon === '' || telefonGecerli(k.telefon) ? null : 'Geçerli bir cep telefonu numarası girilmelidir.';
}

const bicimMetni = (f: MacBicimi) =>
  f === 'uc-set' ? "Setler 6 oyun üzerinden ve 2 oyun farkla kazanılır, 6-6'da tie-break oynanır. İki set kazanan oyuncu maçı kazanır." : FORMATLAR.find((x) => x.deger === f)!.not;
const buyuk = (x: string) => x.charAt(0).toLocaleUpperCase('tr') + x.slice(1);
const hukmen: Record<MacBicimi, string> = { kisa: '4-0', dokuz: '9-0', 'tek-set': '6-0', 'uc-set': '6-0, 6-0' };

/** Kurallar sayfasının metni; turnuvanın ayarlarından üretildiği için uygulamanın işlettiği kuralla aynı kalır. */
export function kuralMetni(t: TurnuvaAyari): { baslik: string; maddeler: string[] }[] {
  const hak = (n: number, donem: string) => (n === 0 ? `${donem} maç erteleme hakkı bulunmamaktadır.` : `Her oyuncu ${donem.toLocaleLowerCase('tr')} toplam ${n} maçını mazeret bildirerek erteletebilir.`);
  const ertelenir = t.grupErteleme + t.elemeErteleme > 0;
  return [
    {
      baslik: 'Kayıt ve kategoriler',
      maddeler: [
        `Kayıtlar ${gunParcala(t.sonKayit).uzun} günü sonuna kadar uygulamadan veya tesis yetkilisi aracılığıyla yapılır.`,
        `Kategoriler: ${t.kategoriler.map((k) => `${k.ad} (${kontenjan(t, k)} oyuncu)`).join(', ')}.`,
        'Oyuncu bir kategoriye kaydolur. Kategoriyi tesis yetkilisi onaylar, gerekli görürse değiştirir.',
        'Kontenjan dolduğunda yeni kayıtlar yedek listeye alınır.',
        t.ucret > 0 ? `Katılım ücreti ${tl(t.ucret)} olup tesiste ödenir.` : 'Turnuvaya katılım ücretsizdir.',
      ],
    },
    {
      baslik: 'Grup maçları',
      maddeler: [
        `Gruplar ${t.grupKisi} kişiliktir. Her oyuncu grubundaki diğer oyuncularla birer maç yapar.`,
        bicimMetni(t.grupBicimi),
        `Her gruptan ilk ${t.cikan === 1 ? 'sıradaki oyuncu' : `${t.cikan} oyuncu`} elemelere kalır.`,
        'Sıralama galibiyet sayısına göre yapılır. Eşitlikte önce oyuncuların kendi aralarındaki maçlar, ardından oyun farkı ve kazanılan oyun sayısı dikkate alınır. Eşitlik sürerse önce kaydolan oyuncu üst sırada yer alır.',
        'Kayıt sayısı kontenjanın altında kalırsa grup sayısı azaltılabilir.',
      ],
    },
    {
      baslik: 'Elemeler',
      maddeler: [
        ...[...new Set(t.kategoriler.map((k) => k.grup * t.cikan))].sort((a, b) => b - a).map((n) => {
          const adlar = t.kategoriler.filter((k) => k.grup * t.cikan === n).map((k) => k.ad).join(', ');
          return `${adlar}: ${turlar(n).join(', ')}.`;
        }),
        bicimMetni(t.elemeBicimi),
        'Aynı gruptan çıkan oyuncular tablonun ayrı yarılarına yerleştirilir. Oyuncu sayısı tabloyu doldurmazsa ilk turu maç yapmadan geçme önceliği grup birincilerindedir.',
        'Kaybeden oyuncu turnuvadan elenir.',
      ],
    },
    {
      baslik: 'Maç erteleme',
      maddeler: [
        hak(t.grupErteleme, 'Grup maçlarında'),
        hak(t.elemeErteleme, 'Eleme turlarında'),
        ...(ertelenir
          ? [`Erteleme talebi, maç saatinden en az ${t.ertelemeSaat} saat önce iletilmelidir.`, 'Yeni maç saati iki oyuncunun da uygun olduğu saatlerden belirlenir.', 'Yağmur veya kortun kapanması nedeniyle ertelenen maçlar oyuncunun hakkından düşülmez.']
          : ['Yağmur veya kortun kapanması nedeniyle oynanamayan maçlar için yeni saat belirlenir.']),
      ],
    },
    {
      baslik: 'Alana geliş ve hükmen mağlubiyet',
      maddeler: [
        ...(t.varisDakika > 0 ? [`Oyuncular maç saatinden en az ${t.varisDakika} dakika önce tesiste hazır bulunmalıdır.`] : []),
        t.beklemeDakika > 0 ? `Maç saatinde gelmeyen oyuncu ${t.beklemeDakika} dakika beklenir. Süre sonunda hükmen mağlubiyet kararını tesis yetkilisi verir.` : 'Maç saatinde gelmeyen oyuncu için hükmen mağlubiyet kararını tesis yetkilisi verir.',
        `Hükmen sonuçlanan maç gruplarda ${hukmen[t.grupBicimi]}, elemelerde ${hukmen[t.elemeBicimi]} olarak kaydedilir.`,
      ],
    },
    {
      baslik: 'Skor ve çekilme',
      maddeler: ['Maç sonucunu, maç bitiminde tesis yetkilisi kaydeder.', ...(t.webde ? ['Maç programı ve sonuçlar, oyuncuların soyadları kısaltılarak Federico Sports uygulamasında ve web sitesinde yayınlanır.'] : []), 'Turnuva başladıktan sonra çekilen oyuncunun kalan maçları hükmen mağlubiyet sayılır.'],
    },
    ...(t.ekKural.trim() ? [{ baslik: 'Tesisin ek kuralları', maddeler: t.ekKural.split('\n').map((x) => buyuk(x.trim())).filter(Boolean) }] : []),
  ];
}

/** Oyuncuya giden turnuva; başkalarının numarası ve müsaitliği bulunmaz. */
export type TurnuvaGorunumu = {
  turnuva: Turnuva;
  yer: { tesisAd: string; semt: string; sehir: string; acilis: number; kapanis: number };
  /** Kategoriye göre onaylanan oyuncular. */
  katilanlar: Record<string, string[]>;
  kendi: Omit<Basvuru, 'telefon'> | null;
  /** Program yayımlanana kadar boştur. */
  maclar: TurnuvaMaci[];
  /** Maçlardaki oyuncuların adları. */
  adlar: Record<string, string>;
  /** Çekilen oyuncular; grup tablosunda sona yazılır. */
  cekilenler: string[];
};
export type KayitIstegi = { kategoriId: string; musaitlik: Musaitlik };

export interface TurnuvaServisi {
  /** İptal edilenler yalnızca kaydı bulunan oyuncuya gösterilir. */
  listele(telefon: string): Promise<TurnuvaGorunumu[]>;
  getir(telefon: string, id: string): Promise<TurnuvaGorunumu | null>;
  kaydol(kisi: Kisi, id: string, istek: KayitIstegi): Promise<void>;
  musaitlikKaydet(telefon: string, id: string, m: Musaitlik): Promise<void>;
  /** Program yayımlandıktan sonra çekilen oyuncunun kalan maçları hükmen sonuçlanır. */
  cekil(telefon: string, id: string): Promise<void>;
  /** İki oyuncunun da uygun, kortun boş olduğu sonraki saatler. */
  ertelemeSaatleri(telefon: string, id: string, macId: string): Promise<{ gun: Gun; saatler: number[] }[]>;
  ertele(telefon: string, id: string, macId: string, yeni: { gun: Gun; saat: number }, neden: string): Promise<void>;
}

export type PanelTurnuvasi = { turnuva: Turnuva; basvurular: Basvuru[]; maclar: TurnuvaMaci[] };
export type SaatSecenegi = { saat: number; kortlar: { id: string; ad: string }[]; /** Oyuncuların müsaitlik takvimine uygunluğu. */ uygun: [boolean, boolean] };
export interface TurnuvaPaneli {
  listele(tesisId: string): Promise<PanelTurnuvasi[]>;
  getir(tesisId: string, id: string): Promise<PanelTurnuvasi | null>;
  /** id null ise yeni turnuva açılır. */
  kaydet(tesisId: string, id: string | null, ayar: TurnuvaAyari): Promise<string>;
  /** Başlamış turnuva da iptal edilebilir; kalan maçların kortları boşalır. */
  iptal(tesisId: string, id: string): Promise<void>;
  /** Bitiş tarihini ileri alır; maç saatleri değişmez. */
  bitisUzat(tesisId: string, id: string, bit: Gun): Promise<void>;
  /** Tarihler arasındaki boş kort saati. */
  bosKortSaati(tesisId: string, bas: Gun, bit: Gun): Promise<number>;
  /** Tesisin eklediği oyuncu onay beklemez. */
  oyuncuEkle(tesisId: string, id: string, kisi: Kisi, istek: KayitIstegi): Promise<BasvuruDurumu>;
  /** Kontenjan doluysa oyuncu yedek listeye alınır. */
  onayla(tesisId: string, basvuruId: string, kategoriId: string): Promise<BasvuruDurumu>;
  reddet(tesisId: string, basvuruId: string, neden: string): Promise<void>;
  cikar(tesisId: string, basvuruId: string): Promise<void>;
  musaitlikKaydet(tesisId: string, basvuruId: string, m: Musaitlik): Promise<void>;
  /** Grupları ve maç saatlerini taslak olarak kurar; taslak varsa yenisi onun yerine geçer. */
  kuraCek(tesisId: string, id: string, seriler: string[]): Promise<void>;
  taslakSil(tesisId: string, id: string): Promise<void>;
  yayimla(tesisId: string, id: string): Promise<void>;
  /** Grup maçları biten kategorinin eleme tablosu. */
  elemeKur(tesisId: string, id: string, kategoriId: string): Promise<void>;
  /** Saati belirlenmemiş maçları uygun saatlere dağıtır; yerleşen maç sayısını verir. */
  otomatikYerlestir(tesisId: string, id: string): Promise<number>;
  macSaatleri(tesisId: string, id: string, macId: string, gun: Gun): Promise<SaatSecenegi[]>;
  /** kim verilirse o oyuncunun erteleme hakkından düşer. */
  macTasi(tesisId: string, id: string, macId: string, yer: Pick<MacYeri, 'kortId' | 'gun' | 'saat'>, kim: string | null, aciklama: string): Promise<void>;
  gelisKaydet(tesisId: string, id: string, macId: string, yan: Yan, geldi: boolean): Promise<void>;
  skorKaydet(tesisId: string, id: string, macId: string, setler: SetSkoru[]): Promise<void>;
  hukmenKaydet(tesisId: string, id: string, macId: string, kaybeden: Yan | 'ikisi', neden: Exclude<HukmenNedeni, 'cekildi'>): Promise<void>;
  /** Çekilen oyuncunun henüz oynanmamış grup maçlarına yedek oyuncu geçer. */
  yedekAl(tesisId: string, id: string, cekilenId: string, yedekId: string): Promise<void>;
}
