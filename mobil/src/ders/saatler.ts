import type { Gun } from '@/tesis/tipler';

/** bas dahil, bit hariç. */
export type Aralik = { bas: number; bit: number };
/** Pazar 0 olmak üzere haftanın günleri; null, o gün çalışılmadığını belirtir. */
export type HaftaSaatleri = (Aralik | null)[];

/** Ekranda hafta pazartesi başlar. */
export const HAFTA = [1, 2, 3, 4, 5, 6, 0];
export const GUN_ADI = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
export const GUN_KISA = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];

export function saatHatasi(h: HaftaSaatleri): string | null {
  const tam = (n: number) => Number.isInteger(n) && n >= 0 && n <= 24;
  if (h.length !== 7 || !h.every((a) => a === null || (tam(a.bas) && tam(a.bit)))) return 'Çalışma saatleri geçersizdir.';
  const ters = HAFTA.find((g) => h[g] && h[g].bas >= h[g].bit);
  return ters === undefined ? null : `${GUN_ADI[ters]} günü için bitiş saati başlangıç saatinden sonra olmalıdır.`;
}

/** Saat belirtmemiş antrenör, tesisin açık olduğu tüm saatlerde uygundur. */
export function calisiyor(h: HaftaSaatleri | null, gun: Gun, saat: number): boolean {
  if (!h) return true;
  const a = h[new Date(`${gun}T00:00:00Z`).getUTCDay()];
  return Boolean(a && saat >= a.bas && saat < a.bit);
}

export function saatOzeti(h: HaftaSaatleri | null): string {
  if (!h) return 'Tesisin tüm çalışma saatleri';
  const gunler = HAFTA.filter((g) => h[g]);
  return gunler.length === 0 ? 'Çalışma günü tanımlı değil' : gunler.length === 7 ? 'Haftanın her günü' : gunler.map((g) => GUN_KISA[g]).join(', ');
}
