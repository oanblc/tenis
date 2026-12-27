import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ORNEK_TESISLER, ornekServis } from '../src/tesis/ornekServis';
import { bosSaatler, dilimler, eslesir, fiyat, gunAdi, gunAraligi, gunListesi, gunParcala, onayGerekir, saatYaz, tl, trSimdi } from '../src/tesis/saat';

const [cinar, sahil, koru] = ORNEK_TESISLER;
const tr = (gun: string, saat: string) => Date.parse(`${gun}T${saat}:00+03:00`);

test('gün ve saat telefonun diliminden bağımsız Türkiye saatidir', () => {
  assert.deepEqual(trSimdi(tr('2026-12-25', '00:30')), { gun: '2026-12-25', saat: 0 });
  assert.deepEqual(trSimdi(tr('2026-12-25', '23:59')), { gun: '2026-12-25', saat: 23 });
});

test('gün listesi yılı doğru aşar ve Türkçe yazılır', () => {
  const g = gunListesi(tr('2026-12-25', '13:00'));
  assert.equal(g.length, 14);
  assert.equal(g[7], '2027-01-01');
  assert.equal(gunParcala(g[0]).uzun, '25 Aralık Cuma');
  assert.equal(gunAdi(g[0], tr('2026-12-25', '13:00')), 'Bugün');
  assert.equal(gunAdi(g[1], tr('2026-12-25', '13:00')), 'Yarın');
});

test('başlamış saatler bugün görünmez, yarın hepsi görünür', () => {
  const ms = tr('2026-12-25', '13:05');
  assert.equal(bosSaatler(cinar, 'c1', '2026-12-25', {}, ms)[0], 14);
  assert.equal(bosSaatler(cinar, 'c1', '2026-12-26', {}, ms)[0], 8);
  assert.deepEqual(dilimler(cinar, 'c1', '2026-12-25', {}, tr('2026-12-25', '23:10')), []);
  assert.deepEqual(dilimler(cinar, 'c1', '2026-12-24', {}, ms), []);
});

test('dolu saat görünür ama boş sayılmaz, başka kortu etkilemez', () => {
  const ms = tr('2026-12-25', '13:05');
  const dolu = { c1: [14, 19] };
  assert.deepEqual(dilimler(cinar, 'c1', '2026-12-25', dolu, ms)[0].saatler[0], { saat: 14, dolu: true });
  assert.ok(!bosSaatler(cinar, 'c1', '2026-12-25', dolu, ms).includes(19));
  assert.ok(bosSaatler(cinar, 'c2', '2026-12-25', dolu, ms).includes(19));
});

test('ücret ve onay tesisin akşam saatine göre değişir', () => {
  assert.deepEqual([17, 18].flatMap((s) => [fiyat(cinar, cinar.kortlar[0], s), fiyat(cinar, cinar.kortlar[3], s)]), [600, 900, 800, 1200]);
  assert.deepEqual([onayGerekir(cinar, 17), onayGerekir(cinar, 18)], [false, true]);
  assert.ok(!onayGerekir(sahil, 20));
  assert.ok(onayGerekir(koru, 10));
  assert.equal(tl(1200), '1.200\u00A0TL');
  assert.equal(saatYaz(24), '00:00');
  assert.equal(saatYaz(8), '08:00');
});

test('arama Türkçe harf ve büyük küçük ayırmaz', () => {
  for (const a of ['ataşehir', 'ATASEHIR', 'çınar', 'cinar', 'ÇINARALTI', 'istanbul', 'tenis atasehir', '', '  ']) assert.ok(eslesir(cinar, a), a);
  assert.ok(!eslesir(cinar, 'maltepe'));
});

test('örnek servis tutarlı: aynı gün aynı doluluk, en yakın saat gerçekten boş', async () => {
  const ms = tr('2026-12-25', '13:05');
  const servis = ornekServis(() => ms, 0);
  assert.deepEqual(await servis.doluSaatler('cinaralti', '2026-12-26'), await servis.doluSaatler('cinaralti', '2026-12-26'));
  for (const { tesis, enYakin } of await servis.tesisler()) {
    assert.ok(enYakin);
    const dolu = await servis.doluSaatler(tesis.id, enYakin.gun);
    assert.ok(tesis.kortlar.some((k) => bosSaatler(tesis, k.id, enYakin.gun, dolu, ms).includes(enYakin.saat)));
  }
  assert.equal(await servis.tesis('yok'), null);
});

test('gün aralığı aynı ayda ayı bir kez yazar', () => {
  assert.equal(gunAraligi('2026-12-25', '2026-12-31'), '25 - 31 Aralık');
  assert.equal(gunAraligi('2026-12-29', '2027-01-04'), '29 Aralık - 4 Ocak');
});
