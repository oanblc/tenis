import { randomBytes } from 'node:crypto';

import { evetHayir, kimlikNo, metin, nesne } from './girdi.js';
import { Hata } from './hata.js';

/** Skor sayfasında birlikte gösterilen haber sayısı. */
export const EN_COK_HABER = 6;
const HABER = nesne({ baslik: metin(80, 3), metin: metin(600, 10), turnuvaId: (v) => (v === null ? null : kimlikNo(v)), yayinda: evetHayir });

/** Herkese açık haberler; turnuva bağlantısı yalnızca turnuva yayındayken verilir. */
export async function acikHaberler(haberler, turnuvalar) {
  if (!haberler) return [];
  const liste = await haberler.find({ yayinda: true }).sort({ zaman: -1 }).limit(EN_COK_HABER).toArray();
  return liste.map((x) => {
    const t = turnuvalar.find((y) => y.id === x.turnuvaId);
    return { id: x._id, baslik: x.baslik, metin: x.metin, zaman: x.zaman.getTime(), ...(t ? { turnuva: { id: t.id, ad: t.ad } } : {}) };
  });
}

/** Panelin haber işlemleri. kaydet: işlem kaydı yazar. */
export function haberIslemleri({ haberler, turnuvalar, kaydet, simdi }) {
  const oku = async (id) => {
    const x = await haberler.findOne({ _id: kimlikNo(id) });
    if (!x) throw new Hata(404, 'yok');
    return x;
  };
  return {
    async haberler() {
      const [liste, tur] = await Promise.all([haberler.find({}).sort({ zaman: -1 }).toArray(), turnuvalar.find({ webde: true }).toArray()]);
      return {
        enCok: EN_COK_HABER,
        haberler: liste.map(({ _id, ...x }) => ({ id: _id, ...x })),
        turnuvalar: tur.filter((t) => !t.iptal).sort((a, b) => b.bas.localeCompare(a.bas)).map((t) => ({ id: t._id, ad: t.ad })),
      };
    },
    /** Haberin tarihi, ilk yayımlandığı andır; sonraki düzeltmeler sırasını değiştirmez. */
    async haberKaydet(kisi, id, veri) {
      const v = HABER(veri);
      const yeni = { ...v, baslik: v.baslik.trim(), metin: v.metin.trim() };
      if (yeni.turnuvaId && !(await turnuvalar.findOne({ _id: yeni.turnuvaId }))) throw new Hata(400, 'gecersiz');
      const eski = id === null ? null : await oku(id);
      const an = new Date(simdi());
      const yayinlandi = Boolean(eski?.yayinlandi || yeni.yayinda);
      if (eski) await haberler.updateOne({ _id: eski._id }, { $set: { ...yeni, yayinlandi, zaman: yeni.yayinda && !eski.yayinlandi ? an : eski.zaman } });
      else await haberler.insertOne({ _id: `h-${randomBytes(8).toString('hex')}`, ...yeni, yayinlandi, zaman: an });
      const islem = yeni.yayinda && !eski?.yayinda ? 'Haber yayımlandı' : eski?.yayinda && !yeni.yayinda ? 'Haber yayından kaldırıldı' : eski ? 'Haber güncellendi' : 'Haber taslağı oluşturuldu';
      await kaydet(kisi, islem, yeni.baslik);
    },
    async haberSil(kisi, id) {
      const x = await oku(id);
      await haberler.deleteOne({ _id: x._id });
      await kaydet(kisi, 'Haber silindi', x.baslik);
    },
  };
}
