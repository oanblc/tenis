import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ADA, CAN, DIGER, HOCA, SAHIP, kur } from './ortakDeneme.js';

const GUN = '2026-12-29';
const paketliKur = async (ek) => {
  const s = await kur(ek);
  await s.is(SAHIP, 'panel.ayarKaydet', s.id, { paketler: [{ ders: 5, fiyat: 4000 }], dersIptalSaat: 6 });
  return s;
};
const paketAl = async ({ is, id }, kisi = ADA) => {
  const p = await is(kisi, 'ders.talepEt', { tesisId: id, ders: 5, antrenorId: 'a1' });
  await is(SAHIP, 'dersPanel.tanimla', id, p.id, 'a1', 'Nakit');
  return p.id;
};

test('paket talebi, ders ayırma, katılım, not ve kalan ders', async () => {
  const s = await paketliKur();
  const { is, id, t, saat, kodlar } = s;
  assert.deepEqual(await t.roller(HOCA.telefon), { antrenor: true });
  assert.ok(!JSON.stringify(await is(ADA, 'tesis.tesis', id)).includes(HOCA.telefon), 'antrenörün numarası oyuncuya gitmemeli');
  assert.equal((await is(SAHIP, 'panel.antrenorler', id))[0].telefon, HOCA.telefon);
  assert.ok((await kodlar(HOCA, `a_${HOCA.telefon}`)).includes('hocaEklendi'));
  await assert.rejects(is(ADA, 'bildirim.liste', `a_${HOCA.telefon}`), { durum: 403 });
  const p = await paketAl(s);
  assert.ok((await kodlar(ADA)).includes('paketOnay'));
  assert.equal(await is(CAN, 'ders.paket', p), null);
  await assert.rejects(is(CAN, 'dersPanel.paketler', id), { durum: 403 });
  const [ilk] = await is(ADA, 'ders.uygunSaatler', p, GUN);
  const r = await is(ADA, 'ders.dersAyir', p, GUN, ilk.saat);
  assert.deepEqual((await is(CAN, 'tesis.doluSaatler', id, GUN))[r.kortId], [ilk.saat]);
  assert.deepEqual((await is(ADA, 'rezervasyon.cakisanlar', { gun: GUN, saat: ilk.saat })).map((x) => x.ad), ['Kerem Usta ile ders']);
  const [d] = await is(HOCA, 'antrenor.program');
  assert.equal(d.id, r.id);
  assert.ok(!JSON.stringify(d).includes(ADA.telefon));
  await assert.rejects(is(CAN, 'antrenor.katilim', r.id, 'geldi'));
  await assert.rejects(is(HOCA, 'antrenor.katilim', r.id, 'geldi'), undefined, 'ders başlamadan işlenmemeli');
  saat.an = Date.parse(`${GUN}T${String(ilk.saat).padStart(2, '0')}:30:00+03:00`);
  await is(HOCA, 'antrenor.katilim', r.id, 'geldi');
  await is(HOCA, 'antrenor.notKaydet', r.id, { metin: 'Servis çalışıldı', paylasildi: false });
  assert.equal(await is(ADA, 'ders.antrenorNotu', r.id), null);
  await is(HOCA, 'antrenor.notKaydet', r.id, { metin: 'Servis çalışıldı', paylasildi: true });
  assert.equal(await is(ADA, 'ders.antrenorNotu', r.id), 'Servis çalışıldı');
  assert.ok((await kodlar(ADA)).includes('dersNot'));
  assert.equal((await is(ADA, 'ders.paketler'))[0].sayim.kalan, 4);
  await assert.rejects(is(SAHIP, 'panel.antrenorCikar', id, 'a1'), { tur: 'gecersiz' });
  await assert.rejects(t.hesapSiliniyor(HOCA.telefon), /Antrenör/);
});

test('aynı antrenörün aynı saatine iki öğrenci ders ayıramaz, izinli gün kapalıdır', async () => {
  const s = await paketliKur();
  const { is, k } = s;
  const [a, c] = [await paketAl(s), await paketAl(s, CAN)];
  const sonuc = await Promise.allSettled([is(ADA, 'ders.dersAyir', a, GUN, 10), is(CAN, 'ders.dersAyir', c, GUN, 10)]);
  assert.deepEqual(sonuc.map((x) => x.status).sort(), ['fulfilled', 'rejected']);
  assert.equal(k.rezervasyonlar.kayitlar.length, 1);
  await is(HOCA, 'antrenor.izinEkle', { bas: '2026-12-30', bit: '2026-12-30' });
  assert.deepEqual(await is(ADA, 'ders.uygunSaatler', a, '2026-12-30'), []);
  await assert.rejects(is(DIGER, 'antrenor.izinEkle', { bas: '2026-12-30', bit: '2026-12-30' }));
});

test('paket iptalinde dersler sona erer ve tek SMS gider; hesap silinince kişisel bilgi kalmaz', async () => {
  const sms = [];
  const s = await paketliKur({ gonder: async (no, m) => void sms.push([no, m]) });
  const { is, id, t, k } = s;
  const p = await paketAl(s);
  for (const x of [10, 11]) await is(ADA, 'ders.dersAyir', p, GUN, x);
  await is(SAHIP, 'dersPanel.iptal', id, p);
  assert.equal(sms.length, 1);
  assert.ok((await is(ADA, 'rezervasyon.listele')).every((r) => r.kayit === 'iptal'));
  await is(ADA, 'ders.talepEt', { tesisId: id, ders: 5, antrenorId: 'a1' });
  await t.hesapSiliniyor(ADA.telefon);
  assert.ok(k.paketler.kayitlar.every((x) => x.telefon === '' && x.kayit !== 'talep'));
  assert.ok(!JSON.stringify([k.paketler.kayitlar, k.rezervasyonlar.kayitlar]).includes(ADA.telefon));
});

test('ders ve antrenör hatırlatmaları zamanında gönderilir', async () => {
  const s = await paketliKur();
  const { is, t, saat, kodlar } = s;
  const p = await paketAl(s);
  await is(ADA, 'ders.dersAyir', p, '2026-12-30', 18);
  saat.an = Date.parse('2026-12-29T21:05:00+03:00');
  await t.hatirlat();
  assert.ok((await kodlar(HOCA, `a_${HOCA.telefon}`)).includes('hocaGun'));
  saat.an = Date.parse('2026-12-30T09:05:00+03:00');
  await t.hatirlat();
  assert.ok((await kodlar(ADA)).includes('dersHatirlat'));
  saat.an = Date.parse('2026-12-30T19:05:00+03:00');
  await t.hatirlat();
  assert.ok((await kodlar(HOCA, `a_${HOCA.telefon}`)).includes('hocaKatilim'));
});
