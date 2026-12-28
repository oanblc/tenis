import { KURAL } from '@/mac/kurallar';
import { baslangicMs } from '@/rezervasyon/kurallar';
import { gunEkle, trSimdi } from '@/tesis/saat';
import type { Gun } from '@/tesis/tipler';

import { macSaati, type Kategori, type MacBicimi, type Turnuva, type TurnuvaAyari } from './kurallar';

/** Maçın iki oyuncusundan biri. */
export type Yan = 0 | 1;
export type SetSkoru = [number, number];
export type MacYeri = { kortId: string; kortAd: string; gun: Gun; saat: number };
/** gelmedi: bekleme süresi doldu; birakti: maçı tamamlayamadı; cekildi: turnuvadan ayrıldı. */
export type HukmenNedeni = 'gelmedi' | 'birakti' | 'cekildi';
/** Kazanan null ise iki oyuncu da gelmemiştir. */
export type MacSonucu = { setler: SetSkoru[]; kazanan: Yan | null; hukmen?: HukmenNedeni };
export type SaatDegisikligi = { eski: MacYeri; /** Hakkını kullanan oyuncu; yoksa tesis kaynaklıdır. */ kim?: string; /** Oyuncu saati uygulamadan kendisi değiştirdi. */ kendisi?: true; aciklama?: string };

export type TurnuvaMaci = {
  id: string;
  turnuvaId: string;
  kategoriId: string;
  /** 0 grup maçıdır; elemelerde turdaki oyuncu sayısıdır (8 çeyrek final, 2 final). */
  tur: number;
  /** Grubun sırası; elemelerde 0. */
  grup: number;
  /** Eleme turundaki sırası. Kazanan, bir sonraki turun sira/2 numaralı maçına geçer. */
  sira: number;
  /** Turnuva kayıtlarının kimlikleri; elemelerde önceki tur bitene kadar null. */
  oyuncular: [string | null, string | null];
  yer: MacYeri | null;
  geldi?: [boolean, boolean];
  sonuc?: MacSonucu;
  degisiklik?: SaatDegisikligi;
  /** Bu maç için erteleme hakkını kullanan oyuncular. */
  erteleyen?: string[];
};

export const GRUP_HARFI = 'ABCDEFGH';
const TUR: Record<number, string> = { 16: 'Son 16 turu', 8: 'Çeyrek final', 4: 'Yarı final', 2: 'Final' };
export const macBicimi = (t: TurnuvaAyari, m: Pick<TurnuvaMaci, 'tur'>): MacBicimi => (m.tur === 0 ? t.grupBicimi : t.elemeBicimi);
export const macSuresi = (t: TurnuvaAyari, m: Pick<TurnuvaMaci, 'tur'>) => macSaati(macBicimi(t, m));
export const macAdi = (m: Pick<TurnuvaMaci, 'tur' | 'grup' | 'sira'>) => (m.tur === 0 ? `${GRUP_HARFI[m.grup]} grubu` : m.tur === 2 ? TUR[2] : `${TUR[m.tur]} ${m.sira + 1}`);
export const macBasligi = (m: Pick<TurnuvaMaci, 'tur' | 'grup' | 'sira'>) => (m.tur === 0 ? `${macAdi(m)} maçı` : macAdi(m));
export const turAdi = (tur: number) => TUR[tur];
export const macBasi = (m: TurnuvaMaci) => (m.yer ? baslangicMs(m.yer.gun, m.yer.saat) : null);
export const macSaatleri = (t: TurnuvaAyari, m: TurnuvaMaci) => (m.yer ? Array.from({ length: macSuresi(t, m) }, (_, i) => m.yer!.saat + i) : []);
/** Başlamadan sonuçlanan maçın kortu boşalır; çekilme nedeniyle oynanmayan maçın kortu, saati geldiğinde de boş kalır. */
export const kortuTutar = (m: TurnuvaMaci, ms: number) => m.yer !== null && m.sonuc?.hukmen !== 'cekildi' && !(m.sonuc && ms < macBasi(m)!);
/** Oyuncuları belli olan ama gün ve saati bulunmayan maç. */
export const saatBekler = (m: TurnuvaMaci) => !m.sonuc && !m.yer && m.oyuncular[0] !== null && m.oyuncular[1] !== null;
export const yani = (m: TurnuvaMaci, id: string): Yan | null => (m.oyuncular[0] === id ? 0 : m.oyuncular[1] === id ? 1 : null);

/** Grup sayısı kayıt azsa küçülür; her grupta en az 3 oyuncu bulunur. */
export const grupSayisi = (k: Pick<Kategori, 'grup'>, oyuncu: number) => Math.max(1, Math.min(k.grup, Math.floor(oyuncu / 3)));
/** Tek gruba inen kategoride final oynanabilmesi için en az 2 oyuncu çıkar. */
export const cikanSayisi = (t: Pick<TurnuvaAyari, 'cikan'>, grup: number) => (grup === 1 ? Math.max(2, t.cikan) : t.cikan);
export const EN_AZ_OYUNCU = 3;

const karistir = <T,>(l: T[], rastgele: () => number): T[] => {
  const s = [...l];
  for (let i = s.length - 1; i > 0; i--) {
    const j = Math.floor(rastgele() * (i + 1));
    [s[i], s[j]] = [s[j], s[i]];
  }
  return s;
};
/** Seri başları sırayla farklı gruplara, diğerleri kurayla en az oyunculu gruplara yerleşir. */
export function kuraCek(oyuncular: string[], seriler: string[], grup: number, rastgele: () => number): string[][] {
  const gruplar: string[][] = Array.from({ length: grup }, () => []);
  const kalan = karistir(oyuncular.filter((o) => !seriler.includes(o)), rastgele);
  for (const o of [...seriler.filter((x) => oyuncular.includes(x)), ...kalan]) gruplar.reduce((a, b) => (b.length < a.length ? b : a)).push(o);
  return gruplar;
}

/** Herkesin herkesle oynadığı maçlar, turlara bölünmüş. */
export function grupTurlari(oyuncular: string[]): [string, string][][] {
  const l: (string | null)[] = oyuncular.length % 2 ? [...oyuncular, null] : [...oyuncular];
  const n = l.length;
  return Array.from({ length: n - 1 }, () => {
    const tur = Array.from({ length: n / 2 }, (_, i) => [l[i], l[n - 1 - i]]).filter((x): x is [string, string] => x[0] !== null && x[1] !== null);
    l.splice(1, 0, l.pop()!);
    return tur;
  });
}

export type GrupSatiri = { id: string; oynanan: number; galibiyet: number; oyunFarki: number; oyun: number };
/** Sıra: galibiyet, eşitler arasındaki maçlar, oyun farkı, kazanılan oyun, kayıt sırası. Çekilen oyuncu sona yazılır. */
export function grupTablosu(maclar: TurnuvaMaci[], cekilen: string[] = []): GrupSatiri[] {
  const satir = new Map<string, GrupSatiri>();
  for (const m of maclar) {
    m.oyuncular.forEach((id, i) => {
      if (id === null) return;
      const x = satir.get(id) ?? { id, oynanan: 0, galibiyet: 0, oyunFarki: 0, oyun: 0 };
      satir.set(id, x);
      if (!m.sonuc) return;
      const [o, r] = m.sonuc.setler.reduce(([a, b], set) => [a + set[i], b + set[1 - i]], [0, 0]);
      x.oynanan += 1;
      x.galibiyet += Number(m.sonuc.kazanan === i);
      x.oyunFarki += o - r;
      x.oyun += o;
    });
  }
  const liste = [...satir.values()];
  const aradaki = (a: GrupSatiri) => {
    const esitler = liste.filter((x) => x.galibiyet === a.galibiyet).map((x) => x.id);
    return maclar.filter((m) => m.sonuc && m.sonuc.kazanan !== null && m.oyuncular[m.sonuc.kazanan] === a.id && m.oyuncular.every((o) => o !== null && esitler.includes(o))).length;
  };
  const ara = new Map(liste.map((x) => [x.id, aradaki(x)]));
  return liste.sort((a, b) =>
    Number(cekilen.includes(a.id)) - Number(cekilen.includes(b.id)) || b.galibiyet - a.galibiyet || ara.get(b.id)! - ara.get(a.id)! || b.oyunFarki - a.oyunFarki || b.oyun - a.oyun || a.id.length - b.id.length || (a.id < b.id ? -1 : 1));
}

/** 8 için [1,8,4,5,2,7,3,6]: güçlü sıralar birbirinden uzak durur. */
const tablo = (n: number): number[] => (n === 1 ? [1] : tablo(n / 2).flatMap((x) => [x, n + 1 - x]));
/**
 * Gruplardan çıkanları eleme tablosuna dizer. İkinciler kendi grup birincisinin karşı yarısına yazılır;
 * boş kalan yerler ilk grup birincilerine bay olarak düşer.
 */
export function elemeYerleri(cikanlar: string[][]): (string | null)[] {
  const adet = cikanlar.reduce((n, g) => n + g.length, 0);
  let boy = 2;
  while (boy < adet) boy *= 2;
  const sira = tablo(boy);
  const yerler: (string | null)[] = sira.map(() => null);
  const birinciler = cikanlar.map((g) => g[0]).filter(Boolean);
  birinciler.forEach((id, i) => (yerler[sira.indexOf(i + 1)] = id));
  const yari = (yer: number) => (yer < boy / 2 ? 0 : 1);
  // Bay, en üstteki sıraların karşısında kalsın diye ikinciler küçük numaralı yerleri doldurur.
  const bos = sira.map((no, yer) => ({ no, yer })).filter((x) => x.no > birinciler.length && x.no <= adet).sort((a, b) => a.no - b.no);
  const ikinciler = cikanlar.flatMap((g) => g.slice(1).map((id) => ({ id, birinci: g[0] })));
  const uygun = (x: { birinci: string }, yer: number) => yari(yer) !== yari(yerler.indexOf(x.birinci));
  const dene = (i: number, kalan: typeof bos): number[] | null => {
    if (i === ikinciler.length) return [];
    for (const y of [...kalan].reverse()) {
      if (!uygun(ikinciler[i], y.yer)) continue;
      const devam = dene(i + 1, kalan.filter((k) => k !== y));
      if (devam) return [y.yer, ...devam];
    }
    return null;
  };
  const secim = dene(0, bos) ?? bos.map((x) => x.yer);
  ikinciler.forEach((x, i) => (yerler[secim[i]] = x.id));
  return yerler;
}
type EksikMac = Pick<TurnuvaMaci, 'tur' | 'sira' | 'oyuncular'>;
/** Bütün eleme turları; bay geçen oyuncu doğrudan ikinci tura yazılır ve ilk turda maçı bulunmaz. */
export function elemeMaclari(yerler: (string | null)[]): EksikMac[] {
  const maclar: EksikMac[] = [];
  let tur = yerler.length;
  for (let boy = tur; boy >= 2; boy /= 2) for (let sira = 0; sira < boy / 2; sira++) maclar.push({ tur: boy, sira, oyuncular: boy === tur ? [yerler[sira * 2], yerler[sira * 2 + 1]] : [null, null] });
  if (tur === 2) return maclar;
  return maclar.filter((m) => {
    if (m.tur !== tur || (m.oyuncular[0] !== null && m.oyuncular[1] !== null)) return true;
    const hedef = maclar.find((x) => x.tur === tur / 2 && x.sira === m.sira >> 1)!;
    hedef.oyuncular[m.sira % 2] = m.oyuncular[0] ?? m.oyuncular[1];
    return false;
  });
}

/** Setin bitebileceği skorlar, kazananın gözünden: 9'luk sette 9-0 ... 9-8. */
export function setSkorlari(f: MacBicimi): SetSkoru[] {
  const { hedef, esit } = KURAL[f];
  const duz = Array.from({ length: hedef - 1 }, (_, k): SetSkoru => [hedef, k]);
  return esit === hedef ? [...duz, [hedef + 1, hedef - 1], [hedef + 1, hedef]] : [...duz, [hedef, esit]];
}
export const setKazanani = ([a, b]: SetSkoru): Yan => (a > b ? 0 : 1);
export function skorKazanani(f: MacBicimi, setler: SetSkoru[]): Yan | null {
  const { set: gereken } = KURAL[f];
  const kazanilan = [0, 0];
  for (const s of setler) {
    if (Math.max(...kazanilan) === gereken) return null;
    const [w, l] = s[0] > s[1] ? s : [s[1], s[0]];
    if (!setSkorlari(f).some((x) => x[0] === w && x[1] === l)) return null;
    kazanilan[setKazanani(s)] += 1;
  }
  return kazanilan[0] === gereken ? 0 : kazanilan[1] === gereken ? 1 : null;
}
export const hukmenSkoru = (f: MacBicimi, kazanan: Yan | null): SetSkoru[] =>
  Array.from({ length: kazanan === null ? 0 : KURAL[f].set }, (): SetSkoru => (kazanan === 0 ? [KURAL[f].hedef, 0] : [0, KURAL[f].hedef]));
export const skorYazisi = (s: MacSonucu) => (s.setler.length === 0 ? 'İki oyuncu da gelmedi' : `${s.setler.map((x) => x.join('-')).join(', ')}${s.hukmen ? ', hükmen' : ''}`);

/** Oyuncunun bu dönemde kalan erteleme hakkı. */
export function kalanErteleme(t: TurnuvaAyari, maclar: TurnuvaMaci[], id: string, tur: number): number {
  const kullanilan = maclar.filter((m) => (m.tur === 0) === (tur === 0)).reduce((n, m) => n + (m.erteleyen ?? []).filter((x) => x === id).length, 0);
  return Math.max(0, (tur === 0 ? t.grupErteleme : t.elemeErteleme) - kullanilan);
}
/** Oyuncunun maçı erteletememesinin nedeni; null ise erteletebilir. */
export function ertelemeEngeli(t: Turnuva, maclar: TurnuvaMaci[], m: TurnuvaMaci, id: string, ms: number): string | null {
  if (m.sonuc || !m.yer) return 'Bu maç ertelenemez.';
  if (kalanErteleme(t, maclar, id, m.tur) === 0) return m.tur === 0 ? 'Grup maçları için erteleme hakkınız bulunmamaktadır.' : 'Elemeler için erteleme hakkınız bulunmamaktadır.';
  if (ms > macBasi(m)! - t.ertelemeSaat * 3_600_000) return `Erteleme talebi, maç saatinden en az ${t.ertelemeSaat} saat önce iletilmelidir.`;
  return null;
}

/** Sonraki turlara gün kalması için maçın oynanabileceği son gün. */
export function sonGun(t: TurnuvaAyari, m: Pick<TurnuvaMaci, 'tur'>, elemeKisi: number): Gun {
  const kalanTur = m.tur === 0 ? Math.ceil(Math.log2(Math.max(2, elemeKisi))) : Math.log2(m.tur) - 1;
  const gun = gunEkle(t.bit, -kalanTur);
  return gun < t.bas ? t.bas : gun;
}

export type KortBos = { id: string; ad: string; saatler: Set<number> };
export type Yerlesecek = { id: string; oyuncular: [string, string]; sure: number; enErken: number; enGec: Gun; /** Tercih edilen gün. */ hedef: Gun };
export type OyuncuMaci = { oyuncular: (string | null)[]; gun: Gun; saat: number; sure: number };
type Kosul = { gunler: Gun[]; bos: Record<Gun, KortBos[]>; musait: (id: string, gun: Gun, saat: number) => boolean; mevcut: OyuncuMaci[] };

const gunFarki = (a: Gun, b: Gun) => Math.abs(Date.parse(a) - Date.parse(b)) / 86_400_000;
/** Oyuncu aynı gün ikinci maçına ancak bir saat dinlenerek çıkar; gevşek değilse günde tek maç oynar. */
export function dinlenmis(oyuncular: string[], gun: Gun, saat: number, sure: number, mevcut: OyuncuMaci[], gevsek: boolean): boolean {
  return oyuncular.every((id) => {
    const o = mevcut.filter((x) => x.gun === gun && x.oyuncular.includes(id));
    return o.length === 0 || (gevsek && o.length === 1 && (saat >= o[0].saat + o[0].sure + 1 || saat + sure + 1 <= o[0].saat));
  });
}
const kortBul = (bos: KortBos[], saat: number, sure: number) => bos.filter((k) => Array.from({ length: sure }, (_, i) => saat + i).every((x) => k.saatler.has(x)));

/**
 * Maçları iki oyuncunun da uygun olduğu boş kortlara dağıtır. Seçeneği en az olan maç önce yerleşir.
 * Sığmayan maç sonuçta bulunmaz; saatini tesis elle belirler.
 */
export function yerlestir(isler: Yerlesecek[], { gunler, bos, musait, mevcut }: Kosul): Map<string, MacYeri> {
  const sonuc = new Map<string, MacYeri>();
  const oynanan = [...mevcut];
  const secenekler = (is: Yerlesecek, gevsek: boolean, son: Gun) =>
    gunler.filter((g) => g <= son).flatMap((gun) =>
      Array.from({ length: 25 - is.sure }, (_, saat) => saat)
        .filter((saat) => baslangicMs(gun, saat) >= is.enErken && Array.from({ length: is.sure }, (_, i) => saat + i).every((x) => is.oyuncular.every((o) => musait(o, gun, x))) && dinlenmis(is.oyuncular, gun, saat, is.sure, oynanan, gevsek))
        .map((saat) => ({ gun, saat, kortlar: kortBul(bos[gun] ?? [], saat, is.sure) }))
        .filter((x) => x.kortlar.length > 0));
  const turla = (liste: Yerlesecek[], gevsek: boolean, sonu: (is: Yerlesecek) => Gun) => {
    const sirali = liste.map((is) => ({ is, n: secenekler(is, gevsek, sonu(is)).length })).sort((a, b) => a.n - b.n);
    return sirali.map((x) => x.is).filter((is) => {
      const gundeki = (g: Gun) => oynanan.filter((x) => x.gun === g).length;
      const puan = (x: { gun: Gun; kortlar: KortBos[] }) => gunFarki(x.gun, is.hedef) * 10 + gundeki(x.gun) * 3 - x.kortlar.length;
      const [ilk, ...diger] = secenekler(is, gevsek, sonu(is));
      if (!ilk) return true;
      const y = diger.reduce((a, b) => (puan(b) < puan(a) ? b : a), ilk);
      const kort = y.kortlar[0];
      for (let i = 0; i < is.sure; i++) kort.saatler.delete(y.saat + i);
      oynanan.push({ oyuncular: is.oyuncular, gun: y.gun, saat: y.saat, sure: is.sure });
      sonuc.set(is.id, { kortId: kort.id, kortAd: kort.ad, gun: y.gun, saat: y.saat });
      return false;
    });
  };
  const son = gunler.at(-1) ?? '';
  const kalan = turla(turla(isler, false, (is) => is.enGec), true, (is) => is.enGec);
  turla(kalan, true, () => son);
  return sonuc;
}

/** Programın kaçıncı grup turu hangi güne denk gelsin: turlar grup dönemine eşit yayılır. */
export function hedefGun(bas: Gun, son: Gun, tur: number, turSayisi: number): Gun {
  return gunEkle(bas, Math.floor((gunFarki(bas, son) * tur) / Math.max(1, turSayisi - 1)));
}
export const bugunden = (gun: Gun, ms: number) => (gun < trSimdi(ms).gun ? trSimdi(ms).gun : gun);

/** Çekilen oyuncunun hiçbir maçı oynanmadıysa yerine yedek alınabilir. */
export const yedekGecebilir = (liste: TurnuvaMaci[], cekilenId: string) => {
  const maclar = liste.filter((m) => yani(m, cekilenId) !== null);
  return maclar.length > 0 && maclar.every((m) => m.tur === 0 && (!m.sonuc || m.sonuc.hukmen === 'cekildi')) && !liste.some((m) => m.kategoriId === maclar[0].kategoriId && m.tur > 0);
};
/** Yağmur gibi nedenlerle sarkan maç, turnuva bitiminden sonra en fazla bu kadar güne yazılabilir. */
export const EK_GUN = 14;
/** Grup maçları bitmiş, eleme tablosu henüz oluşturulmamış kategoriler. */
export const elemeBekleyen = <K extends { id: string }>(kategoriler: K[], maclar: TurnuvaMaci[]): K[] =>
  kategoriler.filter((k) => {
    const l = maclar.filter((m) => m.kategoriId === k.id);
    return l.length > 0 && l.every((m) => m.tur === 0 && m.sonuc);
  });
