import assert from 'node:assert/strict';
import { test } from 'node:test';

import { kritikSayi, skorHesapla, skorYazisi, type Format, sonucAdi } from '../src/mac/kurallar';
import { galip, siradaki, tablo, type Yontem } from '../src/mac/sirali';

/** "0"/"1" tarafının aldığı oyunlar; her oyun dört sayıdır. */
const oyunlar = (dizi: string) => [...dizi].map((t) => t.repeat(4)).join('');
const h = (f: Format, s: string, ilk: 0 | 1 = 0) => skorHesapla(f, ilk, s);

test('sayılar 15, 30, 40, eşitlik ve avantaj olarak ilerler', () => {
  assert.deepEqual(h('dokuz', '').puan, ['0', '0']);
  assert.deepEqual(h('dokuz', '001').puan, ['30', '15']);
  assert.deepEqual(h('dokuz', '000111').puan, ['40', '40']);
  assert.deepEqual(h('dokuz', '0001110').puan, ['Av.', '40']);
  assert.deepEqual(h('dokuz', '00011101').puan, ['40', '40']);
  const biten = h('dokuz', '00011100');
  assert.deepEqual([biten.oyun, biten.puan, biten.servis], [[1, 0], ['0', '0'], 1]);
});

test("9'luk set 9-7 biter, 9-8 olmaz; 8-8'de tie-break oynanır", () => {
  assert.equal(skorYazisi(h('dokuz', oyunlar('0101010101010100'))), '9-7');
  assert.equal(h('dokuz', oyunlar('0101010101010100')).kazanan, 0);
  const esit = oyunlar('0101010101010101');
  assert.equal(h('dokuz', esit).tiebreak, true);
  assert.equal(h('dokuz', esit + '1111110').kazanan, null);
  const son = h('dokuz', esit + '1111111');
  assert.deepEqual([son.kazanan, skorYazisi(son)], [1, '8-9']);
});

test('tie-break iki farkla biter, servis ilk sayıdan sonra ikişer değişir', () => {
  const esit = oyunlar('010101010101');
  assert.deepEqual(['', '0', '00', '000', '0000', '00000'].map((x) => h('tek-set', esit + x).servis), [0, 1, 1, 0, 0, 1]);
  const uzun = esit + '000000111111';
  assert.deepEqual(h('tek-set', uzun + '0').puan, ['7', '6']);
  assert.equal(h('tek-set', uzun + '00').kazanan, 0);
});

test('3 sette iki set alan kazanır, biten maça sayı işlemez', () => {
  const s = oyunlar('000000' + '111111' + '01010101' + '00');
  assert.deepEqual([h('uc-set', s).kazanan, skorYazisi(h('uc-set', s))], [0, '6-0, 0-6, 6-4']);
  assert.equal(skorYazisi(h('uc-set', oyunlar('0000001'))), '6-0, 0-1');
  assert.equal(skorYazisi(h('uc-set', s + '1111')), '6-0, 0-6, 6-4');
  assert.equal(h('uc-set', oyunlar('01010101010') ).kazanan, null);
});

test('serbest maç kendiliğinden bitmez', () => {
  const x = h('serbest', oyunlar('0'.repeat(15)));
  assert.deepEqual([x.kazanan, x.oyun], [null, [15, 0]]);
});

test('itiraz ve onay bekleyen sonuç, rakibin ekranında ona hitaben yazılır', () => {
  assert.equal(sonucAdi('itiraz', true), 'Sonuca itiraz ettiniz');
  assert.equal(sonucAdi('itiraz', false), 'Rakip sonuca itiraz etti');
  assert.equal(sonucAdi('bekliyor', true), 'Onayınız bekleniyor');
  assert.equal(sonucAdi('onaylandi', true), 'Sonuç onaylandı');
});

test("kısa set 4 oyunda biter, 4-4'te tie-break oynanır", () => {
  assert.equal(h('kisa', oyunlar('0000')).kazanan, 0);
  assert.equal(h('kisa', oyunlar('0101010')).kazanan, null);
  const esit = oyunlar('01010101');
  assert.equal(h('kisa', esit).tiebreak, true);
  assert.equal(skorYazisi(h('kisa', esit + '1111111')), '4-5');
});

/** Her maçı verilen kurala göre bitirerek n maçlık sırayı çıkarır. */
const oynat = (yontem: Yontem, oyuncular: string, n: number, kazanan: (a: string, b: string) => string | null) => {
  const gecmis: { taraflar: [string, string]; galip: 0 | 1 | null }[] = [];
  for (let i = 0; i < n; i++) {
    const [a, b] = siradaki(yontem, [...oyuncular], gecmis)!;
    const k = kazanan(a, b);
    gecmis.push({ taraflar: [a, b], galip: k === null ? null : k === a ? 0 : 1 });
  }
  return gecmis.map((g) => [...g.taraflar].sort().join(''));
};

test('herkes herkesle: her turda her eşleşme bir kez oynanır', () => {
  assert.deepEqual(oynat('herkes', 'AKE', 4, (a) => a), ['AK', 'EK', 'AE', 'AK']);
  const dort = oynat('herkes', 'ABCD', 12, (a) => a);
  assert.deepEqual(dort.slice(0, 2), ['AB', 'CD'], 'ilk iki maçta herkes oynar');
  for (const tur of [dort.slice(0, 6), dort.slice(6)]) assert.equal(new Set(tur).size, 6);
});

test('kazanan kalır: kaybeden sıranın sonuna geçer, beraberlikte eski oyuncu çıkar', () => {
  assert.deepEqual(oynat('kalan', 'ABCD', 4, (a, b) => (a === 'A' || b === 'A' ? 'A' : a)), ['AB', 'AC', 'AD', 'AB']);
  assert.deepEqual(oynat('kalan', 'ABC', 3, (a, b) => [a, b].sort()[1]), ['AB', 'BC', 'AC']);
  assert.deepEqual(oynat('kalan', 'ABC', 3, () => null), ['AB', 'AC', 'BC']);
  assert.deepEqual(oynat('kalan', 'AB', 2, (a) => a), ['AB', 'AB'], 'iki kişi kalırsa aynı eşleşme sürer');
  assert.deepEqual(siradaki('kalan', ['B', 'C'], [{ taraflar: ['A', 'B'], galip: 0 }]), ['C', 'B'], 'kazanan ayrıldıysa bekleyenler oynar');
  assert.equal(siradaki('kalan', ['A'], []), null);
});

test('yarıda biten maçta önde olan galiptir; tablo galibiyet ve oyun farkına göre sıralanır', () => {
  const m = (sayilar: string, a: string, b: string) => ({ format: 'kisa' as const, ilkServis: 0 as const, sayilar, taraflar: [{ telefon: a, ad: a }, { telefon: b, ad: b }] as [{ telefon: string; ad: string }, { telefon: string; ad: string }] });
  const maclar = [m(oyunlar('0010'), 'A', 'B'), m(oyunlar('1111'), 'B', 'C'), m(oyunlar('01'), 'C', 'A')];
  assert.deepEqual(maclar.map(galip), [0, 1, null]);
  assert.deepEqual(tablo(['A', 'B', 'C'].map((x) => ({ telefon: x, ad: x })), maclar), [
    { ad: 'C', oynanan: 2, galibiyet: 1, oyunFarki: 4 },
    { ad: 'A', oynanan: 2, galibiyet: 1, oyunFarki: 2 },
    { ad: 'B', oynanan: 2, galibiyet: 0, oyunFarki: -6 },
  ]);
});

test('kritik sayı: oyun, set ve maç sayısı doğru tarafa yazılır', () => {
  assert.equal(kritikSayi('dokuz', 0, ''), null);
  assert.deepEqual(kritikSayi('dokuz', 0, '000'), { taraf: 0, tur: 'oyun' });
  assert.equal(kritikSayi('dokuz', 0, '000111'), null);
  assert.deepEqual(kritikSayi('dokuz', 0, '0001111'), { taraf: 1, tur: 'oyun' });
  const set = '1111'.repeat(5) + '111';
  assert.deepEqual(kritikSayi('uc-set', 0, set), { taraf: 1, tur: 'set' });
  assert.deepEqual(kritikSayi('uc-set', 0, '1111'.repeat(6) + set), { taraf: 1, tur: 'mac' });
  assert.deepEqual(kritikSayi('tek-set', 0, set), { taraf: 1, tur: 'mac' });
  assert.equal(kritikSayi('tek-set', 0, set + '1'), null);
  // 6-6 tie-break, 6-0
  assert.deepEqual(kritikSayi('tek-set', 0, '00001111'.repeat(6) + '000000'), { taraf: 0, tur: 'mac' });
});
