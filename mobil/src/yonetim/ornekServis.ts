import type { Koleksiyon } from '@/rezervasyon/koleksiyon';
import { RezervasyonHatasi } from '@/rezervasyon/kurallar';
import type { TesisKaydi } from '@/tesis/ornekServis';
import type { Dogrulama, TesisServisi } from '@/tesis/tipler';

import { NEDEN_SINIRI, type Basvuru, type YonetimServisi } from './kurallar';

/** Uydurma platform yöneticisi. */
export const YONETICI = { telefon: '5550000099', ad: 'Ece Duman' };

export function yoneticiDenetle(telefon: string): void {
  if (telefon !== YONETICI.telefon) throw new RezervasyonHatasi('degistirilemez', 'Bu işlem için platform yöneticisi yetkisi gerekmektedir.');
}

export type TesisSahipligi = Pick<TesisKaydi, 'id' | 'yetkili' | 'dogrulama'>;

type Ic = { tesisler: () => TesisServisi; sirayla<T>(is: () => Promise<T>): Promise<T>; kayitlar: Koleksiyon<TesisSahipligi> };

export function ornekYonetim({ tesisler, sirayla, kayitlar }: Ic): YonetimServisi {
  const denetle = yoneticiDenetle;
  const ac = async (k: TesisSahipligi): Promise<Basvuru | null> => {
    const tesis = await tesisler().tesis(k.id);
    return tesis && k.yetkili ? { tesis, yetkili: k.yetkili, dogrulama: k.dogrulama ?? { durum: 'bekliyor' } } : null;
  };
  const degistir = (telefon: string, id: string, dogrulama: Dogrulama) =>
    sirayla(async () => {
      denetle(telefon);
      const k = await kayitlar.oku(id);
      if (!k) throw new RezervasyonHatasi('gecersiz', 'Tesis bulunamadı.');
      await kayitlar.yaz({ ...k, dogrulama });
    });
  return {
    async basvurular(telefon) {
      denetle(telefon);
      return (await Promise.all((await kayitlar.hepsi()).reverse().map(ac))).filter((b) => b !== null);
    },
    async basvuru(telefon, id) {
      denetle(telefon);
      const k = await kayitlar.oku(id);
      return k && ac(k);
    },
    onayla: (telefon, id) => degistir(telefon, id, { durum: 'onayli' }),
    async duzeltmeIste(telefon, id, neden) {
      const metin = neden.trim();
      if (metin.length < 5 || metin.length > NEDEN_SINIRI) throw new RezervasyonHatasi('gecersiz', 'Tesis yetkilisine iletilecek açıklama belirtilmelidir.');
      await degistir(telefon, id, { durum: 'duzeltme', neden: metin });
    },
  };
}
