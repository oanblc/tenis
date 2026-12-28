import assert from 'node:assert/strict';
import { test } from 'node:test';

import { kimlik } from './kimlik.js';
import { sahteKoleksiyon, sahteSosyal } from './sahteKoleksiyon.js';
import { tesisIslemleri } from './tesis.js';
import { uygulama } from './uygulama.js';

const [SAHIP, OYUNCU, DIGER, YONETICI] = [['5000000001', 'Selin Ak'], ['5000000002', 'Ada Ak'], ['5000000003', 'Can Er'], ['5000000004', 'Ece Su']].map(([telefon, ad]) => ({ telefon, ad }));
const kortlar = [
  { id: 'k1', ad: 'Kort 1', zemin: 'toprak', kapali: false, gunduzFiyat: 500, aksamFiyat: 700 },
  { id: 'k2', ad: 'Kort 2', zemin: 'sert', kapali: true, gunduzFiyat: 400, aksamFiyat: 600 },
];
const YENI = { ad: 'Deneme Tenis', semt: 'Kadıköy', sehir: 'istanbul', adres: 'Deneme Sokak No: 1', iletisimAd: 'Selin Ak', iletisimTelefon: '', nokta: { enlem: 40.99, boylam: 29.03 }, acilis: 8, kapanis: 23, aksam: 18, onay: 'otomatik', kortlar, antrenorler: [] };
const GUN = '2026-12-29';

async function kur({ yayin = true, ...ek } = {}) {
  const saat = { an: Date.parse('2026-12-28T10:00:00+03:00') };
  const k = { tesisler: sahteKoleksiyon([], ['_id', 'yetkili.telefon']), rezervasyonlar: sahteKoleksiyon(), kapatmalar: sahteKoleksiyon(), kilitler: sahteKoleksiyon(), ...sahteSosyal() };
  const giden = [];
  const t = tesisIslemleri({ ...k, yoneticiler: [YONETICI.telefon], numaralar: [OYUNCU.telefon], gonder: async (no, m) => void giden.push([no, m]), simdi: () => saat.an });
  const id = await t.islem(SAHIP, 'panel.tesisEkle', [{ ...YENI, ...ek }]);
  if (yayin) await t.islem(YONETICI, 'yonetim.onayla', [id]);
  return { t, id, k, saat, giden, secim: (s, kortId = 'k1', x = {}) => ({ tesisId: id, kortId, gun: GUN, saat: s, ...x }) };
}

test('eklenen tesis onaylanana kadar yalnızca yetkilisine görünür, numarası oyuncuya gitmez', async () => {
  const { t, id } = await kur({ yayin: false });
  assert.match(id, /^s-[0-9a-f]{16}$/);
  assert.deepEqual(await t.islem(OYUNCU, 'tesis.tesisler', []), []);
  assert.equal(await t.islem(OYUNCU, 'tesis.tesis', [id]), null);
  assert.equal((await t.islem(SAHIP, 'tesis.tesis', [id])).yayinda, false);
  assert.deepEqual(await t.roller(SAHIP.telefon), { tesisId: id });
  await assert.rejects(t.islem(OYUNCU, 'yonetim.basvurular', []), { durum: 403 });
  assert.equal((await t.islem(YONETICI, 'yonetim.basvurular', []))[0].yetkili.telefon, SAHIP.telefon);
  await t.islem(YONETICI, 'yonetim.duzeltmeIste', [id, 'Adresi tamamlayınız']);
  await t.islem(SAHIP, 'panel.incelemeyeGonder', [id]);
  await t.islem(YONETICI, 'yonetim.onayla', [id]);
  const [{ tesis, enYakin }] = await t.islem(OYUNCU, 'tesis.tesisler', [0, 'İstanbul']);
  assert.equal(tesis.sehir, 'İstanbul');
  assert.deepEqual(enYakin, { gun: '2026-12-28', saat: 11 });
  assert.ok(!JSON.stringify(tesis).includes(SAHIP.telefon));
  assert.deepEqual(await t.islem(OYUNCU, 'tesis.tesisler', [0, 'Adana']), []);
  assert.deepEqual(await t.islem(OYUNCU, 'tesis.iller', []), [{ il: 'İstanbul', adet: 1 }]);
  await assert.rejects(t.islem(SAHIP, 'panel.tesisEkle', [YENI]), { tur: 'gecersiz' });
});

test('aynı saate aynı anda gelen istekten yalnızca biri kabul edilir', async () => {
  const { t, k, secim } = await kur();
  const kisiler = Array.from({ length: 12 }, (_, i) => ({ telefon: `50000001${String(i).padStart(2, '0')}`, ad: 'Ada Ak' }));
  const s = await Promise.allSettled(kisiler.map((x) => t.islem(x, 'rezervasyon.olustur', [secim(10)])));
  assert.equal(s.filter((x) => x.status === 'fulfilled').length, 1);
  assert.ok(s.filter((x) => x.status === 'rejected').every((x) => x.reason.tur === 'dolu'));
  assert.equal(k.rezervasyonlar.kayitlar.length, 1);
  assert.equal(k.kilitler.kayitlar.length, 0);
});

test('talep, onay, iptal ve saatin yeniden açılması', async () => {
  const { t, id, saat, secim } = await kur({ onay: 'onayli' });
  const r = await t.islem(OYUNCU, 'rezervasyon.olustur', [secim(10, 'k1', { sure: 2, tutar: 1000 })]);
  assert.deepEqual([r.kayit, r.telefon, r.tutar], ['bekliyor', OYUNCU.telefon, 1000]);
  assert.equal((await t.islem(SAHIP, 'panel.talepler', [id])).length, 1);
  await t.islem(SAHIP, 'panel.yanitla', [id, r.id, 'onayli']);
  assert.equal((await t.islem(OYUNCU, 'rezervasyon.getir', [r.id])).kayit, 'onayli');
  assert.deepEqual((await t.islem(DIGER, 'tesis.doluSaatler', [id, GUN])).k1, [10, 11]);
  assert.equal(await t.islem(DIGER, 'rezervasyon.getir', [r.id]), null);
  await assert.rejects(t.islem(DIGER, 'rezervasyon.iptal', [r.id]), { tur: 'degistirilemez' });
  await t.islem(OYUNCU, 'rezervasyon.iptal', [r.id]);
  assert.deepEqual(await t.islem(DIGER, 'tesis.doluSaatler', [id, GUN]), {});
  const ikinci = await t.islem(OYUNCU, 'rezervasyon.olustur', [secim(10)]);
  saat.an += 31 * 60_000;
  await assert.rejects(t.islem(SAHIP, 'panel.yanitla', [id, ikinci.id, 'onayli']), { tur: 'degistirilemez' });
  assert.deepEqual(await t.islem(DIGER, 'tesis.doluSaatler', [id, GUN]), {});
});

test('tesis işlemlerini yalnızca o tesisin yetkilisi yapar', async () => {
  const { t, id, secim } = await kur();
  const istek = { tesisId: id, gun: GUN, bas: 10, bit: 12, kortIdler: ['k1'], neden: 'bakim' };
  for (const [ad, ...args] of [['takvim', id, GUN], ['talepler', id], ['getir', id, 'x'], ['yanitla', id, 'x', 'onayli'], ['iptal', id, 'x'], ['ayarKaydet', id, { acikSinir: 5 }], ['bilgiKaydet', id, YENI], ['dogrulama', id],
    ['incelemeyeGonder', id], ['kapatmalar', id, GUN], ['saatDisi', id, 9, 20], ['kortAc', id, 'x'], ['kaydet', { telefon: '', ad: 'Ada Ak' }, secim(10)], ['kapatmaPlani', istek], ['kapat', istek, []]]) {
    await assert.rejects(t.islem(OYUNCU, `panel.${ad}`, args), { durum: 403 }, ad);
  }
});

test('onaylanmamış tesis yazdığı numaraya SMS gönderemez', async () => {
  for (const yayin of [false, true]) {
    const { t, id, giden, secim } = await kur({ yayin });
    const r = await t.islem(SAHIP, 'panel.kaydet', [{ telefon: OYUNCU.telefon, ad: 'Ada Er' }, secim(15)]);
    await t.islem(SAHIP, 'panel.iptal', [id, r.id]);
    assert.equal(giden.length, yayin ? 1 : 0);
  }
});

test('tesisin iptali ve kort kapatması oyuncuya SMS ile bildirilir', async () => {
  const { t, id, giden, secim } = await kur();
  const [a, b] = [await t.islem(OYUNCU, 'rezervasyon.olustur', [secim(10)]), await t.islem(OYUNCU, 'rezervasyon.olustur', [secim(13)])];
  const c = await t.islem(SAHIP, 'panel.kaydet', [{ telefon: DIGER.telefon, ad: 'Can Er' }, secim(15)]);
  await t.islem(SAHIP, 'panel.iptal', [id, a.id]);
  await t.islem(SAHIP, 'panel.iptal', [id, c.id]);
  const istek = { tesisId: id, gun: GUN, bas: 13, bit: 14, kortIdler: ['k1'], neden: 'yagmur' };
  const plan = await t.islem(SAHIP, 'panel.kapatmaPlani', [istek]);
  assert.equal(plan[0].yeniKort.id, 'k2');
  await assert.rejects(t.islem(SAHIP, 'panel.kapat', [istek, []]), { tur: 'plan-degisti' });
  await t.islem(SAHIP, 'panel.kapat', [istek, JSON.parse(JSON.stringify(plan))]);
  assert.equal((await t.islem(OYUNCU, 'rezervasyon.getir', [b.id])).kortAd, 'Kort 2');
  assert.deepEqual(giden.map((x) => x[0]), [OYUNCU.telefon, OYUNCU.telefon], 'listede olmayan numaraya SMS gitmez');
  assert.match(giden[0][1], /Deneme Tenis.*iptal/s);
  const [kapatma] = await t.islem(SAHIP, 'panel.kapatmalar', [id, GUN]);
  await t.islem(SAHIP, 'panel.kortAc', [id, kapatma.id]);
  assert.deepEqual(await t.islem(SAHIP, 'panel.kapatmalar', [id, GUN]), []);
});

test('ayarlar denetlenir, yalnızca bilinen alanlar yazılır', async () => {
  const { t, id, k, secim } = await kur();
  await t.islem(SAHIP, 'panel.ayarKaydet', [id, { acikSinir: 1, yetkili: { telefon: OYUNCU.telefon }, dogrulama: { durum: 'x' }, antrenorler: [{ id: 'a1', ad: 'Ada Ak', telefon: OYUNCU.telefon }] }]);
  const d = k.tesisler.kayitlar[0];
  assert.deepEqual([d.acikSinir, d.yetkili.telefon, d.dogrulama.durum, d.antrenorler], [1, SAHIP.telefon, 'onayli', []]);
  await assert.rejects(t.islem(SAHIP, 'panel.ayarKaydet', [id, { paketler: [{ ders: 5, fiyat: 100 }] }]), { tur: 'gecersiz' }, 'antrenörsüz paket');
  await assert.rejects(t.islem(SAHIP, 'panel.ayarKaydet', [id, { kapanis: 7 }]), { tur: 'gecersiz' });
  await t.islem(OYUNCU, 'rezervasyon.olustur', [secim(10)]);
  await assert.rejects(t.islem(OYUNCU, 'rezervasyon.olustur', [secim(12)]), { tur: 'sinir' });
  await assert.rejects(t.islem(SAHIP, 'panel.ayarKaydet', [id, { kortlar: [kortlar[1]] }]), { tur: 'gecersiz' });
});

test('bozuk ve kötü niyetli istekler reddedilir', async () => {
  const { t, id, secim } = await kur();
  for (const [ad, ...args] of [
    ['constructor'], ['tesis.yok'], ['tesis.tesis', { $ne: 1 }], ['tesis.doluSaatler', id, '2026-13-40'], ['tesis.doluSaatler', id, { $gt: '' }], ['rezervasyon.getir', { $ne: null }],
    ['rezervasyon.olustur', secim(10.5)], ['rezervasyon.olustur', secim(10, { $ne: 1 })], ['rezervasyon.olustur', secim(10, 'k1', { sure: 4 })], ['rezervasyon.olustur', null], ['panel.tesisEkle', []],
  ]) await assert.rejects(t.islem(OYUNCU, ad, args), { durum: 400 }, `${ad} ${JSON.stringify(args)}`);
  await assert.rejects(t.islem(OYUNCU, 'rezervasyon.olustur', [{ ...secim(10), gun: '2027-03-01' }]), { tur: 'gecersiz' });
  await assert.rejects(t.islem(OYUNCU, 'rezervasyon.olustur', [secim(10, 'k1', { tutar: 1 })]), { tur: 'ucret-degisti' });
});

test('ad değişikliği ve hesap silme rezervasyonlara işlenir', async () => {
  const { t, id, k, secim } = await kur();
  const r = await t.islem(OYUNCU, 'rezervasyon.olustur', [secim(10)]);
  await t.adDegisti(OYUNCU.telefon, 'Ada Er');
  assert.equal((await t.islem(SAHIP, 'panel.getir', [id, r.id])).ad, 'Ada Er');
  await assert.rejects(t.hesapSiliniyor(SAHIP.telefon), { tur: 'degistirilemez' });
  await t.hesapSiliniyor(OYUNCU.telefon);
  const [son] = k.rezervasyonlar.kayitlar;
  assert.deepEqual([son.kayit, son.telefon, son.ad], ['iptal', '', 'Silinmiş hesap']);
});

test('takılı kalan kilidin süresi dolunca işlem sürer', async () => {
  const { t, id, k, secim } = await kur();
  k.kilitler.kayitlar.push({ _id: id, sahip: 'x', bitis: Date.now() + 80 });
  await t.islem(OYUNCU, 'rezervasyon.olustur', [secim(10)]);
  assert.equal(k.kilitler.kayitlar.length, 0);
});

test('islem ucu oturum ister, hatayı metniyle döner, roller girişte gelir', async () => {
  const { t, id, secim } = await kur();
  const kisiler = sahteKoleksiyon([{ _id: '1', ...SAHIP }], ['_id', 'telefon']);
  const im = kimlik({ kisiler, oturumlar: sahteKoleksiyon(), kodlar: sahteKoleksiyon(), tesisler: t, gizli: 'g', numaralar: [SAHIP.telefon], gonder: async () => {}, uret: () => '482913' });
  await im.kodGonder(SAHIP.telefon);
  const { jeton, kullanici } = await im.kodDogrula(SAHIP.telefon, '482913');
  assert.equal(kullanici.tesisId, id);
  const sunucu = uygulama({ kimlik: im, tesisler: t, medya: {}, durum: async () => ({}), anahtar: 'a' });
  await new Promise((r) => sunucu.listen(0, '127.0.0.1', r));
  try {
    const iste = async (yetki, ad, ...args) => {
      const y = await fetch(`http://127.0.0.1:${sunucu.address().port}/islem`, { method: 'POST', headers: { authorization: yetki, 'content-type': 'application/json' }, body: JSON.stringify({ ad, args }) });
      return [y.status, await y.json()];
    };
    assert.equal((await iste('', 'tesis.tesisler'))[0], 401);
    assert.equal((await iste('Bearer yanlis', 'tesis.tesisler'))[0], 401);
    assert.equal((await iste(`Bearer ${jeton}`, 'tesis.tesisler', null, 'İstanbul'))[1].sonuc.length, 1);
    await iste(`Bearer ${jeton}`, 'rezervasyon.olustur', secim(10));
    const [kod, veri] = await iste(`Bearer ${jeton}`, 'rezervasyon.olustur', secim(10));
    assert.deepEqual([kod, veri.hata], [409, 'dolu']);
    assert.match(veri.mesaj, /uygun değildir/);
    await assert.rejects(im.hesapSil(jeton), { tur: 'degistirilemez' });
  } finally {
    sunucu.close();
  }
});
