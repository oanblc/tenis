import { skorHesapla, type Format, type Mac, type MacGorunumu, type Taraf } from './kurallar';

/** Aynı kortta 3 veya 4 oyuncunun sırayla oynadığı maçlar. */
export type Yontem = 'herkes' | 'kalan';
export const YONTEMLER: { deger: Yontem; ad: string; not: string }[] = [
  { deger: 'herkes', ad: 'Herkes herkesle', not: 'Her oyuncu diğer oyuncularla sırayla karşılaşır.' },
  { deger: 'kalan', ad: 'Kazanan kalır', not: 'Kaybeden oyuncu sıranın sonuna geçer, yerine en uzun süre bekleyen oyuncu girer.' },
];
export const EN_AZ_OYUNCU = 3;

/** Kişiler telefon numarasıyla tanınır; davet numarası çıkarılan oyuncudan sonra yeniden kullanılabilir. */
type Oynanan = { taraflar: [string, string]; galip: Taraf | null };

/** Süre dolduğu için elle bitirilen maçta önde olan oyuncu galip sayılır; eşitlikte galip yoktur. */
export function galip(m: Pick<Mac, 'format' | 'ilkServis' | 'sayilar'>): Taraf | null {
  const { kazanan, setler, oyun } = skorHesapla(m.format, m.ilkServis, m.sayilar);
  if (kazanan !== null) return kazanan;
  const setFarki = setler.reduce((n, [a, b]) => n + Math.sign(a - b), 0);
  const fark = setFarki || oyun[0] - oyun[1];
  return fark === 0 ? null : fark > 0 ? 0 : 1;
}

/** 4 oyuncuda ilk iki maç dört ayrı kişiyle oynanır; böylece kimse gereksiz beklemez. */
const ESLESMELER: Record<number, [number, number][]> = {
  2: [[0, 1]],
  3: [[0, 1], [1, 2], [2, 0]],
  4: [[0, 1], [2, 3], [0, 2], [1, 3], [0, 3], [1, 2]],
};

/** Sıra saklanmaz, oynanan maçlardan hesaplanır; oyuncu ayrılsa ya da eklense de sıra bozulmaz. */
export function siradaki(yontem: Yontem, oyuncular: string[], gecmis: Oynanan[]): [string, string] | null {
  if (oyuncular.length < 2) return null;
  const son = gecmis.at(-1);
  if (yontem === 'herkes') {
    const puan = ([a, b]: [string, string]) => {
      const oynadi = gecmis.filter((g) => g.taraflar.includes(a) && g.taraflar.includes(b)).length;
      const yorgun = [a, b].filter((x) => son?.taraflar.includes(x)).length;
      return oynadi * 10 + yorgun;
    };
    const ciftler = ESLESMELER[oyuncular.length].map(([i, j]): [string, string] => [oyuncular[i], oyuncular[j]]);
    return ciftler.reduce((iyi, x) => (puan(x) < puan(iyi) ? x : iyi));
  }
  const sira = bekleyenler(oyuncular, gecmis);
  if (!son) return [sira[0], sira[1]];
  // Beraberlikte kortta daha uzun süredir bulunan oyuncu çıkar.
  const onceki: string[] = gecmis.at(-2)?.taraflar ?? [];
  const kalanTaraf: Taraf = son.galip ?? (onceki.includes(son.taraflar[0]) ? 1 : 0);
  const kalan = son.taraflar[kalanTaraf];
  if (!oyuncular.includes(kalan)) return [sira[0], sira[1]];
  const rakip = sira.find((x) => !son.taraflar.includes(x)) ?? sira.find((x) => x !== kalan)!;
  return [kalan, rakip];
}

/** En uzun süredir oynamayan önde olacak biçimde oyuncular. */
export function bekleyenler(oyuncular: string[], gecmis: Oynanan[]): string[] {
  const sonMac = (x: string) => gecmis.findLastIndex((g) => g.taraflar.includes(x));
  return [...oyuncular].sort((a, b) => sonMac(a) - sonMac(b));
}

export type TabloSatiri = { ad: string; oynanan: number; galibiyet: number; oyunFarki: number };

/** Galibiyet, sonra oyun farkına göre sıralı. */
export function tablo(oyuncular: { telefon: string; ad: string }[], maclar: Pick<Mac, 'format' | 'ilkServis' | 'sayilar' | 'taraflar'>[]): TabloSatiri[] {
  return oyuncular
    .map(({ telefon, ad }) => {
      const satir: TabloSatiri = { ad, oynanan: 0, galibiyet: 0, oyunFarki: 0 };
      for (const m of maclar) {
        const t = m.taraflar?.findIndex((k) => k.telefon === telefon) ?? -1;
        if (t < 0) continue;
        const { setler, oyun, kazanan } = skorHesapla(m.format, m.ilkServis, m.sayilar);
        satir.oynanan += 1;
        if (galip(m) === t) satir.galibiyet += 1;
        for (const x of kazanan === null ? [...setler, oyun] : setler) satir.oyunFarki += x[t] - x[1 - t];
      }
      return satir;
    })
    .sort((a, b) => b.galibiyet - a.galibiyet || b.oyunFarki - a.oyunFarki);
}

export type SiraliAyar = { yontem: Yontem; format: Format; /** Davet listesindeki oyuncu numaraları; rezervasyon sahibi her zaman oynar. */ oyuncular: number[] };

export type SiraliGorunumu = SiraliAyar & {
  sahibi: boolean;
  /** Oyuncu ya da rezervasyon sahibi; diğer davetliler yalnızca izler. */
  baslatabilir: boolean;
  /** Maç başlatılabilecek zaman aralığı; rezervasyon onaylı değilse null. */
  aralik: [bas: number, bit: number] | null;
  acikMac: MacGorunumu | null;
  /** Maç sürerken null; sıradaki eşleşme sonuca bağlı olabilir. */
  siradaki: { taraflar: [string, string]; bekleyenler: string[]; girenAd: string } | null;
  tablo: TabloSatiri[];
  /** Bitenler, yeniden eskiye. */
  maclar: MacGorunumu[];
};

/** Rezervasyon ayrıntısındaki tek satırlık özet. */
export function siraliOzeti({ acikMac, siradaki, tablo: t }: SiraliGorunumu): string {
  if (acikMac) return `Devam eden maç: ${acikMac.oyuncular.join(' - ')}`;
  return siradaki ? `Sıradaki maç: ${siradaki.taraflar.join(' - ')}` : `${t.length} oyuncu`;
}
