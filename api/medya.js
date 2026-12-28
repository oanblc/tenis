import { randomUUID } from 'node:crypto';

import { Hata } from './hata.js';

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
/** İmzalı adres bir saat geçerlidir. */
const ADRES_MS = 30 * 60_000;
const EN_COK_ADRES = 5_000;

/** Dosyanın kendisi depoda, kaydı veritabanında durur. */
export function medya({ koleksiyon, depo, simdi = Date.now }) {
  const bul = async (_id, kosul = {}) => {
    const m = await koleksiyon.findOne({ _id, ...kosul });
    if (!m) throw new Hata(404, 'yok');
    return m;
  };
  const kaldir = async (m) => {
    // Depoya ulaşılamazsa dosya, saatlik bakımda yeniden kaldırılır.
    await koleksiyon.updateOne({ _id: m._id }, { $set: { durum: 'siliniyor' } });
    await depo.sil(m.anahtar);
    await koleksiyon.deleteOne({ _id: m._id });
  };
  /** Aynı fotoğraf her bakışta yeniden indirilmesin diye adres bir süre aynı kalır. */
  const adresler = new Map();
  const adres = async (m) => {
    const x = adresler.get(m._id);
    if (x && simdi() - x.zaman < ADRES_MS) return x.adres;
    if (adresler.size >= EN_COK_ADRES) adresler.clear();
    const yeni = await depo.okumaBaglantisi(m.anahtar);
    adresler.set(m._id, { adres: yeni, zaman: simdi() });
    return yeni;
  };
  const gorunum = async (m) => ({ id: m._id, macId: m.macId, tur: m.tur, boyut: m.boyut, zaman: m.zaman, adres: await depo.okumaBaglantisi(m.anahtar) });

  return {
    /** sahip: dosyayı yükleyen kişinin numarası. */
    async baslat({ macId, dosyaTuru, boyut, sahip }) {
      const t = Object.hasOwn(TURLER, dosyaTuru) ? TURLER[dosyaTuru] : null;
      if (typeof macId !== 'string' || !/^[\w-]{1,64}$/.test(macId) || !t || !Number.isInteger(boyut) || boyut < 1) throw new Hata(400, 'gecersiz');
      if (boyut > t.sinir) throw new Hata(413, 'buyuk');
      if ((await koleksiyon.countDocuments({ macId })) >= EN_COK) throw new Hata(409, 'sinir');
      const _id = randomUUID();
      const anahtar = `mac/${macId}/${_id}.${t.uzanti}`;
      const yukle = await depo.yuklemeBaglantisi(anahtar, dosyaTuru, boyut);
      await koleksiyon.insertOne({ _id, macId, tur: t.tur, dosyaTuru, boyut, anahtar, durum: 'bekliyor', zaman: simdi(), ...(sahip ? { sahip } : {}) });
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
    /** Yüklenmesi tamamlanmamış dosyanın kaydı. */
    bekleyen: (id) => koleksiyon.findOne({ _id: id, durum: 'bekliyor' }),
    /** Dosya numarasına göre okuma adresleri; bulunmayan dosya yer almaz. */
    adresler: async (idler) => new Map(idler.length === 0 ? [] : await Promise.all((await koleksiyon.find({ _id: { $in: idler }, durum: 'hazir' }).toArray()).map(async (m) => [m._id, await adres(m)]))),
    /** Bir gün içinde tamamlanmayan yüklemeleri kaldırır. */
    async yarimlariSil() {
      const eski = await koleksiyon.find({ $or: [{ durum: 'bekliyor', zaman: { $lt: simdi() - YARIM_MS } }, { durum: 'siliniyor' }] }).toArray();
      for (const m of eski) await kaldir(m);
      return eski.length;
    },
  };
}
