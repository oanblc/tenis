import assert from 'node:assert/strict';
import { test } from 'node:test';

import { BILGI_SINIRI, bilgiler } from './bilgiler.js';
import { GUNLUK_SINIR, kodlar } from './kodlar.js';
import { netgsm } from './netgsm.js';
import { uygulama } from './uygulama.js';

const NO = '5000000001';
const BASKA = '5000000002';
function kur(gonder = async () => {}) {
  const giden = [];
  const saat = { simdi: 1_000_000 };
  const k = kodlar({ numaralar: [NO], simdi: () => saat.simdi, uret: () => '482913', gonder: async (t, m) => { await gonder(); giden.push([t, m]); } });
  return { giden, saat, k };
}

test('yalnızca listedeki numaraya SMS gider', async () => {
  const { giden, k } = kur();
  assert.deepEqual(await k.iste(BASKA), { gercek: false });
  assert.equal(giden.length, 0);
  assert.deepEqual(await k.iste(NO), { gercek: true, tekrarSaniye: 60 });
  assert.match(giden[0][1], /482913/);
  assert.equal(k.dogrula(BASKA, '482913'), 'suresi-doldu');
  assert.equal(k.dogrula(NO, '123456'), 'yanlis', 'deneme kodu gerçek numarada geçmez');
  assert.equal(k.dogrula(NO, '482913'), 'tamam');
  assert.equal(k.dogrula(NO, '482913'), 'suresi-doldu', 'kod bir kez kullanılır');
});

test('bekleme süresi, aynı anda gelen istek ve günlük sınır', async () => {
  const { giden, saat, k } = kur();
  await Promise.all([k.iste(NO), k.iste(NO)]);
  saat.simdi += 20_000;
  assert.deepEqual(await k.iste(NO), { gercek: true, tekrarSaniye: 40 });
  assert.equal(giden.length, 1);
  for (let i = 1; i < GUNLUK_SINIR; i++) { saat.simdi += 61_000; await k.iste(NO); }
  saat.simdi += 61_000;
  assert.deepEqual(await k.iste(NO), { hata: 'sinir' });
  assert.equal(giden.length, GUNLUK_SINIR);
});

test('hatalı deneme sınırı ve kodun süresi', async () => {
  const { saat, k } = kur();
  await k.iste(NO);
  for (let i = 0; i < 4; i++) assert.equal(k.dogrula(NO, '000000'), 'yanlis');
  assert.equal(k.dogrula(NO, '000000'), 'cok-deneme');
  assert.equal(k.dogrula(NO, '482913'), 'cok-deneme');
  saat.simdi += 61_000;
  await k.iste(NO);
  saat.simdi += 181_000;
  assert.equal(k.dogrula(NO, '482913'), 'suresi-doldu');
});

test('Netgsm isteği ve hata yanıtı', async () => {
  let istek;
  const ayar = { kullanici: 'k', sifre: 's', baslik: 'BASLIK' };
  await netgsm(ayar, async (adres, i) => { istek = [adres, i]; return new Response('{"code":"00","jobid":"1"}'); }).gonder(NO, 'Şifre');
  assert.equal(istek[0], 'https://api.netgsm.com.tr/sms/rest/v2/send');
  assert.deepEqual(JSON.parse(istek[1].body), { msgheader: 'BASLIK', encoding: 'TR', messages: [{ msg: 'Şifre', no: `90${NO}` }] });
  await assert.rejects(netgsm(ayar, async () => new Response('{"code":"30"}')).gonder(NO, 'x'), /kullanıcı adı/);
});

test('uçlar: geçersiz istek reddedilir, gönderim hatasında yeniden denenebilir', async () => {
  let bozuk = true;
  const { k } = kur(async () => { if (bozuk) throw new Error('Netgsm 30'); });
  const kayit = [];
  const bilgi = [];
  const sunucu = uygulama(k, bilgiler({ numaralar: [NO], gonder: async (t, m) => void bilgi.push([t, m]) }), (m) => kayit.push(m));
  await new Promise((r) => sunucu.listen(0, '127.0.0.1', r));
  const iste = (yol, govde, tur = 'application/json') => fetch(`http://127.0.0.1:${sunucu.address().port}${yol}`, { method: 'POST', headers: { 'Content-Type': tur }, body: JSON.stringify(govde) });
  try {
    assert.equal((await iste('/kod/gonder', { telefon: NO }, 'text/plain')).status, 400);
    assert.equal((await iste('/kod/gonder', { telefon: '123' })).status, 400);
    assert.equal((await iste('/kod/gonder', { telefon: NO })).status, 502);
    assert.ok(!kayit.join().includes(NO));
    bozuk = false;
    assert.deepEqual(await (await iste('/kod/gonder', { telefon: NO })).json(), { gercek: true, tekrarSaniye: 60 });
    assert.deepEqual(await (await iste('/kod/dogrula', { telefon: NO, kod: '482913' })).json(), { sonuc: 'tamam' });
    const metin = 'Çınaraltı Tenis: rezervasyonunuz iptal edilmiştir.';
    assert.deepEqual(await (await iste('/bilgi/gonder', { telefon: NO, metin })).json(), { gercek: true });
    assert.deepEqual(await (await iste('/bilgi/gonder', { telefon: BASKA, metin })).json(), { gercek: false });
    for (const m of ['', 'x'.repeat(301)]) assert.equal((await iste('/bilgi/gonder', { telefon: NO, metin: m })).status, 400);
    assert.deepEqual(bilgi, [[NO, metin]]);
    assert.ok(!kayit.join().includes(NO) && !kayit.join().includes(BASKA));
  } finally {
    sunucu.close();
  }
});

test('bilgi SMS'+"'"+'inin günlük sınırı', async () => {
  let giden = 0;
  const bilgi = bilgiler({ numaralar: [NO], simdi: () => 0, gonder: async () => void giden++ });
  for (let i = 0; i < BILGI_SINIRI; i++) await bilgi(NO, 'x');
  assert.deepEqual(await bilgi(NO, 'x'), { hata: 'sinir' });
  assert.equal(giden, BILGI_SINIRI);
});
