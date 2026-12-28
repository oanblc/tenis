import { davetliler } from '@/davet/ornekServis';
import type { Depo } from '@/giris/sahteServis';
import type { Koleksiyon } from '@/rezervasyon/koleksiyon';
import { acik, saatleri, type Rezervasyon } from '@/rezervasyon/kurallar';

import type { MesgulSaatler } from './macServisi';

/** Açık rezervasyon, ders ve davetler; ekranda gösterilmez, yalnızca maç saati seçilirken kullanılır. */
export const mesgulSaatler = (depo: Depo, rezler: Koleksiyon<Rezervasyon>, simdi: () => number): MesgulSaatler => async (telefonlar) => {
  const sonuc = new Map(telefonlar.map((t) => [t, new Set<string>()]));
  if (telefonlar.length === 0) return sonuc;
  for (const r of await rezler.hepsi({ kisi: telefonlar })) {
    if (!acik(r, simdi())) continue;
    for (const telefon of [r.telefon, ...(await davetliler(depo)(r.id)).map((k) => k.telefon)]) for (const x of saatleri(r)) sonuc.get(telefon)?.add(`${r.gun}|${x}`);
  }
  return sonuc;
};
