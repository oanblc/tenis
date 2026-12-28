import type { Depo } from '@/giris/sahteServis';

/**
 * Listelenecek kayıtları daraltan ipucu. Sunucu veritabanında yalnızca ilgili kayıtları okur; telefondaki depo ipucunu
 * dikkate almaz. Fazla kayıt dönebileceği için çağıran, koşulunu kendisi de uygular.
 */
export type Ipucu = {
  /** Kaydın taraflarından birinin numarası; davetliler ve maça katılanlar da sayılır. */
  kisi?: string | string[];
  /** Tekliflerde ve şikâyetlerde oyuncu profilinin numarası. */
  no?: string | string[];
  tesisId?: string;
  rezId?: string;
  /** Maçın ya da davetin kodu. */
  kod?: string;
  il?: string;
  /** Süren takipler. */
  suren?: true;
  tekil?: string;
  id?: string[];
  gun?: string;
  /** Paketin dersleri. */
  paketId?: string | string[];
  /** Bu antrenörlük kayıtlarının dersleri. */
  hoca?: { tesisId: string; antrenorId: string }[];
  /** Yalnızca dersler. */
  ders?: true;
  turnuvaId?: string | string[];
  macId?: string | string[];
  /** Herkese açık gösterilebilecek kayıtlar. */
  yayinda?: true;
};

export type Koleksiyon<T extends { id: string }> = {
  oku(id: string): Promise<T | null>;
  yaz(k: T): Promise<void>;
  /** Eklenme sırasıyla. */
  hepsi(ipucu?: Ipucu): Promise<T[]>;
  ekle(kur: (id: string) => T): Promise<T>;
  sil(id: string): Promise<void>;
};

/** Anahtar-değer deposunda numaralı kayıtlar; her kayıt ayrı anahtarda durur çünkü SecureStore uzun değerlere uygun değildir. */
export function koleksiyon<T extends { id: string }>(depo: Depo, ad: string): Koleksiyon<T> {
  if (depo.koleksiyon) return depo.koleksiyon<T>(ad);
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
    hepsi: async () => (await Promise.all((await dizin()).map(oku))).filter((k) => k !== null),
    async ekle(kur) {
      const idler = await dizin();
      const k = kur(String(idler.length + 1));
      await yaz(k);
      await depo.yaz(DIZIN, JSON.stringify([...idler, k.id]));
      return k;
    },
    // Numara dizinde kalır; silinen kaydın numarası yeniden kullanılmaz.
    sil: (id) => depo.yaz(`${ad}_${id}`, 'null'),
  };
}
