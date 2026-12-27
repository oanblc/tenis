// Yayındaki API'yi uçtan uca dener ve oluşturduğu her şeyi kaldırır. Railway'de servisin Console sekmesinden çalıştırılır.
import assert from 'node:assert/strict';

import { MongoClient } from 'mongodb';

import { ayarOku } from './ayar.js';
import { depo } from './depo.js';
import { kodOzeti } from './kimlik.js';
import { geriYukle, gunlukYedek } from './yedek.js';

const ayar = ayarOku();
const kok = `https://${process.env.RAILWAY_PUBLIC_DOMAIN}`;
const iste = async (method, yol, veri, yetki = `Bearer ${ayar.anahtar}`) => {
  const y = await fetch(kok + yol, { method, headers: { authorization: yetki, ...(veri && { 'content-type': 'application/json' }) }, body: veri && JSON.stringify(veri) });
  return { kod: y.status, veri: await y.json() };
};
const adim = (ad) => console.log(`tamam: ${ad}`);
const istemci = await new MongoClient(ayar.mongo).connect();
const macId = `deneme-${Date.now()}`;
const icerik = Buffer.alloc(200_000, 7);

assert.equal((await iste('GET', '/durum')).kod, 200);
assert.equal((await iste('GET', '/medya?macId=x', undefined, 'Bearer yanlis')).kod, 401);
adim('durum ve yetki');

// SMS göndermemek için kod doğrudan veritabanına yazılır; numara kimseye ait olmayan 500 ile başlar.
{
  const telefon = '5000000009';
  const db = istemci.db(ayar.veritabani);
  const temizle = () => Promise.all([db.collection('kisi').deleteMany({ telefon }), db.collection('oturum').deleteMany({ telefon }), db.collection('kod').deleteOne({ _id: telefon })]);
  const kodYaz = () => db.collection('kod').updateOne({ _id: telefon }, { $set: { zaman: Date.now(), tarih: new Date(), ozet: kodOzeti(ayar.anahtar, telefon, '135790'), deneme: 0, gonderimler: [] } }, { upsert: true });
  const dogrula = (kod) => iste('POST', '/kod/dogrula', { telefon, kod }, '');
  await temizle();
  try {
    assert.deepEqual((await iste('POST', '/kod/gonder', { telefon }, '')).veri, { gercek: false });
    assert.equal((await dogrula('123456')).veri.sonuc, 'suresi-doldu');
    await kodYaz();
    assert.equal((await dogrula('123456')).veri.sonuc, 'yanlis');
    const y = (await dogrula('135790')).veri;
    assert.equal(y.kullanici, null);
    assert.equal((await dogrula('135790')).veri.sonuc, 'suresi-doldu', 'kod ikinci kez geçmemeli');
    assert.equal((await iste('GET', '/ben', undefined, `Bearer ${y.kayitJetonu}`)).kod, 401);
    const kayit = await iste('POST', '/kayit', { ad: 'Deneme Kişi' }, `Bearer ${y.kayitJetonu}`);
    assert.deepEqual([kayit.kod, kayit.veri.kullanici], [200, { telefon, ad: 'Deneme Kişi' }]);
    const bir = `Bearer ${kayit.veri.jeton}`;
    await kodYaz();
    const iki = `Bearer ${(await dogrula('135790')).veri.jeton}`;
    assert.equal((await iste('PATCH', '/ben', { ad: 'Deneme Kişi İki' }, iki)).veri.ad, 'Deneme Kişi İki');
    assert.equal((await iste('GET', '/ben', undefined, bir)).veri.ad, 'Deneme Kişi İki');
    await iste('DELETE', '/oturum', undefined, bir);
    assert.equal((await iste('GET', '/ben', undefined, bir)).kod, 401);
    assert.equal((await iste('DELETE', '/ben', undefined, iki)).kod, 200);
    assert.equal((await iste('GET', '/ben', undefined, iki)).kod, 401);
    await kodYaz();
    for (let i = 0; i < 5; i++) await dogrula('000000');
    assert.equal((await dogrula('135790')).veri.sonuc, 'cok-deneme');
  } finally {
    await temizle();
  }
  adim('kod, kayıt, oturum, çıkış ve hesap silme');
}

for (const dosyaTuru of ['image/jpeg', 'video/mp4']) {
  const b = await iste('POST', '/medya', { macId, dosyaTuru, boyut: icerik.length });
  assert.equal(b.kod, 201);
  assert.equal((await iste('POST', `/medya/${b.veri.id}/tamam`)).kod, 409);
  const buyuk = await fetch(b.veri.yukle, { method: 'PUT', headers: b.veri.basliklar, body: Buffer.alloc(icerik.length + 1) });
  assert.equal(buyuk.status, 403, 'farklı boyut depoya kabul edilmemeli');
  const p = await fetch(b.veri.yukle, { method: 'PUT', headers: b.veri.basliklar, body: icerik });
  assert.equal(p.status, 200, await p.text());
  const t = await iste('POST', `/medya/${b.veri.id}/tamam`);
  assert.equal(t.kod, 200);
  assert.deepEqual(Buffer.from(await (await fetch(t.veri.adres)).arrayBuffer()), icerik);
  assert.ok((await fetch(t.veri.adres.split('?')[0])).status >= 400, 'imzasız adres açılmamalı');
  adim(`${dosyaTuru} yükleme ve okuma`);
}
const hepsi = (await iste('GET', `/medya?macId=${macId}`)).veri;
assert.equal(hepsi.length, 2);

const yedekDepo = depo(ayar.yedek);
// Gerçek günlük yedeklere karışmasın diye çok eski bir tarih kullanılır.
const gun = '1999-01-01';
const kaynak = istemci.db(ayar.veritabani);
const hedef = istemci.db('deneme_geri_yukleme');
try {
  await hedef.dropDatabase();
  const yaz = { ...yedekDepo, liste: async () => [] };
  assert.ok(await gunlukYedek(kaynak, yaz, Date.parse(gun)));
  assert.ok((await geriYukle(hedef, yedekDepo, gun)) >= 2);
  assert.deepEqual(await hedef.collection('medya').find({ macId }).sort({ _id: 1 }).toArray(), await kaynak.collection('medya').find({ macId }).sort({ _id: 1 }).toArray());
  adim('yedek alma ve geri yükleme');
} finally {
  await hedef.dropDatabase();
  await yedekDepo.sil(`gunluk/${gun}.jsonl.gz`);
  await istemci.close();
}

for (const m of hepsi) {
  assert.equal((await iste('DELETE', `/medya/${m.id}`)).kod, 200);
  assert.equal((await fetch(m.adres)).status, 404);
}
assert.equal((await iste('GET', `/medya?macId=${macId}`)).veri.length, 0);
adim('silme');
console.log('BÜTÜN ADIMLAR TAMAM');
