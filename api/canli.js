import { acikHaberler } from './haber.js';
import { yayinServisi } from './ortak.js';

const SAKLA_MS = 4_000;
const EN_COK = 200;
const NUMARA = /^s-[0-9a-f]{16}$/;

/** Herkese açık skorlar; çok kişi birlikte baktığında veritabanı birkaç saniyede bir okunur. */
export function canliYayin({ depo, tesis, turnuvaMaclari, haberler, simdi = Date.now }) {
  const yayin = yayinServisi({ depo, simdi, tesisler: () => ({ tesis }), turnuvaMaclari });
  const hazir = new Map();
  const sakli = (ad, is) => {
    const x = hazir.get(ad);
    if (x && simdi() - x.zaman < SAKLA_MS && simdi() >= x.zaman) return x.veri;
    if (hazir.size >= EN_COK) hazir.clear();
    const veri = is();
    hazir.set(ad, { zaman: simdi(), veri });
    veri.catch(() => hazir.delete(ad));
    return veri;
  };
  return {
    liste: () => sakli('liste', async () => { const v = await yayin.liste(); return { ...v, haberler: await acikHaberler(haberler, v.turnuvalar) }; }),
    turnuva: async (id) => (NUMARA.test(id) ? sakli(id, () => yayin.turnuva(id)) : null),
    oyuncu: async (no) => (NUMARA.test(no) ? sakli(`oyuncu:${no}`, () => yayin.oyuncu(no)) : null),
  };
}
