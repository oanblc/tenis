import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ADA, CAN, DIGER, kur } from './ortakDeneme.js';

const FOTO = { dosyaTuru: 'image/jpeg', boyut: 3 };
async function macli() {
  const s = await kur();
  const mac = await s.is(ADA, 'mac.serbestBaslat', { rakip: 'Mert Kaya', format: 'kisa', ilkServis: 0, yer: 'Kort' });
  await s.is(CAN, 'mac.katil', (await s.is(ADA, 'mac.mac', mac)).yonetim.kod);
  const yukle = async (kisi, v = FOTO, ...ek) => { const b = await s.is(kisi, 'ani.baslat', mac, v); s.dosyalar.set(b.yukle.slice(6), v.boyut); return s.is(kisi, 'ani.tamamla', b.id, ...ek); };
  return { ...s, mac, yukle };
}

test('anıyı maça katılanlar ekler, oyuncu hepsini görür, silinince dosya da kaldırılır', async () => {
  const { is, mac, yukle, dosyalar, medyaKaydi, k } = await macli();
  await assert.rejects(is(DIGER, 'ani.baslat', mac, FOTO), { durum: 403 });
  const id = await yukle(CAN);
  await yukle(ADA, { dosyaTuru: 'video/mp4', boyut: 9 }, 12);
  const { anilar } = await is(ADA, 'ani.mac', mac);
  assert.deepEqual(anilar.map((a) => a.tur), ['foto', 'video']);
  assert.match(anilar[0].dosya, /^https:/);
  assert.equal((await is(CAN, 'ani.mac', mac)).anilar.length, 1, 'oyuncu olmayan yalnızca kendi çekimini görür');
  assert.equal(await is(DIGER, 'ani.mac', mac), null);
  await assert.rejects(is(DIGER, 'ani.sil', id));
  await is(ADA, 'ani.sil', id);
  assert.deepEqual([dosyalar.size, medyaKaydi.kayitlar.length, k.anilar.kayitlar.length], [1, 1, 1]);
});

test('başkasının yüklemesi tamamlanamaz, yarım yükleme anı oluşturmaz, hesap silinince çekimler kaldırılır', async () => {
  const { is, mac, yukle, dosyalar, k, t } = await macli();
  const b = await is(CAN, 'ani.baslat', mac, FOTO);
  await assert.rejects(is(ADA, 'ani.tamamla', b.id), { durum: 404 });
  await assert.rejects(is(CAN, 'ani.tamamla', b.id), { durum: 409 });
  await is(CAN, 'ani.vazgec', b.id);
  assert.equal(k.anilar.kayitlar.length, 0);
  await yukle(CAN);
  await t.hesapSiliniyor(CAN.telefon);
  await new Promise((r) => setTimeout(r, 20));
  assert.deepEqual([k.anilar.kayitlar.length, dosyalar.size], [0, 0]);
});
