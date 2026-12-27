import { AsyncLocalStorage } from 'node:async_hooks';
import { randomBytes } from 'node:crypto';

/** Uygulama, sunucudaki kayıtları telefondaki örneklerden bu ön ekle ayırır. */
export const yeniNo = () => `s-${randomBytes(8).toString('hex')}`;
const GUN_MS = 24 * 3_600_000;
/** Bildirimler listede 30 gün gösterilir. */
const BILDIRIM_MS = 35 * GUN_MS;
const cakisma = (e) => e.code === 11000;
const dizi = (x) => (Array.isArray(x) ? x : [x]);

export async function kayitDizinleri({ maclar, teklifler, profiller, takipler, sikayetler, bildirimler, degerler, cihazlar }) {
  await Promise.all([
    maclar.createIndex({ 'sahip.telefon': 1 }), maclar.createIndex({ rakipTelefon: 1 }), maclar.createIndex({ 'taraflar.telefon': 1 }),
    maclar.createIndex({ rezId: 1 }), maclar.createIndex({ kod: 1 }), maclar.createIndex({ sureSonu: 1 }),
    teklifler.createIndex({ 'gonderen.telefon': 1 }), teklifler.createIndex({ 'alan.telefon': 1 }), teklifler.createIndex({ 'gonderen.no': 1 }), teklifler.createIndex({ 'alan.no': 1 }), teklifler.createIndex({ durum: 1, sonYanit: 1 }),
    profiller.createIndex({ telefon: 1 }, { unique: true, partialFilterExpression: { telefon: { $gt: '' } } }), profiller.createIndex({ sehir: 1 }),
    takipler.createIndex({ telefon: 1 }), takipler.createIndex({ suruyor: 1 }),
    sikayetler.createIndex({ 'sikayetci.telefon': 1 }), sikayetler.createIndex({ 'edilen.no': 1 }), sikayetler.createIndex({ 'edilen.telefon': 1 }),
    bildirimler.createIndex({ hedef: 1, sira: 1 }), bildirimler.createIndex({ hedef: 1, tekil: 1 }, { unique: true, partialFilterExpression: { tekil: { $exists: true } } }), bildirimler.createIndex({ bitis: 1 }, { expireAfterSeconds: 0 }), bildirimler.createIndex({ bekleyen: 1 }, { partialFilterExpression: { bekleyen: true } }),
    degerler.createIndex({ tur: 1, 'deger.kod': 1 }), degerler.createIndex({ tur: 1, 'deger.oyuncular.telefon': 1 }), degerler.createIndex({ tur: 1, 'deger.telefon': 1 }), degerler.createIndex({ bitis: 1 }, { expireAfterSeconds: 0 }),
    cihazlar.createIndex({ telefon: 1 }),
  ]);
}

/**
 * Uygulamadaki kuralların kullandığı depo; kayıtlar telefon yerine veritabanında durur.
 * eklendi: kutuya yeni bildirim yazılınca çağrılır.
 */
export function kayitDeposu({ rezervasyonlar, maclar, teklifler, profiller, takipler, sikayetler, bildirimler, degerler, eklendi = () => {}, simdi = Date.now }) {
  const baglam = new AsyncLocalStorage();
  const not = (anahtar, eski, yeni) => {
    const m = baglam.getStore();
    if (m) m.set(anahtar, { eski: m.has(anahtar) ? m.get(anahtar).eski : eski, yeni });
  };
  let sonSira = 0;
  /** Eklenme sırası; aynı anda eklenenler de ayrı sıra alır. */
  const sira = () => (sonSira = Math.max(sonSira + 1, Date.now() * 1000));

  const idler = async (tur, alan, deger) => (await degerler.find({ tur, [alan]: { $in: dizi(deger) } }).toArray()).map((d) => d.no);
  const taraf = (alanlar, deger) => alanlar.map((a) => ({ [a]: { $in: dizi(deger) } }));
  /** İpucunun veritabanı sorgusu; verilmeyen ipucu daraltmaz. */
  const TURLER = {
    rez2: {
      k: rezervasyonlar, sirala: { gun: 1 },
      async sorgu({ kisi, tesisId, kod }) {
        if (kod) return { _id: { $in: await idler('davet', 'deger.kod', kod) } };
        if (kisi) return { $or: [{ telefon: { $in: dizi(kisi) } }, { _id: { $in: await idler({ $in: ['davet', 'sirali'] }, 'deger.oyuncular.telefon', kisi) } }] };
        return tesisId ? { tesisId } : {};
      },
    },
    mac: {
      k: maclar,
      async sorgu({ kisi, rezId, kod }) {
        if (kod) return { kod };
        if (rezId) return { rezId };
        return kisi ? { $or: [...taraf(['sahip.telefon', 'rakipTelefon', 'taraflar.telefon'], kisi), { _id: { $in: await idler('mackatilan', 'deger.telefon', kisi) } }] } : {};
      },
    },
    teklif: { k: teklifler, sorgu: ({ kisi, no }) => (kisi ? { $or: taraf(['gonderen.telefon', 'alan.telefon'], kisi) } : no ? { $or: taraf(['gonderen.no', 'alan.no'], no) } : {}) },
    profil: { k: profiller, sorgu: ({ kisi, il }) => (kisi ? { telefon: { $in: dizi(kisi) } } : il ? { sehir: il } : {}) },
    takip: { k: takipler, ek: (t) => ({ suruyor: !t.bitti }), sorgu: ({ kisi, suren }) => ({ ...(kisi ? { telefon: { $in: dizi(kisi) } } : {}), ...(suren ? { suruyor: true } : {}) }) },
    sikayet: { k: sikayetler, sorgu: ({ kisi, no }) => (kisi ? { $or: taraf(['sikayetci.telefon', 'edilen.telefon'], kisi) } : no ? { $or: taraf(['sikayetci.no', 'edilen.no'], no) } : {}) },
  };
  const ac = (d) => { if (!d) return null; const { _id, sira: _s, suruyor: _u, ...k } = d; return { id: _id, ...k }; };
  const bosKayit = { oku: async () => null, yaz: async () => {}, hepsi: async () => [], ekle: async () => { throw new Error('Bu kayıt sunucuda henüz tutulmuyor'); }, sil: async () => {} };

  function tur(ad) {
    const { k, ek = () => ({}), sorgu, sirala = { sira: 1 } } = TURLER[ad];
    const oku = async (id) => ac(await k.findOne({ _id: id }));
    return {
      oku,
      async yaz(yeni) {
        const { id, ...alanlar } = yeni;
        const eski = await k.findOne({ _id: id });
        if (!eski) return;
        const temiz = Object.fromEntries(Object.entries(alanlar).filter(([, v]) => v !== undefined));
        await k.replaceOne({ _id: id }, { ...temiz, ...ek(yeni), ...(eski.sira === undefined ? {} : { sira: eski.sira }) });
        not(`${ad}_${id}`, ac(eski), { id, ...temiz });
      },
      hepsi: async (ipucu = {}) => (await k.find(await sorgu(ipucu)).sort(sirala).toArray()).map(ac),
      async ekle(kur) {
        const { id, ...alanlar } = kur(yeniNo());
        const temiz = Object.fromEntries(Object.entries(alanlar).filter(([, v]) => v !== undefined));
        await k.insertOne({ _id: id, ...temiz, ...ek(temiz), sira: sira() });
        not(`${ad}_${id}`, null, { id, ...temiz });
        return { id, ...temiz };
      },
      sil: async (id) => void (await k.deleteOne({ _id: id })),
    };
  }
  /** Bir görünümün bildirimleri. */
  const kutu = (hedef) => {
    const ac_ = ({ _id, hedef: _h, sira: _s, bitis: _b, bekleyen: _w, ...b }) => ({ id: _id, ...b });
    return {
      oku: async (id) => { const b = await bildirimler.findOne({ _id: id, hedef }); return b && ac_(b); },
      yaz: async ({ id, okundu }) => void (await bildirimler.updateOne({ _id: id, hedef }, { $set: { okundu } })),
      hepsi: async ({ tekil } = {}) => (await bildirimler.find({ hedef, ...(tekil ? { tekil } : {}) }).sort({ sira: 1 }).toArray()).map(ac_),
      async ekle(kur) {
        const { id, ...b } = kur(yeniNo());
        try {
          await bildirimler.insertOne({ _id: id, hedef, ...b, sira: sira(), bitis: new Date(simdi() + BILDIRIM_MS) });
        } catch (e) {
          // Aynı olayı iki sunucu birlikte yazmaya çalışmış olabilir.
          if (cakisma(e)) return { id, ...b };
          throw e;
        }
        eklendi(hedef, { id, ...b });
        return { id, ...b };
      },
      sil: async (id) => void (await bildirimler.deleteOne({ _id: id, hedef })),
    };
  };

  const turleri = Object.fromEntries(Object.keys(TURLER).map((ad) => [ad, tur(ad)]));
  return {
    koleksiyon: (ad) => turleri[ad] ?? (ad.startsWith('bil_') ? kutu(ad.slice(4)) : bosKayit),
    async oku(anahtar) {
      const d = await degerler.findOne({ _id: anahtar });
      return d ? JSON.stringify(d.deger) : null;
    },
    async yaz(anahtar, metin) {
      const i = anahtar.indexOf('_');
      const [t, no, deger] = [anahtar.slice(0, i), anahtar.slice(i + 1), JSON.parse(metin)];
      if (t === 'davet') not(anahtar, (await degerler.findOne({ _id: anahtar }))?.deger ?? null, deger);
      if (deger === null) return void (await degerler.deleteOne({ _id: anahtar }));
      // Hatırlatmanın planlandığı an, rezervasyon geçtikten sonra kullanılmaz.
      await degerler.updateOne({ _id: anahtar }, { $set: { tur: t, no, deger, ...(t === 'bilplan' ? { bitis: new Date(simdi() + 60 * GUN_MS) } : {}) } }, { upsert: true });
    },
    /** İşin değiştirdiği kayıtları toplar; iş hata verse de o ana kadarki değişiklikler bildirilir. */
    async izle(is, sonra) {
      if (baglam.getStore()) return is();
      const degisenler = new Map();
      try {
        return await baglam.run(degisenler, is);
      } finally {
        if (degisenler.size > 0) sonra(new Map([...degisenler].map(([a, { eski, yeni }]) => [a, { eski: eski && JSON.stringify(eski), yeni: JSON.stringify(yeni) }])));
      }
    },
    not,
  };
}
