import type { Depo } from '@/giris/sahteServis';
import type { Mac } from '@/mac/kurallar';
import { profilAcik } from '@/rakip/kurallar';
import type { Profil } from '@/rakip/ornekServis';
import { koleksiyon } from '@/rezervasyon/koleksiyon';
import { gunEkle, trSimdi } from '@/tesis/saat';
import type { TesisServisi } from '@/tesis/tipler';
import type { Basvuru, Turnuva } from '@/turnuva/kurallar';
import type { TurnuvaMaci } from '@/turnuva/maclar';

import { TURNUVA_YAYIN_GUN, YAYIN_GUN, oynayanlar, turnuvaYayinda, yayinAyrintisi, yayinMaci, yayinProfili, yayinSirala, yayinTurnuvaMaci, yayinTurnuvasi, type YayinListesi, type YayinProfili, type YayinTurnuvaAyrintisi } from './kurallar';

/** Giriş yapmadan da görülebilen skorlar. */
export interface YayinServisi {
  liste(): Promise<YayinListesi>;
  /** Yayında olmayan turnuvada null. */
  turnuva(id: string): Promise<YayinTurnuvaAyrintisi | null>;
  /** Yayında maçı bulunmayan veya profili kapalı olan oyuncuda null. */
  oyuncu(no: string): Promise<YayinProfili | null>;
}
type Ic = { depo: Depo; simdi: () => number; tesisler: () => Pick<TesisServisi, 'tesis'>; turnuvaMaclari(turnuvaId: string): Promise<TurnuvaMaci[]> };

export function yayinServisi({ depo, simdi, tesisler, turnuvaMaclari }: Ic): YayinServisi {
  const maclar = koleksiyon<Mac>(depo, 'mac');
  const turnuvalar = koleksiyon<Turnuva>(depo, 'turnuva');
  const basvurular = koleksiyon<Basvuru>(depo, 'turnuvakayit');
  const profiller = koleksiyon<Profil>(depo, 'profil');
  const kayitlari = async (id: string) => (await basvurular.hepsi({ turnuvaId: id })).filter((b) => b.turnuvaId === id);
  return {
    async liste() {
      const ms = simdi();
      const { gun } = trSimdi(ms);
      const [tekler, liste] = await Promise.all([maclar.hepsi({ yayinda: true }), turnuvalar.hepsi({ yayinda: true })]);
      const numaralar = [...new Set(tekler.flatMap((m) => oynayanlar(m).filter((x) => x !== undefined && m.yayin?.includes(x)) as string[]))];
      const profilleri = numaralar.length > 0 ? (await profiller.hepsi({ kisi: numaralar })).filter(profilAcik) : [];
      const profilNo = (telefon: string) => profilleri.find((p) => p.telefon === telefon)?.id ?? null;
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
        maclar: yayinSirala([...tekler.map((m) => yayinMaci(m, ms, profilNo)).filter((x) => x !== null), ...turnuva.flatMap((x) => x.maclar)], ms),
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
    async oyuncu(no) {
      const p = await profiller.oku(no);
      if (!p) return null;
      const ms = simdi();
      const yayinda = (await maclar.hepsi({ kisi: p.telefon })).some((m) => yayinMaci(m, ms, (t) => (t === p.telefon ? p.id : null))?.profiller?.includes(p.id));
      return yayinda ? yayinProfili(p) : null;
    },
  };
}
