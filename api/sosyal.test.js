import assert from 'node:assert/strict';
import { test } from 'node:test';

import { sahteKoleksiyon, sahteSosyal } from './sahteKoleksiyon.js';
import { telefonBildirimi } from './telefonBildirimi.js';
import { tesisIslemleri } from './tesis.js';

const [SAHIP, ADA, CAN, DIGER, YONETICI] = [['5000000001', 'Selin Ak'], ['5000000002', 'Ada Ak'], ['5000000003', 'Can Er'], ['5000000005', 'Nil Su'], ['5000000004', 'Ece Su']].map(([telefon, ad]) => ({ telefon, ad, oturum: `oturum-${telefon}` }));
const GUN = '2026-12-29';
const TESIS = {
  ad: 'Deneme Tenis', semt: 'Kadıköy', sehir: 'İstanbul', adres: 'Deneme Sokak No: 1', iletisimAd: 'Selin Ak', iletisimTelefon: '', nokta: { enlem: 40.99, boylam: 29.03 }, acilis: 8, kapanis: 23, aksam: 18, onay: 'otomatik', antrenorler: [],
  kortlar: [{ id: 'k1', ad: 'Kort 1', zemin: 'toprak', kapali: false, gunduzFiyat: 500, aksamFiyat: 700 }],
};
const PROFIL = { seviye: 3, sehir: 'İstanbul', semtler: ['Kadıköy'], vakitler: ['ici-aksam'], tanitim: '', gorunur: true };
const JETON = (ad) => `ExponentPushToken[${ad.padEnd(22, 'x')}]`;

async function kur(ek = {}) {
  const saat = { an: Date.parse('2026-12-28T10:00:00+03:00') };
  const simdi = () => saat.an;
  const k = { tesisler: sahteKoleksiyon([], ['_id', 'yetkili.telefon']), rezervasyonlar: sahteKoleksiyon(), kapatmalar: sahteKoleksiyon(), kilitler: sahteKoleksiyon(), ...sahteSosyal() };
  const oturumlar = sahteKoleksiyon([SAHIP, ADA, CAN].map((x) => ({ _id: x.oturum, telefon: x.telefon, tur: 'oturum', bitis: new Date(saat.an + 30 * 864e5) })));
  const [giden, sms, hatalar] = [[], [], []];
  const yanit = { bilet: () => ({ status: 'ok', id: 'b1' }), sonuc: {} };
  const getir = async (adres, { body }) => {
    const v = JSON.parse(body);
    if (adres.endsWith('getReceipts')) return { ok: true, json: async () => ({ data: yanit.sonuc }) };
    giden.push(...v);
    return { ok: true, json: async () => ({ data: v.map(yanit.bilet) }) };
  };
  const gonderim = telefonBildirimi({ cihazlar: k.cihazlar, oturumlar, degerler: k.degerler, bildirimler: k.bildirimler, tesisler: k.tesisler, getir, simdi, yaz: (m) => hatalar.push(m) });
  const t = tesisIslemleri({ ...k, gonderim, yoneticiler: [YONETICI.telefon], numaralar: [ADA.telefon, CAN.telefon], gonder: async (no, m) => void sms.push([no, m]), simdi });
  const is = async (kisi, ad, ...args) => { const s = await t.islem(kisi, ad, args); await t.bekle(); return s; };
  const id = await is(SAHIP, 'panel.tesisEkle', { ...TESIS, ...ek });
  await is(YONETICI, 'yonetim.onayla', id);
  const izin = async (kisi) => { await is(kisi, 'bildirim.izinYaz', 'verildi'); await is(kisi, 'bildirim.cihaz', JETON(`cihaz${kisi.telefon}`), 'ios'); };
  const kodlar = async (kisi, hedef = `o_${kisi.telefon}`) => (await is(kisi, 'bildirim.liste', hedef)).map((b) => b.kod);
  return { t, is, id, k, saat, giden, sms, hatalar, yanit, oturumlar, izin, kodlar, secim: (s = 19, x = {}) => ({ tesisId: id, kortId: 'k1', gun: GUN, saat: s, ...x }) };
}
const profiller = async (is) => { for (const x of [ADA, CAN]) await is(x, 'rakip.profilKaydet', PROFIL); };
/** Sunucudan dönen hiçbir veride başka bir kişinin numarası bulunmamalıdır. */
const numarasiz = (v, ...kisiler) => { for (const x of kisiler) assert.ok(!JSON.stringify(v).includes(x.telefon), 'başka kişinin numarası görünmemeli'); return v; };

test('teklif kabul edilince kort ayrılır, maç oynanır ve sonucu rakip onaylar', async () => {
  const { is, saat, secim, kodlar } = await kur();
  await profiller(is);
  const [rakip] = numarasiz(await is(ADA, 'rakip.oyuncular'), ADA, CAN);
  assert.match(rakip.no, /^s-[0-9a-f]{16}$/);
  const teklifNo = await is(ADA, 'rakip.teklifEt', { rakipNo: rakip.no, secim: secim(19, { sure: 1, tutar: 700 }), paylasim: 'ortak', mesaj: '' });
  assert.ok((await kodlar(CAN)).length >= 1, 'teklif bildirimi');
  assert.equal(await is(DIGER, 'rakip.teklif', teklifNo), null);
  await assert.rejects(is(DIGER, 'rakip.yanitla', teklifNo, 'kabul'));
  await is(CAN, 'rakip.yanitla', teklifNo, 'kabul');
  const [r] = await is(ADA, 'rezervasyon.listele');
  assert.equal(r.kayit, 'onayli');
  assert.equal((await is(CAN, 'davet.listele'))[0].id, r.id);
  assert.deepEqual((await is(DIGER, 'tesis.doluSaatler', secim().tesisId, GUN)).k1, [19]);

  await assert.rejects(is(ADA, 'mac.baslat', r.id, { rakip: CAN.ad, format: 'kisa', ilkServis: 0 }));
  saat.an = Date.parse(`${GUN}T19:05:00+03:00`);
  await assert.rejects(is(DIGER, 'mac.baslat', r.id, { rakip: CAN.ad, format: 'kisa', ilkServis: 0 }));
  const mac = await is(ADA, 'mac.baslat', r.id, { rakip: CAN.ad, format: 'kisa', ilkServis: 0 });
  assert.equal(await is(DIGER, 'mac.mac', mac), null);
  await is(ADA, 'mac.skorYaz', mac, '', '0');
  await assert.rejects(is(ADA, 'mac.skorYaz', mac, '', '1'), 'eski skorla yazılmamalı');
  await assert.rejects(is(CAN, 'mac.skorYaz', mac, '0', '01'), 'yetkisi olmayan skor girememeli');
  await is(ADA, 'mac.yetkiVer', mac, 0);
  await is(CAN, 'mac.skorYaz', mac, '0', '00');
  await is(ADA, 'mac.bitir', mac);
  numarasiz(await is(CAN, 'mac.mac', mac), ADA);
  await is(CAN, 'mac.sonucYanitla', mac, '00', 'onaylandi');
  assert.deepEqual((await is(ADA, 'rakip.paylasilabilirMaclar')).length, 1);
  await is(ADA, 'rakip.paylasimDegistir', { ekle: [mac], cikar: [] });
  const ben = await is(ADA, 'rakip.profil');
  assert.equal(numarasiz(await is(CAN, 'rakip.paylasilanMaclar', ben.no), ADA).length, 1);
});

test('aynı davet koduyla birden çok kişi aynı anda katılabilir, yanlış kod denemesi sınırlanır', async () => {
  const { is, secim } = await kur();
  const r = await is(ADA, 'rezervasyon.olustur', secim());
  const kod = await is(ADA, 'davet.olustur', r.id);
  await Promise.all([CAN, DIGER].map((x) => is(x, 'davet.kabulEt', kod)));
  assert.equal((await is(ADA, 'davet.durum', r.id)).oyuncular.length, 2);
  await assert.rejects(is(CAN, 'davet.olustur', r.id));
  const yanlis = kod === '000000' ? '000001' : '000000';
  for (let i = 0; i < 10; i++) await assert.rejects(is(YONETICI, 'davet.bul', yanlis), { tur: 'gecersiz' });
  await assert.rejects(is(YONETICI, 'davet.bul', kod), { tur: 'sinir' });
  await is(CAN, 'davet.bul', kod);
});

test('kodla katılınan rezervasyonsuz maç ve geçersiz girdiler', async () => {
  const { is } = await kur();
  const mac = await is(ADA, 'mac.serbestBaslat', { rakip: CAN.ad, format: 'kisa', ilkServis: 1, yer: 'Mahalle kortu' });
  const { kod } = (await is(ADA, 'mac.mac', mac)).yonetim;
  assert.equal(await is(CAN, 'mac.katil', kod), mac);
  assert.equal((await is(CAN, 'mac.maclar')).length, 1);
  for (const [ad, ...args] of [['mac.mac', { $ne: null }], ['mac.katil', 123456], ['mac.skorYaz', mac, '', '2'], ['rakip.profilKaydet', { ...PROFIL, seviye: 9 }], ['bildirim.cihaz', 'baska', 'ios'], ['bildirim.izinYaz', 'belki']]) await assert.rejects(is(ADA, ad, ...args), undefined, ad);
});

test('şikâyet yönetime ulaşır, profil kapatılınca oyuncu listeden çıkar', async () => {
  const { is, kodlar } = await kur();
  await profiller(is);
  const [can] = await is(ADA, 'rakip.oyuncular');
  await is(ADA, 'sikayet.gonder', can.no, { neden: 'davranis', aciklama: 'Deneme açıklaması', engelle: false });
  await assert.rejects(is(ADA, 'yonetim.sikayetler'), { durum: 403 });
  const [s] = await is(YONETICI, 'yonetim.sikayetler');
  await is(YONETICI, 'yonetim.sikayetSonuclandir', s.id, 'kapat', 'Kurallara uygun olmayan davranış');
  assert.deepEqual(await is(ADA, 'rakip.oyuncular'), []);
  assert.equal((await is(CAN, 'rakip.profil')).yonetim.tur, 'kapali');
  assert.ok((await kodlar(CAN)).length > 0);
  await is(YONETICI, 'yonetim.profilAc', s.id);
  assert.equal((await is(ADA, 'rakip.oyuncular')).length, 1);
});

test('bildirimler yalnızca sahibine gösterilir', async () => {
  const { is, id, secim, kodlar } = await kur({ onay: 'onayli' });
  await is(ADA, 'rezervasyon.olustur', secim());
  assert.ok((await kodlar(SAHIP, `t_${id}`)).length > 0);
  for (const h of [`o_${ADA.telefon}`, `t_${id}`, 'y', 'a_1', '$x']) await assert.rejects(is(CAN, 'bildirim.liste', h), { durum: 403 }, h);
  await is(SAHIP, 'bildirim.hepsiOkundu', `t_${id}`);
  assert.ok((await is(SAHIP, 'bildirim.liste', `t_${id}`)).every((b) => b.okundu));
});

test('telefona bildirim gider; izin, tercih, oturum ve silinen uygulama gözetilir, SMS yinelenmez', async () => {
  const { is, id, secim, giden, sms, izin, k, yanit, t, saat, oturumlar } = await kur({ onay: 'onayli' });
  const r = await is(ADA, 'rezervasyon.olustur', secim());
  await is(SAHIP, 'panel.yanitla', id, r.id, 'onayli');
  assert.equal(giden.length, 0, 'izin verilmeden gönderilmez');
  await izin(ADA);
  await is(SAHIP, 'panel.iptal', id, r.id, 'yagmur');
  assert.equal(giden.length, 1);
  assert.deepEqual([giden[0].to, giden[0].data.hedef, giden[0].channelId], [JETON(`cihaz${ADA.telefon}`), `o_${ADA.telefon}`, 'genel']);
  assert.ok(giden[0].data.yol.includes(r.id));
  assert.equal(sms.length, 0, 'bildirim ulaşıyorsa SMS gönderilmez');
  // Uygulaması silinen telefon, sonuç sorulduğunda kayıttan çıkar.
  yanit.sonuc = { b1: { status: 'error', details: { error: 'DeviceNotRegistered' } } };
  saat.an += 16 * 60_000;
  await t.hatirlat();
  assert.equal(k.cihazlar.kayitlar.length, 0);
  await izin(CAN);
  await oturumlar.deleteMany({ telefon: CAN.telefon });
  const c = await is(CAN, 'rezervasyon.olustur', secim(20));
  await is(SAHIP, 'panel.yanitla', id, c.id, 'reddedildi', 'Kort bakımda');
  assert.equal(giden.length, 1, 'oturumu kapanan telefona gönderilmez');
});

test('kapalı tesisin bildirimleri açılışta tek bildirimde toplanır, gece bildirimi sessiz gelir', async () => {
  const { is, id, secim, giden, izin, saat, t } = await kur({ onay: 'onayli' });
  await izin(SAHIP); await izin(ADA);
  saat.an = Date.parse('2026-12-29T02:00:00+03:00');
  const r = await is(ADA, 'rezervasyon.olustur', secim());
  await is(CAN, 'rezervasyon.olustur', secim(20));
  await t.hatirlat();
  assert.equal(giden.length, 0);
  await is(SAHIP, 'panel.yanitla', id, r.id, 'onayli');
  assert.deepEqual([giden.length, giden[0].channelId], [1, 'sessiz']);
  saat.an = Date.parse('2026-12-29T08:01:00+03:00');
  await t.hatirlat(); await t.hatirlat();
  assert.equal(giden.length, 2);
  assert.equal(giden[1].data.hedef, `t_${id}`);
});

test('iki saat kala hatırlatma sahibine ve davetliye bir kez gönderilir', async () => {
  const { is, secim, giden, izin, saat, t } = await kur();
  await izin(ADA); await izin(CAN);
  const r = await is(ADA, 'rezervasyon.olustur', secim());
  await is(CAN, 'davet.kabulEt', await is(ADA, 'davet.olustur', r.id));
  giden.length = 0;
  saat.an = Date.parse(`${GUN}T16:58:00+03:00`);
  await t.hatirlat();
  assert.equal(giden.length, 0);
  saat.an += 3 * 60_000;
  await t.hatirlat(); await t.hatirlat();
  assert.deepEqual(giden.map((x) => x.data.hedef).sort(), [`o_${ADA.telefon}`, `o_${CAN.telefon}`]);
});

test('ad değişikliği kayıtlara işlenir, hesap silinince kişisel kayıt kalmaz', async () => {
  const { is, t, k, secim, izin } = await kur();
  await profiller(is); await izin(ADA);
  const r = await is(CAN, 'rezervasyon.olustur', secim());
  await is(ADA, 'davet.kabulEt', await is(CAN, 'davet.olustur', r.id));
  await is(ADA, 'takip.ekle', secim()).catch(() => {});
  await is(ADA, 'mac.serbestBaslat', { rakip: 'Biri', format: 'kisa', ilkServis: 0, yer: '' });
  await t.adDegisti(ADA.telefon, 'Ada Yılmaz'); await t.bekle();
  assert.equal((await is(CAN, 'rakip.oyuncular'))[0].ad, 'Ada Y.');
  await t.hesapSiliniyor(ADA.telefon); await t.bekle();
  for (const [ad, x] of Object.entries(k)) assert.ok(!JSON.stringify(x.kayitlar).includes(ADA.telefon), `${ad} koleksiyonunda numara kaldı`);
});
