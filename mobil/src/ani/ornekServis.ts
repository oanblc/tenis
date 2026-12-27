import { davetliler } from '@/davet/ornekServis';
import type { Depo } from '@/giris/sahteServis';
import { UNUTULAN_MS, macDurumu, skorHesapla, skorYazisi, type Mac } from '@/mac/kurallar';
import { koleksiyon } from '@/rezervasyon/koleksiyon';
import { RezervasyonHatasi, type Kisi } from '@/rezervasyon/kurallar';

import { EN_COK_ANI, EN_UZUN_VIDEO_SN, type AniServisi, type AniTuru, type MacAnilari } from './kurallar';

export type Ani = { id: string; macId: string; ceken: Kisi; tur: AniTuru; dosya: string; sure?: number; zaman: number };
type Ic = { depo: Depo; simdi: () => number; sirayla<T>(is: () => Promise<T>): Promise<T>; dosyaSil(dosya: string): void };

const hata = (metin: string) => new RezervasyonHatasi('degistirilemez', metin);
/** Maç bittikten sonra kort çevresinde de çekim yapılabilir. */
const cekilebilir = (m: Mac, ms: number) => macDurumu(m, ms) === 'devam' || ms < m.sureSonu + UNUTULAN_MS;

export function ornekAni({ depo, simdi, sirayla, dosyaSil }: Ic): AniServisi {
  const maclar = koleksiyon<Mac>(depo, 'mac');
  const anilar = koleksiyon<Ani>(depo, 'ani');

  /** null: kişi maça katılmamış. */
  const rol = async (m: Mac, telefon: string): Promise<'oyuncu' | 'izleyici' | null> => {
    if ([m.sahip.telefon, m.rakipTelefon, ...(m.taraflar ?? []).map((k) => k.telefon)].includes(telefon)) return 'oyuncu';
    if (!m.basladi && (await davetliler(depo)(m.rezId)).some((k) => k.telefon === telefon)) return 'oyuncu';
    const katilan = JSON.parse((await depo.oku(`mackatilan_${m.id}`)) ?? '[]') as Kisi[];
    return katilan.some((k) => k.telefon === telefon) ? 'izleyici' : null;
  };

  const gorunen = async (m: Mac, telefon: string, hepsi: Ani[]): Promise<MacAnilari | null> => {
    const r = await rol(m, telefon);
    if (!r) return null;
    const buMac = hepsi.filter((a) => a.macId === m.id);
    const oyuncu = r === 'oyuncu';
    return {
      macId: m.id, gun: m.yer.gun, saat: m.yer.saat, tesisAd: m.yer.tesisAd,
      oyuncular: m.taraflar ? [m.taraflar[0].ad, m.taraflar[1].ad] : [m.sahip.ad, m.rakip],
      skor: m.sayilar === '' ? '' : skorYazisi(skorHesapla(m.format, m.ilkServis, m.sayilar)),
      anilar: buMac
        .filter((a) => oyuncu || a.ceken.telefon === telefon)
        .map(({ id, tur, dosya, sure, zaman, ceken }) => ({ id, tur, dosya, sure, zaman, cekenAd: ceken.ad })),
      oyuncu,
      kalan: cekilebilir(m, simdi()) ? Math.max(0, EN_COK_ANI - buMac.length) : 0,
    };
  };

  return {
    async mac(telefon, macId) {
      const m = await maclar.oku(macId);
      return m && gorunen(m, telefon, await anilar.hepsi());
    },
    async liste(telefon) {
      const hepsi = await anilar.hepsi();
      const olan = new Set(hepsi.map((a) => a.macId));
      const liste = await Promise.all((await maclar.hepsi()).filter((m) => olan.has(m.id)).map((m) => gorunen(m, telefon, hepsi)));
      return liste.filter((x) => x !== null && x.anilar.length > 0).reverse() as MacAnilari[];
    },
    ekle: (kisi, macId, { tur, dosya, sure }) =>
      sirayla(async () => {
        const m = await maclar.oku(macId);
        if (!m || !(await rol(m, kisi.telefon))) throw hata('Anı ekleyebilmek için maça katılmanız gerekmektedir.');
        if (!cekilebilir(m, simdi())) throw hata('Bu maç için çekim süresi sona ermiştir.');
        if ((await anilar.hepsi()).filter((a) => a.macId === macId).length >= EN_COK_ANI) throw new RezervasyonHatasi('sinir', `Bir maça en fazla ${EN_COK_ANI} fotoğraf ve video eklenebilir.`);
        const a = await anilar.ekle((id) => ({
          id, macId, ceken: { telefon: kisi.telefon, ad: kisi.ad }, tur, dosya, zaman: simdi(),
          ...(tur === 'video' && { sure: Math.min(EN_UZUN_VIDEO_SN, Math.max(1, Math.round(sure ?? 1))) }),
        }));
        return a.id;
      }),
    sil: (telefon, id) =>
      sirayla(async () => {
        const a = await anilar.oku(id);
        const m = a && (await maclar.oku(a.macId));
        if (!a || !m || (a.ceken.telefon !== telefon && (await rol(m, telefon)) !== 'oyuncu')) throw hata('Bu çekimi yalnızca çeken kişi veya maçın oyuncuları kaldırabilir.');
        await depo.yaz(`ani_${id}`, 'null');
        dosyaSil(a.dosya);
      }),
  };
}
