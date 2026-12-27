import { randomUUID } from 'node:crypto';

const MB = 1024 * 1024;
export const EN_COK = 20;
const TURLER = {
  'image/jpeg': { tur: 'foto', uzanti: 'jpg', sinir: 15 * MB },
  'image/png': { tur: 'foto', uzanti: 'png', sinir: 15 * MB },
  'image/heic': { tur: 'foto', uzanti: 'heic', sinir: 15 * MB },
  'video/mp4': { tur: 'video', uzanti: 'mp4', sinir: 150 * MB },
  'video/quicktime': { tur: 'video', uzanti: 'mov', sinir: 150 * MB },
};
const YARIM_MS = 24 * 3_600_000;

export class Hata extends Error {
  constructor(durum, kod) {
    super(kod);
    this.durum = durum;
  }
}

/** Dosyanın kendisi depoda, kaydı veritabanında durur. */
export function medya({ koleksiyon, depo, simdi = Date.now }) {
  const bul = async (_id, kosul = {}) => {
    const m = await koleksiyon.findOne({ _id, ...kosul });
    if (!m) throw new Hata(404, 'yok');
    return m;
  };
  const kaldir = async (m) => {
    await depo.sil(m.anahtar);
    await koleksiyon.deleteOne({ _id: m._id });
  };
  const gorunum = async (m) => ({ id: m._id, macId: m.macId, tur: m.tur, boyut: m.boyut, zaman: m.zaman, adres: await depo.okumaBaglantisi(m.anahtar) });

  return {
    async baslat({ macId, dosyaTuru, boyut }) {
      const t = Object.hasOwn(TURLER, dosyaTuru) ? TURLER[dosyaTuru] : null;
      if (typeof macId !== 'string' || !/^[\w-]{1,64}$/.test(macId) || !t || !Number.isInteger(boyut) || boyut < 1) throw new Hata(400, 'gecersiz');
      if (boyut > t.sinir) throw new Hata(413, 'buyuk');
      if ((await koleksiyon.countDocuments({ macId })) >= EN_COK) throw new Hata(409, 'sinir');
      const _id = randomUUID();
      const anahtar = `mac/${macId}/${_id}.${t.uzanti}`;
      const yukle = await depo.yuklemeBaglantisi(anahtar, dosyaTuru, boyut);
      await koleksiyon.insertOne({ _id, macId, tur: t.tur, dosyaTuru, boyut, anahtar, durum: 'bekliyor', zaman: simdi() });
      return { id: _id, yukle, basliklar: { 'Content-Type': dosyaTuru } };
    },
    async tamamla(id) {
      const m = await bul(id);
      const d = await depo.bilgi(m.anahtar);
      if (!d) throw new Hata(409, 'yuklenmedi');
      if (d.boyut !== m.boyut) {
        await kaldir(m);
        throw new Hata(409, 'boyut-farkli');
      }
      await koleksiyon.updateOne({ _id: id }, { $set: { durum: 'hazir' } });
      return gorunum(m);
    },
    oku: async (id) => gorunum(await bul(id, { durum: 'hazir' })),
    liste: async (macId) => Promise.all((await koleksiyon.find({ macId, durum: 'hazir' }).sort({ zaman: 1 }).toArray()).map(gorunum)),
    sil: async (id) => kaldir(await bul(id)),
    /** Bir gün içinde tamamlanmayan yüklemeleri kaldırır. */
    async yarimlariSil() {
      const eski = await koleksiyon.find({ durum: 'bekliyor', zaman: { $lt: simdi() - YARIM_MS } }).toArray();
      for (const m of eski) await kaldir(m);
      return eski.length;
    },
  };
}
