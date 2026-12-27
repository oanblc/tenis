import assert from 'node:assert/strict';
import { test } from 'node:test';

import { DENEME_KODU, sahteServis } from '../src/giris/sahteServis';
import { smsAdresi, smsIstemcisi } from '../src/giris/smsIstemcisi';

const NO = '5000000001';
const depo = () => {
  const m = new Map<string, string>();
  return { oku: async (a: string) => m.get(a) ?? null, yaz: async (a: string, d: string) => void m.set(a, d) };
};
type Yanit = [durum: number, veri: object];
const sunucu = (yanitlar: Record<string, Yanit | Error>) =>
  smsIstemcisi('http://x', (async (adres: string) => {
    const y = yanitlar[adres.replace('http://x', '')] ?? new Error('yok');
    if (y instanceof Error) throw y;
    return new Response(JSON.stringify(y[1]), { status: y[0] });
  }) as typeof fetch);
const kur = (yanitlar: Record<string, Yanit | Error>) => sahteServis(depo(), Date.now, 0, undefined, sunucu(yanitlar));
const ACIK: Yanit = [200, { tamam: true }];

test('sunucu adresi yalnızca yerel ağda bulunur', () => {
  assert.equal(smsAdresi('192.168.1.102:8097'), 'http://192.168.1.102:8096');
  assert.equal(smsAdresi('localhost:8097'), 'http://localhost:8096');
  for (const h of ['spor.boltexpo.dev', '8.8.8.8:80', '10.example.com', undefined]) assert.equal(smsAdresi(h), null);
});

test('SMS giden numarada kodu sunucu denetler, deneme kodu geçmez', async () => {
  const gonder: Yanit = [200, { gercek: true, tekrarSaniye: 40 }];
  const yanlis = kur({ '/durum': ACIK, '/kod/gonder': gonder, '/kod/dogrula': [200, { sonuc: 'yanlis' }] });
  assert.deepEqual(await yanlis.kodGonder(NO), { tekrarSaniye: 40, sms: true });
  await assert.rejects(yanlis.kodDogrula(NO, DENEME_KODU), { tur: 'yanlis' });
  await assert.rejects(yanlis.kaydol(NO, 'Ada Ak'), { tur: 'suresi-doldu' });
  const dogru = kur({ '/durum': ACIK, '/kod/gonder': gonder, '/kod/dogrula': [200, { sonuc: 'tamam' }] });
  await dogru.kodGonder(NO);
  assert.equal(await dogru.kodDogrula(NO, '482913'), null);
  assert.equal((await dogru.kaydol(NO, 'Ada Ak')).ad, 'Ada Ak');
});

test('sunucu kapalıysa veya numara listede değilse deneme kodu kullanılır', async () => {
  for (const s of [kur({}), kur({ '/durum': ACIK, '/kod/gonder': [200, { gercek: false }] })]) {
    assert.equal((await s.kodGonder(NO)).sms, undefined);
    assert.equal(await s.kodDogrula(NO, DENEME_KODU), null);
  }
});

test('gönderim başladıktan sonraki hatada deneme koduna dönülmez', async () => {
  await assert.rejects(kur({ '/durum': ACIK, '/kod/gonder': [502, {}] }).kodGonder(NO), { tur: 'baglanti' });
  await assert.rejects(kur({ '/durum': ACIK, '/kod/gonder': [429, {}] }).kodGonder(NO), { tur: 'bekle' });
  await assert.rejects(kur({ '/durum': ACIK, '/kod/gonder': new Error('zaman aşımı') }).kodGonder(NO));
});
