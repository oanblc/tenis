import assert from 'node:assert/strict';
import { test } from 'node:test';

import { apiServisi } from '../src/giris/apiServisi';
import { DENEME_KODU, sahteServis } from '../src/giris/sahteServis';

const NO = '5000000001';
type Yanit = [durum: number, veri: object] | Error;

function kur(yanitlar: Record<string, Yanit>, { ornek = false, kayit = {} as Record<string, string> } = {}) {
  const m = new Map(Object.entries(kayit));
  const depo = { oku: async (a: string) => m.get(a) ?? null, yaz: async (a: string, d: string) => void m.set(a, d) };
  const giden: { uc: string; jeton?: string; govde?: string }[] = [];
  const servis = apiServisi({
    kasa: { ...depo, sil: async (a) => void m.delete(a) },
    roller: async () => ({ antrenor: true }),
    yedek: ornek ? sahteServis(depo, Date.now, 0) : undefined,
    adres: 'http://x',
    getir: (async (adres: string, { method, headers, body }: { method: string; headers: Record<string, string>; body?: string }) => {
      const uc = `${method} ${adres.replace('http://x', '')}`;
      giden.push({ uc, jeton: headers.Authorization, govde: body });
      const y = yanitlar[uc] ?? new Error('yok');
      if (y instanceof Error) throw y;
      return new Response(JSON.stringify(y[1]), { status: y[0] });
    }) as unknown as typeof fetch,
  });
  return { servis, giden, m, yanitlar };
}
const GITTI: Yanit = [200, { gercek: true, tekrarSaniye: 60 }];
const acik = { jeton: JSON.stringify({ telefon: NO, jeton: 'j1' }) };

test('yeni kişi sunucuda kaydolur ve oturumu saklanır', async () => {
  const { servis, giden, m } = kur({
    'POST /kod/gonder': GITTI,
    'POST /kod/dogrula': [200, { sonuc: 'tamam', kayitJetonu: 'k1', kullanici: null }],
    'POST /kayit': [200, { jeton: 'j1', kullanici: { telefon: NO, ad: 'Ada Ak' } }],
  }, { ornek: true });
  assert.deepEqual(await servis.kodGonder(NO), { tekrarSaniye: 60, sms: true });
  assert.equal(await servis.kodDogrula(NO, '482913'), null);
  assert.deepEqual(await servis.kaydol(NO, 'Ada Ak'), { telefon: NO, ad: 'Ada Ak', antrenor: true, sunucu: true });
  assert.equal(giden[2].jeton, 'Bearer k1');
  assert.deepEqual(JSON.parse(m.get('jeton')!), { telefon: NO, jeton: 'j1' });
});

test('SMS giden numarada deneme kodu geçmez', async () => {
  const { servis } = kur({ 'POST /kod/gonder': GITTI, 'POST /kod/dogrula': [200, { sonuc: 'yanlis' }] }, { ornek: true });
  await servis.kodGonder(NO);
  await assert.rejects(servis.kodDogrula(NO, DENEME_KODU), { tur: 'yanlis' });
  await assert.rejects(servis.kaydol(NO, 'Ada Ak'), { tur: 'suresi-doldu' });
});

test('SMS gönderilmeyen numara yalnızca geliştirmede örnek üyelikle girer', async () => {
  const yok: Record<string, Yanit> = { 'POST /kod/gonder': [200, { gercek: false }] };
  const gelistirme = kur(yok, { ornek: true });
  assert.equal((await gelistirme.servis.kodGonder(NO)).sms, undefined);
  assert.equal(await gelistirme.servis.kodDogrula(NO, DENEME_KODU), null);
  await gelistirme.servis.kaydol(NO, 'Ada Ak');
  assert.equal(gelistirme.m.has('jeton'), false);
  const yayin = kur({ ...yok, 'POST /kod/dogrula': [200, { sonuc: 'suresi-doldu' }] });
  await assert.rejects(yayin.servis.kodGonder(NO), { tur: 'baglanti' });
  await assert.rejects(yayin.servis.kodDogrula(NO, DENEME_KODU), { tur: 'suresi-doldu' });
});

test('kapanan oturum bildirilir, bağlantı kesilince kişi oturumda kalır', async () => {
  const k = { telefon: NO, ad: 'Ada Ak' };
  await assert.rejects(kur({ 'GET /ben': [401, {}] }, { kayit: acik }).servis.yetkileriYenile(k), { tur: 'oturum' });
  for (const y of [new Error('ağ'), [500, {}] as Yanit]) assert.equal((await kur({ 'GET /ben': y }, { kayit: acik }).servis.yetkileriYenile(k)).ad, 'Ada Ak');
  assert.equal((await kur({ 'GET /ben': [200, { telefon: NO, ad: 'Ada Er' }] }, { kayit: acik }).servis.yetkileriYenile(k)).ad, 'Ada Er');
  // Başka numaranın oturumu kullanılmaz.
  const baska = kur({}, { kayit: acik });
  await baska.servis.yetkileriYenile({ telefon: '5000000002', ad: 'X Y' });
  assert.equal(baska.giden.length, 0);
});

test('çıkışta oturum cihazdan ve sunucudan kalkar; bağlantı yoksa da çıkılır', async () => {
  for (const y of [[200, {}] as Yanit, new Error('ağ')]) {
    const { servis, giden, m } = kur({ 'DELETE /oturum': y }, { kayit: acik });
    await servis.cik();
    assert.equal(m.has('jeton'), false);
    assert.equal(giden[0].jeton, 'Bearer j1');
  }
});

test('ad değişikliği ve hesap silme sunucuya yazılır, hata gizlenmez', async () => {
  const { servis, giden, m, yanitlar } = kur({ 'PATCH /ben': [200, {}], 'DELETE /ben': [500, {}] }, { kayit: acik });
  await servis.adDegistir(NO, 'Ada Er');
  assert.equal(giden[0].govde, JSON.stringify({ ad: 'Ada Er' }));
  await assert.rejects(servis.hesapSil(NO), { tur: 'baglanti' });
  assert.ok(m.has('jeton'));
  yanitlar['DELETE /ben'] = [200, {}];
  await servis.hesapSil(NO);
  assert.equal(m.has('jeton'), false);
});
