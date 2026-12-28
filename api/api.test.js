import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { Readable } from 'node:stream';

import { ayarOku } from './ayar.js';
import { depo as s3Depo } from './depo.js';
import { GUNLUK_SINIR, kimlik } from './kimlik.js';
import { BAGLANTI_SINIRI, BILGI_SINIRI, baglantiAnahtari, smsSinirlari } from './smsSinir.js';
import { EN_COK, medya } from './medya.js';
import { sahteKoleksiyon } from './sahteKoleksiyon.js';
import { uygulama } from './uygulama.js';
import { geriYukle, gunlukYedek } from './yedek.js';

function sahteDepo() {
  const d = new Map();
  return {
    d, yuklemeBaglantisi: async (k) => `yukle:${k}`, okumaBaglantisi: async (k) => `oku:${k}`,
    bilgi: async (k) => (d.has(k) ? { boyut: d.get(k).length } : null), sil: async (k) => void d.delete(k),
    dosyaYaz: async (k, yol) => void d.set(k, await readFile(yol)), oku: async (k) => Readable.from([d.get(k)]), liste: async (o) => [...d.keys()].filter((k) => k.startsWith(o)),
  };
}
const sahteDb = (k = {}) => ({ listCollections: () => ({ toArray: async () => Object.keys(k).map((name) => ({ name })) }), collection: (ad) => (k[ad] ??= sahteKoleksiyon()), k });

const NO = '5000000001';
function kimlikKur({ gonder, gunluk, ...ek } = {}) {
  const saat = { an: Date.parse('2026-12-28T10:00:00Z') };
  const giden = [];
  const kisiler = sahteKoleksiyon([], ['_id', 'telefon']), oturumlar = sahteKoleksiyon(), kodlar = sahteKoleksiyon();
  const k = kimlik({ kisiler, oturumlar, kodlar, gizli: 'g', numaralar: [NO], ...ek, sinirlar: gunluk && smsSinirlari({ sayaclar: sahteKoleksiyon(), gizli: 'g', gunluk, simdi: () => saat.an, yaz: () => {} }), simdi: () => saat.an, uret: () => '482913', gonder: gonder === undefined ? async (t, m) => void giden.push([t, m]) : gonder });
  return { k, saat, giden, kisiler, oturumlar, kodlar };
}
const anahtar = 'a'.repeat(40);
let kok, sunucu, depo, kol, an = 1000;
before(async () => {
  depo = sahteDepo();
  kol = sahteKoleksiyon();
  sunucu = uygulama({ kimlik: kimlikKur().k, medya: medya({ koleksiyon: kol, depo, simdi: () => an }), durum: async () => ({ veritabani: true, medya: false }), anahtar });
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
  const db = sahteDb({ a: sahteKoleksiyon([{ _id: '1', t: new Date(5), n: 1.5 }]), b: sahteKoleksiyon([{ _id: '2', m: 'ğüş\n' }]), oturum: sahteKoleksiyon([{ _id: '3' }]), kod: sahteKoleksiyon([{ _id: '4' }]) });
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
test('SMS yalnızca açıkça istendiğinde herkese açılır', () => {
  const env = { API_ANAHTARI: anahtar, MONGO_URL: 'm', ...Object.fromEntries(['MEDYA', 'YEDEK'].flatMap((o) => ['BUCKET', 'ENDPOINT', 'ACCESS_KEY_ID', 'SECRET_ACCESS_KEY'].map((x) => [`${o}_${x}`, 'x']))) };
  const oku = (ek) => { const { herkese, gunlukSms } = ayarOku({ ...env, ...ek }); return [herkese, gunlukSms]; };
  assert.deepEqual(oku({}), [false, 300]);
  assert.deepEqual(oku({ SMS_HERKESE: 'hayır' }), [false, 300]);
  assert.deepEqual(oku({ SMS_HERKESE: ' Evet ', SMS_GUNLUK_SINIR: '50' }), [true, 50]);
  assert.throws(() => oku({ SMS_GUNLUK_SINIR: 'çok' }), /SMS_GUNLUK_SINIR/);
});
test('eksik değişkenle açılmaz', () => assert.throws(() => ayarOku({}), /API_ANAHTARI/));

test('kod yalnızca listedeki numaraya gider, kod ve oturum açık yazılmaz', async () => {
  const { k, giden, kodlar, oturumlar } = kimlikKur();
  assert.deepEqual(await k.kodGonder('5000000002'), { gercek: false });
  assert.deepEqual(await kimlikKur({ gonder: null }).k.kodGonder(NO), { gercek: false });
  assert.deepEqual(await k.kodGonder(NO), { gercek: true, tekrarSaniye: 60 });
  assert.equal(giden.length, 1);
  assert.match(giden[0][1], /482913/);
  const { kayitJetonu } = await k.kodDogrula(NO, '482913');
  assert.ok(!JSON.stringify([kodlar.kayitlar, oturumlar.kayitlar]).includes('482913'));
  assert.ok(!JSON.stringify(oturumlar.kayitlar).includes(kayitJetonu));
});
test('art arda ve aynı anda istenen kodda tek SMS çıkar, günlük sınır korunur', async () => {
  const { k, giden, saat } = kimlikKur();
  await Promise.all([k.kodGonder(NO), k.kodGonder(NO), k.kodGonder(NO)]);
  assert.equal(giden.length, 1);
  saat.an += 20_000;
  assert.equal((await k.kodGonder(NO)).tekrarSaniye, 40);
  for (let i = 1; i < GUNLUK_SINIR; i++) { saat.an += 61_000; await k.kodGonder(NO); }
  saat.an += 61_000;
  await assert.rejects(k.kodGonder(NO), { durum: 429 });
  assert.equal(giden.length, GUNLUK_SINIR);
  saat.an += 25 * 3_600_000;
  assert.equal((await k.kodGonder(NO)).tekrarSaniye, 60);
});
test('herkese açıkken bağlantı ve toplam SMS sınırı korunur', async () => {
  const no = (i) => String(5100000000 + i);
  const { k, giden, saat } = kimlikKur({ herkese: true, yoneticiler: [NO], gunluk: 25 });
  const [[pencere, sinir]] = BAGLANTI_SINIRI;
  for (let i = 0; i < sinir; i++) assert.equal((await k.kodGonder(no(i), '1.1.1.1')).gercek, true);
  await assert.rejects(k.kodGonder(no(50), '1.1.1.1'), { durum: 429 });
  await assert.rejects(k.yonetimKodu(no(50), '1.1.1.1'), { durum: 429 });
  assert.equal(giden.length, sinir);
  await k.kodGonder(no(50), '2.2.2.2');
  saat.an += pencere;
  for (let i = 60; i < 64; i++) await k.kodGonder(no(i), '1.1.1.1');
  await assert.rejects(k.kodGonder(no(70), '3.3.3.3'), { durum: 429 }, 'günlük toplam');
  assert.equal(giden.length, 25);
  await k.yonetimKodu(NO, '3.3.3.3');
  assert.equal(giden.length, 26, 'yönetici tavan dolsa da girebilir');
  saat.an += 864e5;
  assert.equal((await k.kodGonder(no(70), '3.3.3.3')).gercek, true);
});
test('liste açıkken listede olmayan numaraya SMS gitmez', async () => {
  const { k, giden } = kimlikKur({ gunluk: 5 });
  assert.deepEqual(await k.kodGonder('5100000001', '1.1.1.1'), { gercek: false });
  assert.equal(giden.length, 0);
});
test('bilgi SMS sınırı ve IPv6 bölümü', async () => {
  const s = smsSinirlari({ sayaclar: sahteKoleksiyon(), gizli: 'g', gunluk: BILGI_SINIRI + 1, simdi: () => 0, yaz: () => {} });
  for (let i = 0; i < BILGI_SINIRI; i++) assert.equal(await s.bilgi(NO), true);
  assert.equal(await s.bilgi(NO), false);
  assert.equal(await s.bilgi('5100000001'), true);
  assert.equal(await s.bilgi('5100000002'), false, 'toplam');
  assert.equal(baglantiAnahtari('2a02:e0:0:1::5'), baglantiAnahtari('2a02:00e0::1:9:8:7:6'));
  assert.notEqual(baglantiAnahtari('2a02:e0:0:1::5'), baglantiAnahtari('2a02:e0:0:2::5'));
  assert.equal(baglantiAnahtari('::ffff:1.2.3.4'), '1.2.3.4');
});
test('SMS gönderilemezse yeni kod hemen istenebilir', async () => {
  let bozuk = true;
  const { k } = kimlikKur({ gonder: async () => { if (bozuk) throw new Error('x'); } });
  await assert.rejects(k.kodGonder(NO), { durum: 502 });
  assert.equal((await k.kodDogrula(NO, '482913')).sonuc, 'suresi-doldu');
  bozuk = false;
  assert.equal((await k.kodGonder(NO)).tekrarSaniye, 60);
});
test('kod beş yanlışta kapanır, üç dakikada geçersiz olur, bir kez kullanılır', async () => {
  const { k, saat } = kimlikKur();
  await k.kodGonder(NO);
  const s = await Promise.all(Array.from({ length: 5 }, () => k.kodDogrula(NO, '000000')));
  assert.deepEqual(s.map((x) => x.sonuc), ['yanlis', 'yanlis', 'yanlis', 'yanlis', 'cok-deneme']);
  assert.equal((await k.kodDogrula(NO, '482913')).sonuc, 'cok-deneme');
  saat.an += 61_000;
  await k.kodGonder(NO);
  assert.equal((await k.kodDogrula(NO, '482913')).sonuc, 'tamam');
  assert.equal((await k.kodDogrula(NO, '482913')).sonuc, 'suresi-doldu');
  saat.an += 61_000;
  await k.kodGonder(NO);
  saat.an += 180_001;
  assert.equal((await k.kodDogrula(NO, '482913')).sonuc, 'suresi-doldu');
});
test('kayıt, ikinci giriş, ad değişikliği, çıkış ve hesap silme', async () => {
  const { k, saat, kisiler, oturumlar } = kimlikKur();
  const gir = async () => { saat.an += 61_000; await k.kodGonder(NO); return k.kodDogrula(NO, '482913'); };
  const [a, b] = [await gir(), await gir()];
  await assert.rejects(k.ben(a.kayitJetonu), { durum: 401 });
  await assert.rejects(k.kaydol(a.kayitJetonu, 'Ada'), { durum: 400 });
  const bir = await k.kaydol(a.kayitJetonu, '  Ada   Ak ');
  assert.deepEqual(bir.kullanici, { telefon: NO, ad: 'Ada Ak' });
  await assert.rejects(k.kaydol(a.kayitJetonu, 'Ada Ak'), { durum: 401 });
  assert.equal((await k.kaydol(b.kayitJetonu, 'Başka Ad')).kullanici.ad, 'Ada Ak');
  const iki = await gir();
  assert.equal(iki.kullanici.ad, 'Ada Ak');
  await k.adDegistir(iki.jeton, 'Ada Er');
  assert.equal((await k.ben(bir.jeton)).ad, 'Ada Er');
  await k.cik(bir.jeton);
  await assert.rejects(k.ben(bir.jeton), { durum: 401 });
  await k.hesapSil(iki.jeton);
  assert.equal(kisiler.kayitlar.length + oturumlar.kayitlar.length, 0);
});
test('kullanılan oturum uzar, kullanılmayan 90 günde kapanır', async () => {
  const { k, saat } = kimlikKur();
  await k.kodGonder(NO);
  const { jeton } = await k.kaydol((await k.kodDogrula(NO, '482913')).kayitJetonu, 'Ada Ak');
  for (let i = 0; i < 3; i++) { saat.an += 80 * 86_400_000; await k.ben(jeton); }
  saat.an += 91 * 86_400_000;
  await assert.rejects(k.ben(jeton), { durum: 401 });
});
test('giriş uçları bozuk istekleri reddeder', async () => {
  assert.equal((await iste('POST', '/kod/gonder', { telefon: { $ne: 1 } }))[0], 400);
  assert.equal((await iste('POST', '/kod/dogrula', { telefon: NO, kod: { $ne: 1 } }))[0], 400);
  assert.equal((await iste('GET', '/ben', undefined, ''))[0], 401);
  assert.equal((await iste('GET', '/ben'))[0], 401);
  assert.equal((await iste('POST', '/kayit', { ad: 'Ada Ak' }))[0], 401);
});
