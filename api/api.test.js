import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { Readable } from 'node:stream';

import { ayarOku } from './ayar.js';
import { depo as s3Depo } from './depo.js';
import { EN_COK, medya } from './medya.js';
import { uygulama } from './uygulama.js';
import { geriYukle, gunlukYedek } from './yedek.js';

const uyar = (k, f) => Object.entries(f).every(([a, v]) => (v && typeof v === 'object' ? k[a] < v.$lt : k[a] === v));
function sahteKoleksiyon(kayitlar = []) {
  const bul = (f = {}) => kayitlar.filter((k) => uyar(k, f));
  return {
    kayitlar,
    findOne: async (f) => bul(f)[0] ?? null,
    countDocuments: async (f) => bul(f).length,
    insertOne: async (k) => void kayitlar.push(k),
    updateOne: async (f, { $set }) => void Object.assign(bul(f)[0], $set),
    deleteOne: async (f) => void kayitlar.splice(kayitlar.indexOf(bul(f)[0]), 1),
    find: (f) => { const d = bul(f); return { sort: () => ({ toArray: async () => d }), toArray: async () => d, [Symbol.asyncIterator]: () => d.values() }; },
  };
}
function sahteDepo() {
  const d = new Map();
  return {
    d, yuklemeBaglantisi: async (k) => `yukle:${k}`, okumaBaglantisi: async (k) => `oku:${k}`,
    bilgi: async (k) => (d.has(k) ? { boyut: d.get(k).length } : null), sil: async (k) => void d.delete(k),
    dosyaYaz: async (k, yol) => void d.set(k, await readFile(yol)), oku: async (k) => Readable.from([d.get(k)]), liste: async (o) => [...d.keys()].filter((k) => k.startsWith(o)),
  };
}
const sahteDb = (k = {}) => ({ listCollections: () => ({ toArray: async () => Object.keys(k).map((name) => ({ name })) }), collection: (ad) => (k[ad] ??= sahteKoleksiyon()), k });

const anahtar = 'a'.repeat(40);
let kok, sunucu, depo, kol, an = 1000;
before(async () => {
  depo = sahteDepo();
  kol = sahteKoleksiyon();
  sunucu = uygulama({ medya: medya({ koleksiyon: kol, depo, simdi: () => an }), durum: async () => ({ veritabani: true, medya: false }), anahtar });
  await new Promise((r) => sunucu.listen(0, '127.0.0.1', r));
  kok = `http://127.0.0.1:${sunucu.address().port}`;
});
after(() => sunucu.close());
const iste = async (method, yol, veri, yetki = `Bearer ${anahtar}`) => {
  const y = await fetch(kok + yol, { method, headers: { authorization: yetki, ...(veri && { 'content-type': 'application/json' }) }, body: veri && JSON.stringify(veri) });
  return [y.status, await y.json()];
};
const foto = { macId: 'm1', dosyaTuru: 'image/jpeg', boyut: 3 };

test('depolardan biri kapalıysa durum 503 döner', async () => assert.equal((await iste('GET', '/durum'))[0], 503));
test('anahtarsız istek reddedilir', async () => {
  for (const y of ['', 'Bearer x', anahtar]) assert.equal((await iste('POST', '/medya', foto, y))[0], 401);
});
test('geçersiz ve büyük dosyalar reddedilir', async () => {
  for (const x of [{ macId: '../x' }, { macId: { $ne: 1 } }, { dosyaTuru: 'text/html' }, { dosyaTuru: 'constructor' }, { boyut: 0 }, { boyut: '3' }]) assert.equal((await iste('POST', '/medya', { ...foto, ...x }))[0], 400, JSON.stringify(x));
  assert.equal((await iste('POST', '/medya', { ...foto, boyut: 16 * 1024 * 1024 }))[0], 413);
  assert.equal((await iste('POST', '/yok'))[0], 404);
});
test('yükleme, tamamlama, listeleme ve silme', async () => {
  const [kod, b] = await iste('POST', '/medya', foto);
  assert.equal(kod, 201);
  assert.equal((await iste('GET', `/medya/${b.id}`))[0], 404);
  assert.equal((await iste('POST', `/medya/${b.id}/tamam`))[0], 409);
  depo.d.set(b.yukle.slice(6), Buffer.from('abc'));
  assert.equal((await iste('POST', `/medya/${b.id}/tamam`))[0], 200);
  assert.equal((await iste('GET', '/medya?macId=m1'))[1].length, 1);
  assert.equal((await iste('DELETE', `/medya/${b.id}`))[0], 200);
  assert.equal(depo.d.size + kol.kayitlar.length, 0);
});
test('boyutu farklı dosya kaldırılır', async () => {
  const [, b] = await iste('POST', '/medya', foto);
  depo.d.set(b.yukle.slice(6), Buffer.from('abcd'));
  assert.equal((await iste('POST', `/medya/${b.id}/tamam`))[0], 409);
  assert.equal(depo.d.size + kol.kayitlar.length, 0);
});
test('maç başına sınır ve yarım yüklemelerin kaldırılması', async () => {
  for (let i = 0; i < EN_COK; i++) assert.equal((await iste('POST', '/medya', foto))[0], 201);
  assert.equal((await iste('POST', '/medya', foto))[0], 409);
  const m = medya({ koleksiyon: kol, depo, simdi: () => an });
  assert.equal(await m.yarimlariSil(), 0);
  an += 25 * 3_600_000;
  assert.equal(await m.yarimlariSil(), EN_COK);
});
test('yedek günde bir kez alınır, eskisi kaldırılır, geri yüklenir', async () => {
  const y = sahteDepo();
  y.d.set('gunluk/2026-11-01.jsonl.gz', Buffer.from('x'));
  y.d.set('gunluk/2026-12-01.jsonl.gz', Buffer.from('x'));
  const db = sahteDb({ a: sahteKoleksiyon([{ _id: '1', t: new Date(5), n: 1.5 }]), b: sahteKoleksiyon([{ _id: '2', m: 'ğüş\n' }]) });
  const an = Date.parse('2026-12-28T10:00:00Z');
  assert.equal(await gunlukYedek(db, y, an), 'gunluk/2026-12-28.jsonl.gz');
  assert.equal(await gunlukYedek(db, y, an), null);
  assert.deepEqual([...y.d.keys()], ['gunluk/2026-12-01.jsonl.gz', 'gunluk/2026-12-28.jsonl.gz']);
  const hedef = sahteDb();
  assert.equal(await geriYukle(hedef, y, '2026-12-28'), 2);
  assert.equal(hedef.k.a.kayitlar[0].t.getTime(), 5);
  assert.equal(hedef.k.b.kayitlar[0].m, 'ğüş\n');
  await assert.rejects(geriYukle(db, y, '2026-12-28'), /boş/);
});
test('yükleme bağlantısı tür ve boyutu imzalar', async () => {
  const d = s3Depo({ ad: 'b', endpoint: 'https://depo.test', region: 'auto', accessKeyId: 'x', secretAccessKey: 'y' });
  const imzali = new URL(await d.yuklemeBaglantisi('k', 'image/jpeg', 3)).searchParams.get('X-Amz-SignedHeaders');
  assert.match(imzali, /content-length/);
  assert.match(imzali, /content-type/);
});
test('eksik değişkenle açılmaz', () => assert.throws(() => ayarOku({}), /API_ANAHTARI/));
