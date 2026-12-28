import type { Depo } from '@/giris/sahteServis';
import type { Mac } from '@/mac/kurallar';
import { koleksiyon } from '@/rezervasyon/koleksiyon';
import { gunEkle, trSimdi } from '@/tesis/saat';
import type { TesisServisi } from '@/tesis/tipler';
import type { Basvuru, Turnuva } from '@/turnuva/kurallar';
import type { TurnuvaMaci } from '@/turnuva/maclar';

import { TURNUVA_YAYIN_GUN, YAYIN_GUN, turnuvaYayinda, yayinAyrintisi, yayinMaci, yayinSirala, yayinTurnuvaMaci, yayinTurnuvasi, type YayinListesi, type YayinTurnuvaAyrintisi } from './kurallar';

/** Giriş yapmadan da görülebilen skorlar. */
export interface YayinServisi {
  liste(): Promise<YayinListesi>;
  /** Yayında olmayan turnuvada null. */
  turnuva(id: string): Promise<YayinTurnuvaAyrintisi | null>;
}
type Ic = { depo: Depo; simdi: () => number; tesisler: () => Pick<TesisServisi, 'tesis'>; turnuvaMaclari(turnuvaId: string): Promise<TurnuvaMaci[]> };

export function yayinServisi({ depo, simdi, tesisler, turnuvaMaclari }: Ic): YayinServisi {
  const maclar = koleksiyon<Mac>(depo, 'mac');
  const turnuvalar = koleksiyon<Turnuva>(depo, 'turnuva');
  const basvurular = koleksiyon<Basvuru>(depo, 'turnuvakayit');
  const kayitlari = async (id: string) => (await basvurular.hepsi({ turnuvaId: id })).filter((b) => b.turnuvaId === id);
  return {
    async liste() {
      const ms = simdi();
      const { gun } = trSimdi(ms);
      const [tekler, liste] = await Promise.all([maclar.hepsi({ yayinda: true }), turnuvalar.hepsi({ yayinda: true })]);
      const acik = await Promise.all(liste.filter((t) => t.webde && t.bit >= gunEkle(gun, -TURNUVA_YAYIN_GUN)).map(async (t) => {
        const tesis = await tesisler().tesis(t.tesisId);
        if (!tesis || !turnuvaYayinda(t, tesis)) return null;
        const programli = t.program === 'yayinda';
        const [hepsi, kayitlar] = await Promise.all([programli ? turnuvaMaclari(t.id) : [], programli ? kayitlari(t.id) : []]);
        const yakin = hepsi.filter((m) => m.yer && m.yer.gun <= gun && m.yer.gun >= gunEkle(gun, -YAYIN_GUN));
        return { ozet: yayinTurnuvasi(t, tesis, hepsi, ms), maclar: yakin.map((m) => yayinTurnuvaMaci(t, tesis, m, kayitlar, ms)) };
      }));
      const turnuva = acik.filter((x) => x !== null);
      return {
        zaman: ms,
        maclar: yayinSirala([...tekler.map((m) => yayinMaci(m, ms)).filter((x) => x !== null), ...turnuva.flatMap((x) => x.maclar)], ms),
        turnuvalar: turnuva.map((x) => x.ozet),
      };
    },
    async turnuva(id) {
      const t = await turnuvalar.oku(id);
      const tesis = t && (await tesisler().tesis(t.tesisId));
      if (!t || !tesis || !turnuvaYayinda(t, tesis)) return null;
      const [hepsi, kayitlar] = await Promise.all([turnuvaMaclari(id), kayitlari(id)]);
      return yayinAyrintisi(t, tesis, hepsi, kayitlar, simdi());
    },
  };
}
