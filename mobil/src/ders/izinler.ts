import { gunEkle, gunParcala, trSimdi } from '@/tesis/saat';
import type { Gun } from '@/tesis/tipler';

/** Her iki gün de izne dâhildir. */
export type Izin = { bas: Gun; bit: Gun };

export const IZIN_UFKU = 365;
const EN_COK_IZIN = 20;

export const izinli = (izinler: Izin[], gun: Gun) => izinler.some((i) => gun >= i.bas && gun <= i.bit);
/** "26 - 29 Aralık", "30 Aralık - 2 Ocak" ya da tek gün. */
export function izinYaz({ bas, bit }: Izin): string {
  const [a, b] = [gunParcala(bas), gunParcala(bit)];
  return bas === bit ? a.kisaTarih : `${bas.slice(0, 7) === bit.slice(0, 7) ? a.sayi : a.kisaTarih} - ${b.kisaTarih}`;
}

export function izinHatasi({ bas, bit }: Izin, mevcut: Izin[], ms: number): string | null {
  const bugun = trSimdi(ms).gun;
  if (bas > bit || bas < bugun || bit > gunEkle(bugun, IZIN_UFKU)) return 'İzin tarihleri bugünden itibaren bir yıl içinde olmalıdır.';
  if (mevcut.some((i) => bas <= i.bit && bit >= i.bas)) return 'Seçtiğiniz tarihler mevcut bir izninizle çakışmaktadır.';
  return mevcut.length >= EN_COK_IZIN ? `En fazla ${EN_COK_IZIN} izin kaydı eklenebilir.` : null;
}
