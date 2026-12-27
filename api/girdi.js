import { Hata } from './hata.js';

const gecersiz = () => new Hata(400, 'gecersiz');

/** Gelen verinin türünü denetler ve yalnızca beklenen alanları alır; veritabanına ve sorgulara başka hiçbir şey geçmez. */
export const metin = (enCok, enAz = 0) => (v) => {
  if (typeof v !== 'string' || v.length > enCok || v.trim().length < enAz) throw gecersiz();
  return v;
};
export const sayi = (enAz, enCok) => (v) => {
  if (!Number.isInteger(v) || v < enAz || v > enCok) throw gecersiz();
  return v;
};
export const ondalik = (enAz, enCok) => (v) => {
  if (!Number.isFinite(v) || v < enAz || v > enCok) throw gecersiz();
  return v;
};
export const evetHayir = (v) => {
  if (typeof v !== 'boolean') throw gecersiz();
  return v;
};
export const biri = (...degerler) => (v) => {
  if (!degerler.includes(v)) throw gecersiz();
  return v;
};
export const kimlikNo = metin(60, 1);
export const gun = (v) => {
  if (typeof v !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(v)) throw gecersiz();
  const d = new Date(`${v}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v) throw gecersiz();
  return v;
};
export const liste = (oge, enCok) => (v) => {
  if (!Array.isArray(v) || v.length > enCok) throw gecersiz();
  return v.map((x) => oge(x));
};
/** İsteğe bağlı alan gönderilmemişse yazılmaz. */
export const varsa = (oge) => Object.assign((v) => oge(v), { istege: true });
export const nesne = (alanlar) => (v) => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw gecersiz();
  const sonuc = {};
  for (const [ad, oge] of Object.entries(alanlar)) {
    const deger = Object.hasOwn(v, ad) ? v[ad] : undefined;
    if (deger === undefined && oge.istege) continue;
    sonuc[ad] = oge(deger);
  }
  return sonuc;
};
/** Yalnızca gönderilen alanlar. */
export const kismi = (alanlar) => nesne(Object.fromEntries(Object.entries(alanlar).map(([ad, oge]) => [ad, varsa(oge)])));
