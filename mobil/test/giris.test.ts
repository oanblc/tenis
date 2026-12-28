import assert from 'node:assert/strict';
import { test } from 'node:test';

import { adGecerli, adSade } from '../src/giris/ad';
import { DENEME_KODU, TEKRAR_SANIYE, sahteServis } from '../src/giris/sahteServis';
import { gorunumler, yetkiDegisimi } from '../src/giris/servis';
import { telefonBicimle, telefonGecerli, telefonSade } from '../src/giris/telefon';

const NO = '5321234567';
const YETKILI = '5550000001';

function kur() {
  const kayit = new Map<string, string>();
  const saat = { simdi: 1_000_000 };
  const depo = { oku: async (a: string) => kayit.get(a) ?? null, yaz: async (a: string, d: string) => void kayit.set(a, d) };
  return { saat, servis: sahteServis(depo, () => saat.simdi, 0, async (t) => (t === YETKILI ? { ad: 'Selin Kaya', tesisId: 'cinaralti' } : {})) };
}

test('numara her yaygın yazımdan aynı biçime iner', () => {
  for (const y of ['5321234567', '05321234567', '+90 532 123 45 67', '0090 532 1234567', '905321234567', '(0532) 123-45-67']) assert.equal(telefonSade(y), NO, y);
});

test('numara yazılırken biçimlenir ve silinebilir', () => {
  assert.equal(telefonBicimle(NO), '532 123 45 67');
  assert.equal(telefonBicimle('532'), '532');
  assert.equal(telefonBicimle(telefonSade('532 ')), '532');
  assert.equal(telefonSade('0'), '');
});

test('sabit hat ve eksik numara geçersiz', () => {
  assert.ok(telefonGecerli(NO));
  assert.ok(!telefonGecerli('2121234567'));
  assert.ok(!telefonGecerli('532123456'));
});

test('ad soyad kuralı Türkçe harflerle çalışır', () => {
  assert.equal(adSade('  Ayşe   Yılmaz '), 'Ayşe Yılmaz');
  for (const a of ['Ayşe Yılmaz', 'Çağrı Ömer Şığ', "Jean O'Neil"]) assert.ok(adGecerli(a), a);
  for (const a of ['', 'Ayşe', 'Ayşe 123']) assert.ok(!adGecerli(a), a);
});

test('yeni kişi kaydolur, sonraki girişte tanınır', async () => {
  const { servis } = kur();
  await servis.kodGonder(NO);
  assert.equal(await servis.kodDogrula(NO, DENEME_KODU), null);
  await servis.kaydol(NO, 'Ayşe Yılmaz');
  await servis.kodGonder(NO);
  assert.deepEqual(await servis.kodDogrula(NO, DENEME_KODU), { telefon: NO, ad: 'Ayşe Yılmaz' });
});

test('beş yanlıştan sonra doğru kod da kabul edilmez, yeni kod açar', async () => {
  const { servis, saat } = kur();
  await servis.kodGonder(NO);
  for (let i = 0; i < 4; i++) await assert.rejects(servis.kodDogrula(NO, '000000'), { tur: 'yanlis' });
  await assert.rejects(servis.kodDogrula(NO, '000000'), { tur: 'cok-deneme' });
  await assert.rejects(servis.kodDogrula(NO, DENEME_KODU), { tur: 'cok-deneme' });
  saat.simdi += TEKRAR_SANIYE * 1000;
  await servis.kodGonder(NO);
  assert.equal(await servis.kodDogrula(NO, DENEME_KODU), null);
});

test('kod üç dakikada geçersiz olur, tekrar isteme süresi geri sayar', async () => {
  const { servis, saat } = kur();
  assert.equal((await servis.kodGonder(NO)).tekrarSaniye, 60);
  saat.simdi += 20_000;
  assert.equal((await servis.kodGonder(NO)).tekrarSaniye, 40);
  saat.simdi += 180_001;
  await assert.rejects(servis.kodDogrula(NO, DENEME_KODU), { tur: 'suresi-doldu' });
});

test('numara doğrulanmadan kayıt olmaz', async () => {
  await assert.rejects(kur().servis.kaydol(NO, 'Ayşe Yılmaz'), { tur: 'suresi-doldu' });
});

test('tesis yetkilisi kendi numarasıyla girince tesisine bağlanır', async () => {
  const { servis } = kur();
  await servis.kodGonder(YETKILI);
  assert.equal((await servis.kodDogrula(YETKILI, DENEME_KODU))?.tesisId, 'cinaralti');
});

test('antrenör kaydolmadan tanınır, yetkisi sonradan yenilenir', async () => {
  const rol: { ad?: string; antrenor?: boolean } = { ad: 'Kerem Aslan', antrenor: true };
  const servis = sahteServis({ oku: async () => null, yaz: async () => {} }, () => 0, 0, async () => rol);
  await servis.kodGonder(NO);
  const k = (await servis.kodDogrula(NO, DENEME_KODU))!;
  assert.deepEqual(k, { telefon: NO, ad: 'Kerem Aslan', antrenor: true });
  assert.deepEqual(gorunumler(k), ['oyuncu', 'antrenor']);
  delete rol.antrenor;
  assert.deepEqual(await servis.yetkileriYenile(k), { telefon: NO, ad: 'Kerem Aslan' });
});

test('uygulama açıkken verilen ve kaldırılan yetki bildirilir', () => {
  const oyuncu = { telefon: '5000000002', ad: 'Ada Ak' };
  const hoca = { ...oyuncu, antrenor: true };
  assert.deepEqual(yetkiDegisimi(oyuncu, hoca, 'oyuncu'), { tur: 'eklendi', gorunum: 'antrenor' });
  assert.deepEqual(yetkiDegisimi(hoca, oyuncu, 'antrenor'), { tur: 'kaldirildi', gorunum: 'antrenor' });
  assert.equal(yetkiDegisimi(hoca, oyuncu, 'oyuncu'), null);
  assert.equal(yetkiDegisimi(hoca, { ...hoca, ad: 'Ada Su' }, 'antrenor'), null);
  assert.deepEqual(yetkiDegisimi({ ...oyuncu, tesisId: 't' }, { ...hoca, tesisId: 't' }, 'tesis'), { tur: 'eklendi', gorunum: 'antrenor' });
});
