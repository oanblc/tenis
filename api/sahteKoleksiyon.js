/** Yalnızca denemelerde: MongoDB koleksiyonunun kullanılan bölümünü bellekte taklit eder. */
const say = (x) => (x instanceof Date ? x.getTime() : x);
/** Dizideki kayıtların alanı, bütün değerlerin dizisidir. */
const al = (k, yol) => yol.split('.').reduce((x, a) => (Array.isArray(x) && !/^\d+$/.test(a) ? x.map((y) => y?.[a]) : x?.[a]), k);
const KOSUL = { $lt: (x, y) => x < y, $gt: (x, y) => x > y, $gte: (x, y) => x >= y, $lte: (x, y) => x <= y, $in: (x, y) => y.includes(x), $regex: (x, y) => y.test(x), $exists: (x, y) => (x !== undefined) === y };
const uyar = (k, f) => Object.entries(f).every(([a, v]) => {
  if (a === '$or') return v.some((g) => uyar(k, g));
  const deger = al(k, a);
  const denk = (kosul) => (Array.isArray(deger) ? deger.some((x) => kosul(say(x))) : kosul(say(deger)));
  return v && Object.getPrototypeOf(v) === Object.prototype ? Object.entries(v).every(([o, y]) => denk((x) => KOSUL[o](x, say(y)))) : denk((x) => x === v);
});
const kopya = (k) => (k ? structuredClone(k) : null);

/** tekil: aynı değerin ikinci kez yazılamayacağı alanlar. */
export function sahteKoleksiyon(kayitlar = [], tekil = ['_id']) {
  const bul = (f = {}) => kayitlar.filter((k) => uyar(k, f));
  const ekle = (k) => {
    if (tekil.some((a) => al(k, a) !== undefined && kayitlar.some((x) => al(x, a) === al(k, a)))) throw Object.assign(new Error('çakışma'), { code: 11000 });
    kayitlar.push(kopya(k));
  };
  const isle = (k, { $set = {}, $inc = {} }) => {
    for (const [yol, d] of Object.entries($set)) {
      const p = yol.split('.');
      p.slice(0, -1).reduce((x, a) => (x[a] ??= {}), k)[p.at(-1)] = kopya(d) ?? d;
    }
    for (const [a, n] of Object.entries($inc)) k[a] = (k[a] ?? 0) + n;
  };
  const sil = (k) => k && kayitlar.splice(kayitlar.indexOf(k), 1);
  return {
    kayitlar,
    findOne: async (f) => kopya(bul(f)[0]),
    countDocuments: async (f) => bul(f).length,
    insertOne: async (k) => ekle(k),
    updateOne: async (f, islem, { upsert } = {}) => {
      const k = bul(f)[0];
      if (k) isle(k, islem);
      else if (upsert) ekle({ ...f, ...islem.$set });
      return { matchedCount: k ? 1 : 0, modifiedCount: k ? 1 : 0 };
    },
    replaceOne: async (f, yeni, { upsert } = {}) => { const k = bul(f)[0]; if (!k && upsert) return ekle({ ...f, ...yeni }); if (k) { for (const a of Object.keys(k)) if (a !== '_id') delete k[a]; Object.assign(k, kopya(yeni)); } },
    updateMany: async (f, islem) => bul(f).forEach((k) => isle(k, islem)),
    findOneAndUpdate: async (f, islem, { upsert, returnDocument } = {}) => {
      if (upsert && !bul(f)[0]) ekle({ ...f });
      const k = bul(f)[0];
      const once = kopya(k);
      if (k) isle(k, islem);
      return returnDocument === 'after' ? kopya(k) : once;
    },
    findOneAndDelete: async (f) => { const k = bul(f)[0]; sil(k); return k ?? null; },
    deleteOne: async (f) => void sil(bul(f)[0]),
    deleteMany: async (f) => bul(f).forEach(sil),
    find: (f) => { const d = bul(f).map(kopya); const imlec = { sort: (s) => { const [[a, yon]] = Object.entries(s); d.sort((x, y) => (say(al(x, a)) < say(al(y, a)) ? -yon : yon)); return imlec; }, skip: (n) => { d.splice(0, n); return imlec; }, limit: (n) => { d.splice(n); return imlec; }, toArray: async () => d, [Symbol.asyncIterator]: () => d.values() }; return imlec; },
  };
}

/** Rezervasyon dışındaki kayıt koleksiyonlarının boş hâli. */
export const sahteSosyal = () => ({
  profiller: sahteKoleksiyon([], ['_id', 'telefon']), ...Object.fromEntries(['maclar', 'teklifler', 'takipler', 'sikayetler', 'bildirimler', 'degerler', 'cihazlar', 'paketler', 'turnuvalar', 'turnuvaKayitlari', 'turnuvaMaclari', 'anilar'].map((ad) => [ad, sahteKoleksiyon()])),
});
