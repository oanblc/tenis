import type { Depo } from '@/giris/sahteServis';
import { UNUTULAN_MS, macDurumu, skorHesapla, skorYazisi, type MacGorunumu, type MacServisi } from '@/mac/kurallar';
import { koleksiyon } from '@/rezervasyon/koleksiyon';
import { RezervasyonHatasi, type Kisi } from '@/rezervasyon/kurallar';

import { EN_COK_ANI, EN_UZUN_VIDEO_SN, type AniServisi, type AniTuru, type MacAnilari } from './kurallar';

export type Ani = { id: string; macId: string; ceken: Kisi; tur: AniTuru; dosya: string; sure?: number; zaman: number };
type Ic = { depo: Depo; simdi: () => number; sirayla<T>(is: () => Promise<T>): Promise<T>; dosyaSil(dosya: string): void; /** Sunucudaki maçların anıları da telefonda durur; maç bilgisi, maçın bulunduğu yerden okunur. */ maclar(): Pick<MacServisi, 'mac' | 'maclar'> };

const hata = (metin: string) => new RezervasyonHatasi('degistirilemez', metin);
/** Maç bittikten sonra kort çevresinde de çekim yapılabilir. */
const cekilebilir = (m: MacGorunumu, ms: number) => macDurumu(m, ms) === 'devam' || ms < m.sureSonu + UNUTULAN_MS;

export function ornekAni({ depo, simdi, sirayla, dosyaSil, maclar }: Ic): AniServisi {
  const anilar = koleksiyon<Ani>(depo, 'ani');

  const gorunen = (m: MacGorunumu, telefon: string, hepsi: Ani[]): MacAnilari => {
    const buMac = hepsi.filter((a) => a.macId === m.id);
    const { oyuncu } = m;
    return {
      macId: m.id, gun: m.yer.gun, saat: m.yer.saat, tesisAd: m.yer.tesisAd,
      oyuncular: m.oyuncular,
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
      const m = await maclar().mac(telefon, macId);
      return m && gorunen(m, telefon, await anilar.hepsi({ macId }));
    },
    async liste(telefon) {
      const kendi = await maclar().maclar(telefon);
      if (kendi.length === 0) return [];
      const hepsi = await anilar.hepsi({ macId: kendi.map((m) => m.id) });
      const olan = new Set(hepsi.map((a) => a.macId));
      return kendi.filter((m) => olan.has(m.id)).map((m) => gorunen(m, telefon, hepsi)).filter((x) => x.anilar.length > 0);
    },
    ekle: (kisi, macId, { tur, dosya, sure }) =>
      sirayla(async () => {
        const m = await maclar().mac(kisi.telefon, macId);
        if (!m) throw hata('Anı ekleyebilmek için maça katılmanız gerekmektedir.');
        if (!cekilebilir(m, simdi())) throw hata('Bu maç için çekim süresi sona ermiştir.');
        if ((await anilar.hepsi({ macId })).filter((a) => a.macId === macId).length >= EN_COK_ANI) throw new RezervasyonHatasi('sinir', `Bir maça en fazla ${EN_COK_ANI} fotoğraf ve video eklenebilir.`);
        const a = await anilar.ekle((id) => ({
          id, macId, ceken: { telefon: kisi.telefon, ad: kisi.ad }, tur, dosya, zaman: simdi(),
          ...(tur === 'video' && { sure: Math.min(EN_UZUN_VIDEO_SN, Math.max(1, Math.round(sure ?? 1))) }),
        }));
        return a.id;
      }),
    sil: (telefon, id) =>
      sirayla(async () => {
        const a = await anilar.oku(id);
        const m = a && (await maclar().mac(telefon, a.macId));
        if (!a || !m || (a.ceken.telefon !== telefon && !m.oyuncu)) throw hata('Bu çekimi yalnızca çeken kişi veya maçın oyuncuları kaldırabilir.');
        await anilar.sil(id);
        dosyaSil(a.dosya);
      }),
  };
}
