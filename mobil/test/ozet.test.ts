import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Paket } from '../src/ders/kurallar';
import { donemGunleri, ozetHesapla, yuzde, type OzetVerisi } from '../src/panel/ozet';
import { baslangicMs, type Rezervasyon } from '../src/rezervasyon/kurallar';
import { ORNEK_TESISLER } from '../src/tesis/ornekServis';

// 28 Aralık 2026 Pazartesi, 12:30.
const MS = baslangicMs('2026-12-28', 12) + 30 * 60_000;
const kort = (id: string) => ({ id, ad: `Kort ${id}`, zemin: 'toprak' as const, kapali: false, gunduzFiyat: 500, aksamFiyat: 700 });
const tesis = { ...ORNEK_TESISLER[0], acilis: 8, kapanis: 18, aksam: 16, kortlar: [kort('a'), kort('b')] };
let no = 0;
const rez = (gun: string, saat: number, ek: Partial<Rezervasyon> = {}): Rezervasyon => ({ id: String(++no), telefon: '', ad: '', kaynak: 'uygulama', tesisId: tesis.id, tesisAd: '', semt: '', kortId: 'a', kortAd: 'Kort a', zemin: 'toprak', kapali: false, gun, saat, tutar: 500, kayit: 'onayli', sonYanit: null, kod: '', ...ek });
const paket = (ek: Partial<Paket>): Paket => ({ id: '1', telefon: '', ad: '', tesisId: tesis.id, tesisAd: '', ders: 5, fiyat: 4000, antrenorId: 'x', antrenorAd: '', kayit: 'aktif', sonGun: null, odeme: 'Nakit', satis: '2026-12-27', ...ek });
const veri = (ek: Partial<OzetVerisi> = {}): OzetVerisi => ({ tesis, rezervasyonlar: [], kapatmalar: [], maclar: [], paketler: [], kayitGunu: null, ...ek });

test('dönemler bugünü içerir, önceki dönem hemen öncesindedir', () => {
  assert.deepEqual(donemGunleri('gecen7', MS), { bas: '2026-12-22', bit: '2026-12-28', oncekiBas: '2026-12-15' });
  assert.deepEqual(donemGunleri('gelecek7', MS), { bas: '2026-12-28', bit: '2027-01-03', oncekiBas: null });
});

test('geçmişte yalnızca başlamış, gelecekte yalnızca başlamamış saatler sayılır', () => {
  const rezervasyonlar = [rez('2026-12-28', 12), rez('2026-12-28', 13), rez('2026-12-29', 8)];
  const [g, i] = [ozetHesapla(veri({ rezervasyonlar }), 'gecen7', MS), ozetHesapla(veri({ rezervasyonlar }), 'gelecek7', MS)];
  // Altı tam gün ve bugünün 08-12 saatleri, iki kortta.
  assert.deepEqual(g.toplam, { dolu: 1, kapasite: 6 * 20 + 10 });
  assert.deepEqual(i.toplam, { dolu: 2, kapasite: 6 * 20 + 10 });
  assert.equal(g.kortTutari + i.kortTutari, 1500);
});

test('iptal, ret, yanıtsız ve bekleyen kayıtlar doluluk ve gelire girmez', () => {
  const o = ozetHesapla(veri({ rezervasyonlar: [rez('2026-12-27', 9, { kayit: 'iptal' }), rez('2026-12-27', 10, { kayit: 'reddedildi' }), rez('2026-12-27', 11, { kayit: 'bekliyor', sonYanit: MS - 1 }), rez('2026-12-27', 12)] }), 'gecen7', MS);
  assert.deepEqual([o.toplam.dolu, o.kortTutari, o.rezervasyon, o.iptal, o.yanitsiz], [1, 500, 1, 1, 1]);
});

test('ücret saatlere, korta ve güne ayrılır; ders ve maç geliri artırmaz', () => {
  const o = ozetHesapla(veri({
    rezervasyonlar: [rez('2026-12-26', 15, { sure: 2, tutar: 1200, ucretler: [500, 700] }), rez('2026-12-26', 9, { kortId: 'b', tutar: 0, ders: { paketId: '1', antrenorId: 'x', antrenorAd: '' } })],
    maclar: [{ gun: '2026-12-26', kortId: 'b', saat: 10 }],
  }), 'gecen7', MS);
  assert.deepEqual(o.kullanim, { kiralama: 2, ders: 1, turnuva: 1 });
  assert.deepEqual(o.kortlar.map((k) => [k.id, k.dolu, k.tutar]), [['a', 2, 1200], ['b', 2, 0]]);
  assert.deepEqual([o.rezervasyon, o.gunler[5].dolu, o.gunler[0].dolu, o.saatler.find((x) => x.saat === 16)?.dolu], [1, 4, 0, 1]);
  assert.equal(o.kortlar.reduce((n, k) => n + k.tutar, 0), o.kortTutari);
});

test('kapatılan saatler kapasiteden düşer, yeniden açılan düşmez', () => {
  const k = { tesisId: tesis.id, gun: '2026-12-27', bas: 8, bit: 13, kortIdler: ['a', 'b'], neden: 'yagmur' as const };
  assert.equal(ozetHesapla(veri({ kapatmalar: [{ ...k, id: '1' }] }), 'gecen7', MS).toplam.kapasite, 120);
  assert.equal(ozetHesapla(veri({ kapatmalar: [{ ...k, id: '1', acildi: true }] }), 'gecen7', MS).toplam.kapasite, 130);
});

test('kaldırılan kort ve eski saatteki kayıtlar oranı yüzde 100 üstüne çıkarmaz', () => {
  const o = ozetHesapla(veri({ rezervasyonlar: [rez('2026-12-27', 20), rez('2026-12-27', 9, { kortId: 'z', kortAd: 'Eski kort' })] }), 'gecen7', MS);
  assert.equal(o.toplam.kapasite, 132);
  assert.deepEqual(o.kortlar.at(-1), { id: 'z', ad: 'Eski kort', dolu: 1, kapasite: 1, tutar: 500 });
  assert.equal(yuzde(o.saatler.at(-1)!), 100);
});

test('yeni tesiste kayıttan önceki günler sayılmaz ve önceki dönemle karşılaştırılmaz', () => {
  const o = ozetHesapla(veri({ kayitGunu: '2026-12-27' }), 'gecen7', MS);
  assert.equal(o.toplam.kapasite, 30);
  assert.equal(o.onceki, null);
  assert.deepEqual(ozetHesapla(veri({ rezervasyonlar: [rez('2026-12-20', 9)] }), 'gecen7', MS).onceki, { dolu: 1, kapasite: 140 });
});

test('paket geliri tanımlandığı güne yazılır; iptal edilen ve dönem dışındaki sayılmaz', () => {
  const paketler = [paket({}), paket({ satis: '2026-12-01', odeme: null }), paket({ kayit: 'iptal' }), paket({ kayit: 'talep', satis: undefined, odeme: null })];
  const o = ozetHesapla(veri({ paketler }), 'gecen7', MS);
  assert.deepEqual([o.paketTutari, o.paketAdet, o.odenmeyen], [4000, 1, 4000]);
  assert.equal(ozetHesapla(veri({ paketler }), 'gelecek7', MS).paketTutari, 0);
});
