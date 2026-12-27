import { randomInt, randomUUID } from 'node:crypto';

import { Hata } from './hata.js';

const KILIT_MS = 30_000;
const BEKLE_MS = 10_000;

/** Aynı addaki işler birbirini bekler; yayın yenilenirken iki sunucu birlikte çalışsa da sıra bozulmaz. */
export function kilit(kilitler) {
  const kuyruk = new Map();
  async function calistir(ad, is) {
    const sahip = randomUUID();
    const son = Date.now() + BEKLE_MS;
    for (;;) {
      const alindi = await kilitler.insertOne({ _id: ad, sahip, bitis: Date.now() + KILIT_MS }).then(() => true, (e) => { if (e.code === 11000) return false; throw e; });
      if (alindi) break;
      await kilitler.deleteOne({ _id: ad, bitis: { $lt: Date.now() } });
      if (Date.now() > son) throw new Hata(503, 'mesgul');
      await new Promise((r) => setTimeout(r, 15 + randomInt(30)));
    }
    try {
      return await is();
    } finally {
      await kilitler.deleteOne({ _id: ad, sahip });
    }
  }
  /** Bu sunucudaki işler geliş sırasıyla ilerler, veritabanındaki kilit yalnızca diğer sunucuyla yarışır. */
  return function sirayla(ad, is) {
    const sonuc = (kuyruk.get(ad) ?? Promise.resolve()).then(() => calistir(ad, is));
    const bitti = sonuc.then(() => {}, () => {});
    kuyruk.set(ad, bitti);
    void bitti.then(() => { if (kuyruk.get(ad) === bitti) kuyruk.delete(ad); });
    return sonuc;
  };
}
