import assert from 'node:assert/strict';
import { test } from 'node:test';

import { HAFTA } from '../src/ders/saatler';
import { ornekRezervasyon, type OrnekRezervasyonlar } from '../src/rezervasyon/ornekServis';
import { ornekServis } from '../src/tesis/ornekServis';
import type { TesisServisi } from '../src/tesis/tipler';
import { musaitlikOzeti, VARSAYILAN, ihtiyac, kuralMetni, musaitSaat, turlar, turnuvaDurumu, turnuvaHatasi, type Musaitlik, type TurnuvaAyari } from '../src/turnuva/kurallar';

const tr = (gun: string, saat = '12:00') => Date.parse(`${gun}T${saat}:00+03:00`);
const A = { telefon: '5321234567', ad: 'Ayşe Yılmaz' };
const K = { telefon: '5550000011', ad: 'Kerem Aslan' };
const TAM: Musaitlik = { hafta: HAFTA.map(() => ({ bas: 8, bit: 24 })), kapaliGunler: [] };
const AYAR: TurnuvaAyari = {
  ...VARSAYILAN, ad: 'Kış Turnuvası', sonKayit: '2027-01-08', bas: '2027-01-10', bit: '2027-01-24',
  kategoriler: [{ id: '1', ad: 'Master', grup: 4 }, { id: '2', ad: 'A', grup: 1 }],
};

function kur() {
  const kayit = new Map<string, string>();
  const saat = { simdi: tr('2026-12-25') };
  const depo = { oku: async (a: string) => kayit.get(a) ?? null, yaz: async (a: string, d: string) => void kayit.set(a, d) };
  const ornek: OrnekRezervasyonlar = ornekRezervasyon(depo, () => tesis, () => saat.simdi);
  const tesis: TesisServisi = ornekServis(() => saat.simdi, 0, (t, g) => ornek.doluSaatler(t, g), (t) => ornek.ayar(t), ornek.eklenenTesisler);
  return { saat, kayit, oyuncu: ornek.turnuva.oyuncu, panel: ornek.turnuva.panel };
}
async function acik() {
  const k = kur();
  const id = await k.panel.kaydet('cinaralti', null, AYAR);
  return { ...k, id };
}

test('16 kişilik kategori 31 maç eder; eleme turları çıkan oyuncu sayısına göre başlar', () => {
  assert.deepEqual(ihtiyac({ ...VARSAYILAN, kategoriler: [{ id: '1', ad: 'A', grup: 4 }] }), { grup: 24, eleme: 7, saat: 38 });
  assert.deepEqual(turlar(8), ['çeyrek final', 'yarı final', 'final']);
  assert.deepEqual(turlar(2), ['final']);
});

test('turnuva bilgileri denetlenir', () => {
  const h = (x: Partial<TurnuvaAyari>) => turnuvaHatasi({ ...AYAR, ...x }, tr('2026-12-25'));
  assert.equal(h({}), null);
  for (const x of [{ ad: 'K' }, { bit: '2027-01-09' }, { bas: '2026-12-25' }, { bit: '2027-06-01' }, { sonKayit: '2027-01-10' }, { sonKayit: '2026-12-24' }, { kategoriler: [] }, { cikan: 1 }, { ucret: 1.5 }, { grupErteleme: 9 }]) assert.ok(h(x), JSON.stringify(x));
  assert.match(h({ kategoriler: [{ id: '1', ad: 'a', grup: 2 }, { id: '2', ad: 'A ', grup: 2 }] })!, /Aynı ada/);
});

test('kurallar sayfası ayarlardan üretilir', () => {
  const metin = (x: Partial<TurnuvaAyari> = {}) => JSON.stringify(kuralMetni({ ...AYAR, ...x }));
  for (const x of [/9 oyuna 2 farkla/, /İki set kazanan/, /Her gruptan ilk 2 oyuncu/, /grup maçlarında toplam 1 maçını/, /eleme turlarında toplam 1 maçını/, /en az 24 saat önce/, /en az 10 dakika önce/, /15 dakika beklenir/, /Master: çeyrek final, yarı final, final/, /katılım ücretsizdir/]) assert.match(metin(), x);
  assert.match(metin({ ucret: 1500, ekKural: 'top tesisten verilir\n\nKıyafet beyazdır' }), /1\.500\u00A0TL.*Top tesisten verilir","Kıyafet beyazdır/);
  assert.doesNotMatch(metin({ grupErteleme: 0, elemeErteleme: 0 }), /erteletebilir|hakkından/);
});

test('müsaitlik haftalık düzenden ve uygun olmayan tarihlerden hesaplanır', () => {
  const cumartesi: Musaitlik = { hafta: HAFTA.map((_, g) => (g === 6 ? { bas: 10, bit: 12 } : null)), kapaliGunler: [] };
  assert.equal(musaitSaat(AYAR, cumartesi), 4);
  assert.equal(musaitSaat(AYAR, { ...cumartesi, kapaliGunler: ['2027-01-16'] }), 2);
});

test('oyuncu kaydolur, tesis kategoriyi değiştirerek onaylar; numaralar oyunculara gitmez', async () => {
  const { oyuncu, panel, id } = await acik();
  await assert.rejects(oyuncu.kaydol(A, id, { kategoriId: '9', musaitlik: TAM }), { tur: 'gecersiz' });
  await assert.rejects(oyuncu.kaydol(A, id, { kategoriId: '1', musaitlik: { hafta: HAFTA.map(() => null), kapaliGunler: [] } }), { tur: 'gecersiz' });
  await oyuncu.kaydol(A, id, { kategoriId: '1', musaitlik: TAM });
  await assert.rejects(oyuncu.kaydol(A, id, { kategoriId: '2', musaitlik: TAM }), { tur: 'degistirilemez' });
  const [b] = (await panel.getir('cinaralti', id))!.basvurular;
  assert.deepEqual([b.durum, b.telefon], ['bekliyor', A.telefon]);
  assert.equal(await panel.getir('sahil', id), null);
  await assert.rejects(panel.onayla('sahil', b.id, '1'), { tur: 'degistirilemez' });
  assert.equal(await panel.onayla('cinaralti', b.id, '2'), 'onayli');
  const x = (await oyuncu.getir(A.telefon, id))!;
  assert.deepEqual([x.kendi!.kategoriId, x.kendi!.istenen, x.katilanlar], ['2', '1', { 1: [], 2: ['Ayşe Yılmaz'] }]);
  const baskasi = (await oyuncu.getir(K.telefon, id))!;
  assert.equal(baskasi.kendi, null);
  assert.doesNotMatch(JSON.stringify([x, baskasi]), /532123/);
});

test('kontenjan dolunca yedek listeye alınır, çekilen olunca asıl listeye geçer', async () => {
  const { oyuncu, panel, id } = await acik();
  for (const ad of ['Can Aydın', 'Elif Şahin', 'Onur Polat', 'Seda Yıldız']) assert.equal(await panel.oyuncuEkle('cinaralti', id, { ad, telefon: '' }, { kategoriId: '2', musaitlik: TAM }), 'onayli');
  await oyuncu.kaydol(K, id, { kategoriId: '2', musaitlik: TAM });
  const kerem = async () => (await panel.getir('cinaralti', id))!.basvurular.find((b) => b.telefon === K.telefon)!;
  assert.equal(await panel.onayla('cinaralti', (await kerem()).id, '2'), 'yedek');
  await panel.cikar('cinaralti', (await panel.getir('cinaralti', id))!.basvurular[0].id);
  assert.equal(await panel.onayla('cinaralti', (await kerem()).id, '2'), 'onayli');
  await oyuncu.cekil(K.telefon, id);
  assert.equal((await kerem()).durum, 'cekildi');
  await oyuncu.kaydol(K, id, { kategoriId: '1', musaitlik: TAM });
  assert.equal((await oyuncu.getir(K.telefon, id))!.kendi!.durum, 'bekliyor');
  await assert.rejects(panel.oyuncuEkle('cinaralti', id, { ad: 'Kerem', telefon: '' }, { kategoriId: '1', musaitlik: TAM }), { tur: 'gecersiz' });
  await assert.rejects(panel.oyuncuEkle('cinaralti', id, K, { kategoriId: '1', musaitlik: TAM }), { tur: 'degistirilemez' });
});

test('reddedilen oyuncu nedeni görür ve yeniden kaydolamaz', async () => {
  const { oyuncu, panel, id } = await acik();
  await oyuncu.kaydol(A, id, { kategoriId: '1', musaitlik: TAM });
  await panel.reddet('cinaralti', (await panel.getir('cinaralti', id))!.basvurular[0].id, ' Lisans eksik ');
  assert.equal((await oyuncu.getir(A.telefon, id))!.kendi!.neden, 'Lisans eksik');
  await assert.rejects(oyuncu.kaydol(A, id, { kategoriId: '1', musaitlik: TAM }), { tur: 'degistirilemez' });
});

test('ilk kayıttan sonra kurallar kilitlenir, ek kural değişikliği tarihiyle gösterilir', async () => {
  const { oyuncu, panel, id, saat } = await acik();
  await panel.kaydet('cinaralti', id, { ...AYAR, ucret: 500 });
  await oyuncu.kaydol(A, id, { kategoriId: '1', musaitlik: TAM });
  await assert.rejects(panel.kaydet('cinaralti', id, { ...AYAR, ucret: 900 }), { tur: 'degistirilemez' });
  await panel.kaydet('cinaralti', id, { ...AYAR, ucret: 500, ekKural: 'Beyaz kıyafet zorunludur.' });
  assert.equal((await oyuncu.getir(A.telefon, id))!.turnuva.kuralDegisti, saat.simdi);
});

test('süresi geçen kayıt ve başlayan turnuvadan çekilinemez; iptal yalnızca kayıtlıya görünür', async () => {
  const { oyuncu, panel, id, saat } = await acik();
  await oyuncu.kaydol(A, id, { kategoriId: '1', musaitlik: TAM });
  saat.simdi = tr('2027-01-08', '23:59');
  assert.equal(turnuvaDurumu((await oyuncu.getir(A.telefon, id))!.turnuva, saat.simdi), 'kayit');
  saat.simdi = tr('2027-01-09', '00:00');
  await assert.rejects(oyuncu.kaydol(K, id, { kategoriId: '1', musaitlik: TAM }), { tur: 'degistirilemez' });
  await oyuncu.musaitlikKaydet(A.telefon, id, { ...TAM, kapaliGunler: ['2027-01-12'] });
  await panel.oyuncuEkle('cinaralti', id, K, { kategoriId: '1', musaitlik: TAM });
  await panel.iptal('cinaralti', id);
  assert.equal((await oyuncu.listele(A.telefon)).length, 1);
  assert.equal((await oyuncu.listele('5337654321')).length, 0);
  const id2 = await panel.kaydet('cinaralti', null, { ...AYAR, sonKayit: '2027-01-09' });
  await oyuncu.kaydol(A, id2, { kategoriId: '1', musaitlik: TAM });
  saat.simdi = tr('2027-01-10', '00:00');
  await assert.rejects(oyuncu.cekil(A.telefon, id2), { tur: 'degistirilemez' });
  await panel.iptal('cinaralti', id2);
  await assert.rejects(panel.iptal('cinaralti', id2), { tur: 'degistirilemez' });
});

test('boş kort saati tesisin saat ve doluluğundan hesaplanır; kayıtlar depo sınırını aşmaz', async () => {
  const { panel, kayit } = kur();
  const n = await panel.bosKortSaati('sahil', '2027-01-10', '2027-01-11');
  assert.ok(n > 0 && n < 2 * 2 * 16);
  await panel.kaydet('cinaralti', null, { ...AYAR, ad: 'ş'.repeat(60), ekKural: 'ş'.repeat(450), kategoriler: Array.from({ length: 8 }, (_, i) => ({ id: String(i), ad: `${'ş'.repeat(29)}${i}`, grup: 8 })) });
  assert.ok(Math.max(...[...kayit.values()].map((x) => Buffer.byteLength(x))) <= 2048);
});

test('müsaitlik özeti saatleri aynı ardışık günleri birleştirir', () => {
  const a = { bas: 10, bit: 23 };
  const b = { bas: 18, bit: 22 };
  assert.deepEqual(musaitlikOzeti({ hafta: [a, a, a, a, a, a, a], kapaliGunler: [] }), [['Her gün', '10:00 - 23:00']]);
  // Pazar ilk sıradadır; çarşamba kapalı.
  assert.deepEqual(musaitlikOzeti({ hafta: [a, b, b, null, b, a, a], kapaliGunler: [] }), [['Pzt - Sal', '18:00 - 22:00'], ['Per', '18:00 - 22:00'], ['Cum - Paz', '10:00 - 23:00']]);
});
