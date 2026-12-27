import { sade } from '@/konum/iller';
import type { DoluSaatler, EnYakin, Gun, Kort, Tesis } from './tipler';

const GUN_MS = 86_400_000;
const TR_FARK_MS = 3 * 3_600_000; // Türkiye yıl boyunca UTC+3.
const GUNLER = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const KISA = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

/** Telefonun saat dilimi ne olursa olsun tesisteki gün ve saat. */
export function trSimdi(ms: number): { gun: Gun; saat: number } {
  const d = new Date(ms + TR_FARK_MS);
  return { gun: d.toISOString().slice(0, 10), saat: d.getUTCHours() };
}

export function gunListesi(ms: number, adet = 14): Gun[] {
  return Array.from({ length: adet }, (_, i) => trSimdi(ms + i * GUN_MS).gun);
}

export const gunEkle = (gun: Gun, adet: number): Gun => new Date(Date.parse(`${gun}T00:00:00Z`) + adet * GUN_MS).toISOString().slice(0, 10);

export function gunParcala(gun: Gun) {
  const d = new Date(`${gun}T00:00:00Z`);
  return { sayi: d.getUTCDate(), kisaTarih: `${d.getUTCDate()} ${AYLAR[d.getUTCMonth()]}`, kisa: KISA[d.getUTCDay()], uzun: `${d.getUTCDate()} ${AYLAR[d.getUTCMonth()]} ${GUNLER[d.getUTCDay()]}` };
}

/** "25 - 31 Aralık" ya da "29 Aralık - 4 Ocak". */
export const gunAraligi = (bas: Gun, bit: Gun) => (bas.slice(0, 7) === bit.slice(0, 7) ? `${gunParcala(bas).sayi} - ${gunParcala(bit).kisaTarih}` : `${gunParcala(bas).kisaTarih} - ${gunParcala(bit).kisaTarih}`);

export const ayYaz = (gun: Gun) => `${AYLAR[Number(gun.slice(5, 7)) - 1]} ${gun.slice(0, 4)}`;

export function gunAdi(gun: Gun, ms: number): string {
  if (gun === trSimdi(ms).gun) return 'Bugün';
  if (gun === trSimdi(ms + GUN_MS).gun) return 'Yarın';
  return gunParcala(gun).uzun;
}

/** Yanında durum etiketi bulunan satırlar için: Bugün, Yarın ya da 28 Aralık Pzt. */
export const gunOrta = (gun: Gun, ms: number) => (gun === trSimdi(ms).gun || gun === trSimdi(ms + GUN_MS).gun ? gunAdi(gun, ms) : `${gunParcala(gun).kisaTarih} ${gunParcala(gun).kisa}`);
/** Dar alanlar için: Bugün, Yarın ya da 27 Aralık. */
export const gunKisa = (gun: Gun, ms: number) => (gun === trSimdi(ms).gun || gun === trSimdi(ms + GUN_MS).gun ? gunAdi(gun, ms) : gunParcala(gun).kisaTarih);

export const saatYaz = (saat: number) => `${String(saat % 24).padStart(2, '0')}:00`;
/** bit hariçtir: 19, 22 için "19:00 - 22:00". */
export const aralikYaz = (bas: number, bit: number) => `${saatYaz(bas)} - ${bit === 24 ? '24:00' : saatYaz(bit)}`;
/** Bir anın saati: "08:30". */
export const saatDakika = (an: number) => new Date(an + TR_FARK_MS).toISOString().slice(11, 16);
/** Bir anın günü ve saati: "Yarın 08:30". */
export const zamanYaz = (an: number, ms: number) => `${gunAdi(trSimdi(an).gun, ms)} ${saatDakika(an)}`;
export const tl = (tutar: number) => `${String(tutar).replace(/\B(?=(\d{3})+$)/g, '.')}\u00A0TL`;
export const fiyat = (t: Tesis, k: Kort, saat: number) => (saat >= t.aksam ? k.aksamFiyat : k.gunduzFiyat);
/** Art arda saatlerin ayrı ayrı ücreti; gündüz ve akşam tarifesi birlikte olabilir. */
export const saatUcretleri = (t: Tesis, k: Kort, saat: number, sure: number) => Array.from({ length: sure }, (_, i) => fiyat(t, k, saat + i));
export const topla = (l: number[]) => l.reduce((a, b) => a + b, 0);
export const enDusukFiyat = (t: Tesis) => Math.min(...t.kortlar.flatMap((k) => [k.gunduzFiyat, k.aksamFiyat]));
export const onayGerekir = (t: Tesis, saat: number) => t.onay === 'onayli' || (t.onay === 'karisik' && saat >= t.aksam);

export type Dilim = { ad: string; fiyat: number; saatler: { saat: number; dolu: boolean }[] };

/** Başlamış saatler listeye girmez; dolu olanlar görünür ama seçilemez. */
export function dilimler(t: Tesis, kortId: string, gun: Gun, dolu: DoluSaatler, ms: number): Dilim[] {
  const simdi = trSimdi(ms);
  const kort = t.kortlar.find((k) => k.id === kortId);
  if (!kort) return [];
  const doluKume = new Set(dolu[kortId] ?? []);
  const saatler = Array.from({ length: t.kapanis - t.acilis }, (_, i) => t.acilis + i)
    .filter((s) => gun > simdi.gun || (gun === simdi.gun && s > simdi.saat))
    .map((saat) => ({ saat, dolu: doluKume.has(saat) }));
  return [
    { ad: 'Gündüz', fiyat: kort.gunduzFiyat, saatler: saatler.filter((s) => s.saat < t.aksam) },
    { ad: 'Akşam', fiyat: kort.aksamFiyat, saatler: saatler.filter((s) => s.saat >= t.aksam) },
  ].filter((d) => d.saatler.length > 0);
}

export function bosSaatler(t: Tesis, kortId: string, gun: Gun, dolu: DoluSaatler, ms: number): number[] {
  return dilimler(t, kortId, gun, dolu, ms).flatMap((d) => d.saatler.filter((s) => !s.dolu).map((s) => s.saat));
}

/** Tesisin en az kiralama süresini karşılayan boşluklardaki saatler. */
export function kiralanabilir(bos: number[], enAz: number): number[] {
  const kume = new Set(bos);
  return bos.filter((x) => {
    let [bas, son] = [x, x];
    while (kume.has(bas - 1)) bas -= 1;
    while (kume.has(son + 1)) son += 1;
    return son - bas + 1 >= enAz;
  });
}

/** Tesisin en yakın kiralanabilir saati; enErken: en az bu kadar saat sonrası. */
export async function enYakinBos(t: Tesis, dolu: (gun: Gun) => DoluSaatler | Promise<DoluSaatler>, ms: number, enErken: number): Promise<EnYakin> {
  for (const gun of gunListesi(ms)) {
    const saatler = await dolu(gun);
    const bos = t.kortlar.flatMap((k) => kiralanabilir(bosSaatler(t, k.id, gun, saatler, enErken > 0 ? ms + enErken * 3_600_000 - 1 : ms), t.enAzSure));
    if (bos.length > 0) return { gun, saat: Math.min(...bos) };
  }
  return null;
}

export const ZEMIN_ADI = { toprak: 'Toprak', sert: 'Sert zemin', cim: 'Çim' } as const;
export const kortNotu = (k: Pick<Kort, 'zemin' | 'kapali'>) => `${ZEMIN_ADI[k.zemin]}, ${k.kapali ? 'kapalı' : 'açık hava'}`;

export function eslesir(t: Tesis, arama: string): boolean {
  const metin = sade(`${t.ad} ${t.semt} ${t.sehir}`);
  return sade(arama).split(/\s+/).every((k) => metin.includes(k));
}
