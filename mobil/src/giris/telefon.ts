/** Yazılan ya da yapıştırılan numarayı 5XXXXXXXXX biçimine indirir. */
export function telefonSade(yazi: string): string {
  return yazi
    .replace(/\D/g, '')
    .replace(/^(?:00)?90(?=5)/, '')
    .replace(/^0+/, '')
    .slice(0, 10);
}

/** 5321234567 -> 532 123 45 67 */
export function telefonBicimle(sade: string): string {
  return [sade.slice(0, 3), sade.slice(3, 6), sade.slice(6, 8), sade.slice(8, 10)].filter(Boolean).join(' ');
}

export function telefonGecerli(sade: string): boolean {
  return /^5\d{9}$/.test(sade);
}

/** Tesisin iletişim numarası sabit hat, 0850 veya 444'lü numara da olabilir. */
export const tesisTelefonuSade = (yazi: string) => yazi.replace(/\D/g, '').replace(/^(?:00)?90/, '').replace(/^0+/, '').slice(0, 10);
export const tesisTelefonuGecerli = (sade: string) => /^(?:[2-58]\d{9}|444\d{4})$/.test(sade);
export const tesisTelefonuYaz = (sade: string) => (sade.length === 7 ? `${sade.slice(0, 3)} ${sade.slice(3, 5)} ${sade.slice(5)}` : `+90 ${telefonBicimle(sade)}`);
export const aramaBaglantisi = (sade: string) => (sade.length === 7 ? `tel:${sade}` : `tel:+90${sade}`);
