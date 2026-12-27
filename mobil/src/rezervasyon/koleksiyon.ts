import type { Depo } from '@/giris/sahteServis';

/** Anahtar-değer deposunda numaralı kayıtlar; her kayıt ayrı anahtarda durur çünkü SecureStore uzun değerlere uygun değildir. */
export function koleksiyon<T extends { id: string }>(depo: Depo, ad: string) {
  const DIZIN = `${ad}_dizin`;
  const dizin = async () => JSON.parse((await depo.oku(DIZIN)) ?? '[]') as string[];
  const oku = async (id: string) => {
    const kayit = await depo.oku(`${ad}_${id}`);
    return kayit ? (JSON.parse(kayit) as T) : null;
  };
  const yaz = (k: T) => depo.yaz(`${ad}_${k.id}`, JSON.stringify(k));
  return {
    oku,
    yaz,
    hepsi: async (): Promise<T[]> => (await Promise.all((await dizin()).map(oku))).filter((k) => k !== null),
    /** Numarası başka yerde verilmiş kaydı ekler veya günceller. */
    async aktar(k: T): Promise<void> {
      await yaz(k);
      const idler = await dizin();
      if (!idler.includes(k.id)) await depo.yaz(DIZIN, JSON.stringify([...idler, k.id]));
    },
    async ekle(kur: (id: string) => T): Promise<T> {
      const idler = await dizin();
      const k = kur(String(idler.length + 1));
      await yaz(k);
      await depo.yaz(DIZIN, JSON.stringify([...idler, k.id]));
      return k;
    },
  };
}
export type Koleksiyon<T extends { id: string }> = ReturnType<typeof koleksiyon<T>>;
