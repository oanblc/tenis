import assert from 'node:assert/strict';
import { test } from 'node:test';

import { YONETIM_MS, kimlik } from './kimlik.js';
import { sahteKoleksiyon, sahteSosyal } from './sahteKoleksiyon.js';
import { tesisIslemleri } from './tesis.js';
import { uygulama } from './uygulama.js';
import { aramaKalibi, raporla, yonetim } from './yonetim.js';
import { panelDosyalari, yonetimSunucusu } from './yonetimSunucu.js';

const YONETICI = '5000000009', SAHIP = '5000000001', OYUNCU = '5000000002';
const YENI = { ad: 'Deneme Tenis', semt: 'Kadıköy', sehir: 'İstanbul', adres: 'Deneme Sokak No: 1', nokta: { enlem: 40.99, boylam: 29.03 }, acilis: 8, kapanis: 18, aksam: 17, onay: 'otomatik', kortlar: [{ id: 'k1', ad: 'Kort 1', zemin: 'toprak', kapali: false, gunduzFiyat: 500, aksamFiyat: 700 }] };

async function kur(t) {
  const saat = { an: Date.parse('2026-12-28T10:00:00+03:00') };
  const simdi = () => saat.an;
  const giden = [], yoneticiler = [YONETICI];
  const kisiler = sahteKoleksiyon([[SAHIP, 'Selin Ak'], [OYUNCU, 'İrem Işık'], [YONETICI, 'Ece Su']].map(([telefon, ad]) => ({ _id: `k-${telefon.at(-1)}`, telefon, ad, kayit: new Date(saat.an) })), ['_id', 'telefon']);
  const oturumlar = sahteKoleksiyon(), kodlar = sahteKoleksiyon(), kayitlar = sahteKoleksiyon(), haberler = sahteKoleksiyon();
  const kay = { tesisler: sahteKoleksiyon([], ['_id', 'yetkili.telefon']), rezervasyonlar: sahteKoleksiyon(), kapatmalar: sahteKoleksiyon(), kilitler: sahteKoleksiyon(), ...sahteSosyal() };
  const tes = tesisIslemleri({ ...kay, haberler, yoneticiler, simdi });
  const k = kimlik({ kisiler, oturumlar, kodlar, tesisler: tes, gizli: 'g', numaralar: [YONETICI, OYUNCU], yoneticiler, simdi, uret: () => '482913', gonder: async (no) => void giden.push(no) });
  const y = yonetim({ kisiler, oturumlar, ...kay, kayitlar, haberler, tesisIslem: tes.islem, oturumMs: 90 * 864e5, simdi });
  const sunucu = uygulama({ kimlik: k, tesisler: tes, medya: {}, durum: async () => ({}), anahtar: 'x', yonetim: yonetimSunucusu({ kimlik: k, yonetim: y, dosyalar: await panelDosyalari(), oturumSn: YONETIM_MS / 1000 }) });
  await new Promise((r) => sunucu.listen(0, '127.0.0.1', r));
  t.after(() => sunucu.close());
  const kokAdres = `http://127.0.0.1:${sunucu.address().port}`;
  let cerez = '';
  const iste = async (yontem, yol, govde, basliklar = {}) => {
    const c = await fetch(kokAdres + yol, { method: yontem, redirect: 'manual', headers: { ...(govde && { 'content-type': 'application/json' }), cookie: cerez, ...basliklar }, body: govde && JSON.stringify(govde) });
    const ham = await c.text();
    return { kod: c.status, basliklar: c.headers, ham, veri: c.headers.get('content-type')?.includes('json') ? JSON.parse(ham) : null };
  };
  const giris = async (telefon = YONETICI) => {
    await iste('POST', '/yonetim/api/kod', { telefon });
    const c = await iste('POST', '/yonetim/api/giris', { telefon, kod: '482913' });
    cerez = c.basliklar.get('set-cookie')?.split(';')[0] ?? cerez;
    return c;
  };
  const islem = async (ad, ...args) => { const c = await iste('POST', '/yonetim/api/islem', { ad, args }); return c.kod === 200 ? c.veri.sonuc : c; };
  return { saat, giden, yoneticiler, tes, k, iste, giris, islem, kayitlar, oturumlar, kay };
}

test('panel dosyaları koruma başlıklarıyla sunulur, başka dosya açılmaz', async (t) => {
  const { iste } = await kur(t);
  assert.equal((await iste('GET', '/yonetim')).basliklar.get('location'), '/yonetim/');
  const c = await iste('GET', '/yonetim/');
  assert.match(c.ham, /Yönetim paneli/);
  assert.match(c.basliklar.get('content-security-policy'), /default-src 'none'.*frame-ancestors 'none'/);
  assert.equal((await iste('GET', '/yonetim/panel.js')).kod, 200);
  for (const yol of ['/yonetim/..%2fsunucu.js', '/yonetim/sunucu.js', '/yonetim/a/b']) assert.equal((await iste('GET', yol)).kod, 404);
});

test('yalnızca yönetici giriş yapabilir ve yanıttan kimin yönetici olduğu anlaşılmaz', async (t) => {
  const { iste, giris, islem, giden, yoneticiler, saat, k } = await kur(t);
  assert.equal((await islem('ozet')).kod, 401);
  const a = await iste('POST', '/yonetim/api/kod', { telefon: OYUNCU });
  assert.deepEqual(giden, []);
  assert.equal((await iste('POST', '/yonetim/api/giris', { telefon: OYUNCU, kod: '482913' })).veri.sonuc, 'yanlis');
  assert.deepEqual((await iste('POST', '/yonetim/api/kod', { telefon: YONETICI })).veri, a.veri);
  const g = await giris();
  assert.match(g.basliklar.get('set-cookie'), /^__Host-yonetim=[\w-]+; Path=\/; Max-Age=43200; Secure; HttpOnly; SameSite=Strict$/);
  assert.deepEqual(giden, [YONETICI]);
  assert.equal((await iste('GET', '/yonetim/api/ben')).veri.ad, 'Ece Su');
  assert.equal((await iste('POST', '/yonetim/api/islem', { ad: 'ozet', args: [] }, { 'sec-fetch-site': 'cross-site' })).kod, 403);
  assert.equal((await islem('constructor')).kod, 400);
  // Telefon oturumu panele, panel oturumu telefona geçmez.
  await k.kodGonder(OYUNCU);
  const { jeton } = await k.kodDogrula(OYUNCU, '482913');
  assert.equal((await iste('GET', '/yonetim/api/ben', undefined, { cookie: `__Host-yonetim=${jeton}` })).kod, 401);
  yoneticiler.length = 0;
  assert.equal((await islem('ozet')).kod, 401);
  yoneticiler.push(YONETICI);
  assert.equal((await iste('GET', '/yonetim/api/ben')).kod, 200);
  saat.an += YONETIM_MS + 1;
  assert.equal((await iste('GET', '/yonetim/api/ben')).kod, 401);
});

test('çıkış yapılan oturum yeniden kullanılamaz', async (t) => {
  const { iste, giris } = await kur(t);
  await giris();
  assert.match((await iste('POST', '/yonetim/api/cikis', {})).basliklar.get('set-cookie'), /Max-Age=0/);
  assert.equal((await iste('GET', '/yonetim/api/ben')).kod, 401);
});

test('tesis panelden yayımlanır, düzeltmeye gönderilir ve her işlem kaydedilir', async (t) => {
  const { iste, giris, islem, tes, k } = await kur(t);
  const id = await tes.islem({ telefon: SAHIP, ad: 'Selin Ak' }, 'panel.tesisEkle', [YENI]);
  await giris();
  const o = await islem('ozet');
  assert.deepEqual([o.bekleyen, o.yayinda, o.kisi, o.yeniKisi, o.gunler.length], [1, 0, 3, 3, 30]);
  assert.equal(o.bekleyenler[0].ad, 'Deneme Tenis');
  await islem('tesisOnayla', id);
  assert.deepEqual(await islem('bekleyen'), { tesisler: 0, sikayetler: 0 });
  assert.equal((await tes.islem({ telefon: OYUNCU }, 'tesis.tesisler', [])).length, 1);
  assert.equal((await islem('duzeltmeIste', id, 'a')).kod, 409);
  await islem('duzeltmeIste', id, 'Adresi tamamlayınız');
  const d = await islem('tesis', id);
  assert.deepEqual([d.dogrulama.durum, d.dogrulama.neden, d.yetkili.telefon, d.yetkili.id], ['duzeltme', 'Adresi tamamlayınız', SAHIP, `k-1`]);
  assert.equal((await islem('tesis', 's-yok')).kod, 404);
  assert.deepEqual((await islem('kayitlar', 1)).satirlar.map((x) => x.islem).sort(), ['Panele giriş yapıldı', 'Tesis yayımlandı', 'Tesis yayından kaldırıldı']);
  // Yöneticinin telefondaki oturumu onay veremez.
  await k.kodGonder(OYUNCU);
  const { jeton } = await k.kodDogrula(OYUNCU, '482913');
  assert.equal((await iste('POST', '/islem', { ad: 'yonetim.onayla', args: [id] }, { authorization: `Bearer ${jeton}` })).kod, 403);
});

test('kullanıcı aranır, numarası listede gizlenir, oturumları kapatılır', async (t) => {
  const { giris, islem, k, kayitlar } = await kur(t);
  await giris();
  for (const ara of ['irem ış', 'IŞIK', 'isik', '0500 000 00 02']) assert.deepEqual((await islem('kullanicilar', ara, 1)).satirlar.map((x) => x.ad), ['İrem Işık'], ara);
  assert.equal((await islem('kullanicilar', '.*', 1)).toplam, 0);
  const { toplam, satirlar } = await islem('kullanicilar', '', 1);
  assert.equal(toplam, 3);
  assert.ok(satirlar.every((x) => /^500 ••• •• \d\d$/.test(x.telefon)));
  await k.kodGonder(OYUNCU);
  const { jeton } = await k.kodDogrula(OYUNCU, '482913');
  const id = `k-2`;
  const u = await islem('kullanici', id);
  assert.deepEqual([u.telefon, u.oturum, u.toplam], [OYUNCU, 1, 0]);
  await islem('oturumlariKapat', id);
  await assert.rejects(k.ben(jeton), { durum: 401 });
  // Kayıtta kişinin adı ve numarası bulunmaz; hesabını silerse geride kişisel veri kalmaz.
  assert.ok((await kayitlar.find({}).toArray()).every((x) => !JSON.stringify(x).includes(OYUNCU) && !JSON.stringify(x).includes('Işık')));
});

test('rezervasyonlar süzülür ve dönem sınırı denetlenir', async (t) => {
  const { giris, islem, tes } = await kur(t);
  const id = await tes.islem({ telefon: SAHIP, ad: 'Selin Ak' }, 'panel.tesisEkle', [YENI]);
  await giris();
  await islem('tesisOnayla', id);
  await tes.islem({ telefon: OYUNCU, ad: 'İrem Işık' }, 'rezervasyon.olustur', [{ tesisId: id, kortId: 'k1', gun: '2026-12-29', saat: 10, sure: 2 }]);
  const v = await islem('rezervasyonlar', {}, 1);
  assert.deepEqual([v.toplam, v.satirlar[0].ad, v.satirlar[0].bit, v.satirlar[0].durum], [1, 'İrem Işık', 12, 'onayli']);
  assert.equal((await islem('rezervasyonlar', { durum: 'iptal' }, 1)).toplam, 0);
  assert.equal((await islem('rezervasyonlar', { bas: '2026-12-29', bit: '2026-12-28' }, 1)).kod, 400);
  assert.equal((await islem('rapor', '2024-01-01', '2026-01-01')).kod, 400);
  assert.equal((await islem('rezervasyonlar', { tesisId: { $ne: 1 } }, 1)).kod, 400);
});

test('haber yalnızca yayımlanınca skor sayfasında görünür', async (t) => {
  const { islem, giris, tes, saat, kay, kayitlar } = await kur(t);
  const H = { baslik: ' Kış Kupası ', metin: 'Başvurular 5 Ocak tarihinde açılacaktır.', turnuvaId: null, yayinda: false };
  const acik = async () => { saat.an += 5_000; return (await tes.canli.liste()).haberler; };
  assert.equal((await islem('haberKaydet', null, H)).kod, 401, 'oturumsuz');
  await giris();
  await islem('haberKaydet', null, H);
  assert.deepEqual(await acik(), []);
  const { id } = (await islem('haberler')).haberler[0];
  saat.an += 36e5;
  const an = saat.an;
  await islem('haberKaydet', id, { ...H, yayinda: true });
  assert.deepEqual(await acik(), [{ id, baslik: 'Kış Kupası', metin: H.metin, zaman: an }]);
  await islem('haberKaydet', id, { ...H, baslik: 'Bahar Kupası', yayinda: true });
  assert.deepEqual((await acik()).map((x) => [x.baslik, x.zaman]), [['Bahar Kupası', an]], 'düzeltme tarihi değiştirmez');
  for (const x of [{ ...H, baslik: 'a' }, { ...H, metin: 'x'.repeat(601) }, { ...H, turnuvaId: 's-yok' }, { ...H, yayinda: 1 }, null]) assert.equal((await islem('haberKaydet', null, x)).kod, 400);
  assert.equal((await islem('haberSil', { $ne: 1 })).kod, 400);
  await kay.turnuvalar.insertOne({ _id: 's-1', ad: 'Gizli', bas: '2026-12-28', bit: '2026-12-30', webde: false });
  await islem('haberKaydet', id, { ...H, turnuvaId: 's-1', yayinda: true });
  assert.equal((await acik())[0].turnuva, undefined, 'yayında olmayan turnuvaya bağlantı verilmez');
  await islem('haberKaydet', id, H);
  assert.deepEqual(await acik(), []);
  await islem('haberSil', id);
  assert.deepEqual((await islem('haberler')).haberler, []);
  assert.deepEqual(kayitlar.kayitlar.map((k) => k.islem).filter((x) => x.startsWith('Haber')), ['Haber taslağı oluşturuldu', 'Haber yayımlandı', 'Haber güncellendi', 'Haber güncellendi', 'Haber yayından kaldırıldı', 'Haber silindi']);
});

test('rapor durumları, saatleri ve doluluğu doğru toplar', () => {
  const ms = Date.parse('2026-12-28T10:00:00+03:00');
  const tesis = { _id: 't', ad: 'T', semt: 'A', sehir: 'B', acilis: 8, kapanis: 18, kortlar: [1], kayit: new Date('2026-12-27T09:00:00+03:00') };
  const r = (x) => ({ tesisId: 't', gun: '2026-12-27', saat: 10, sure: 1, tutar: 500, kayit: 'onayli', sonYanit: null, ...x });
  const rez = [r({}), r({ saat: 12, sure: 2, tutar: 1000, kaynak: 'telefon' }), r({ gun: '2026-12-28', saat: 15, sure: 1 }), r({ kayit: 'iptal', iptalEden: 'tesis' }), r({ kayit: 'iptal', iptalEden: 'oyuncu' }), r({ kayit: 'reddedildi' }), r({ kayit: 'bekliyor', sonYanit: ms - 1 }), r({ gun: '2026-12-20' })];
  const { toplam, gunler, saatler, tesisler } = raporla({ rezervasyonlar: rez, tesisler: [tesis], bas: '2026-12-26', bit: '2026-12-28', ms });
  assert.deepEqual(toplam, { toplam: 7, gerceklesen: 3, bekleyen: 0, oyuncuIptal: 1, tesisIptal: 1, reddedilen: 1, yanitsiz: 1, saat: 4, tutar: 2000, telefonla: 1 });
  assert.deepEqual(gunler.map((g) => g.adet), [0, 2, 1]);
  assert.deepEqual([10, 12, 13, 15].map((s) => saatler[s].adet), [1, 1, 1, 1]);
  assert.equal(tesisler[0].doluluk, 20);
  assert.ok(aramaKalibi('istanbul').test('İSTANBUL') && !aramaKalibi('a.c').test('abc'));
});
