// Yayındaki API'yi uçtan uca dener ve oluşturduğu her şeyi kaldırır. Railway'de servisin Console sekmesinden çalıştırılır.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';

import { MongoClient } from 'mongodb';

import { ayarOku } from './ayar.js';
import { depo } from './depo.js';
import { jetonOzeti, kodOzeti } from './kimlik.js';
import { tesisIslemleri } from './tesis.js';
import { yonetim } from './yonetim.js';
import { geriYukle, gunlukYedek } from './yedek.js';

const ayar = ayarOku();
const kok = `https://${process.env.RAILWAY_PUBLIC_DOMAIN}`;
const iste = async (method, yol, veri, yetki = `Bearer ${ayar.anahtar}`) => {
  const y = await fetch(kok + yol, { method, headers: { authorization: yetki, ...(veri && { 'content-type': 'application/json' }) }, body: veri && JSON.stringify(veri) });
  return { kod: y.status, veri: await y.json() };
};
const adim = (ad) => console.log(`tamam: ${ad}`);
const istemci = await new MongoClient(ayar.mongo).connect();
const macId = `deneme-${Date.now()}`;
const icerik = Buffer.alloc(200_000, 7);

assert.equal((await iste('GET', '/durum')).kod, 200);
assert.equal((await iste('GET', '/medya?macId=x', undefined, 'Bearer yanlis')).kod, 401);
adim('durum ve yetki');

// SMS göndermemek için kod doğrudan veritabanına yazılır; numara kimseye ait olmayan 500 ile başlar.
{
  const telefon = '5000000009';
  const db = istemci.db(ayar.veritabani);
  const temizle = () => Promise.all([db.collection('kisi').deleteMany({ telefon }), db.collection('oturum').deleteMany({ telefon }), db.collection('kod').deleteOne({ _id: telefon })]);
  const kodYaz = () => db.collection('kod').updateOne({ _id: telefon }, { $set: { zaman: Date.now(), tarih: new Date(), ozet: kodOzeti(ayar.anahtar, telefon, '135790'), deneme: 0, gonderimler: [] } }, { upsert: true });
  const dogrula = (kod) => iste('POST', '/kod/dogrula', { telefon, kod }, '');
  await temizle();
  try {
    assert.deepEqual((await iste('POST', '/kod/gonder', { telefon }, '')).veri, { gercek: false });
    assert.equal((await dogrula('123456')).veri.sonuc, 'suresi-doldu');
    await kodYaz();
    assert.equal((await dogrula('123456')).veri.sonuc, 'yanlis');
    const y = (await dogrula('135790')).veri;
    assert.equal(y.kullanici, null);
    assert.equal((await dogrula('135790')).veri.sonuc, 'suresi-doldu', 'kod ikinci kez geçmemeli');
    assert.equal((await iste('GET', '/ben', undefined, `Bearer ${y.kayitJetonu}`)).kod, 401);
    const kayit = await iste('POST', '/kayit', { ad: 'Deneme Kişi' }, `Bearer ${y.kayitJetonu}`);
    assert.deepEqual([kayit.kod, kayit.veri.kullanici], [200, { telefon, ad: 'Deneme Kişi' }]);
    const bir = `Bearer ${kayit.veri.jeton}`;
    await kodYaz();
    const iki = `Bearer ${(await dogrula('135790')).veri.jeton}`;
    assert.equal((await iste('PATCH', '/ben', { ad: 'Deneme Kişi İki' }, iki)).veri.ad, 'Deneme Kişi İki');
    assert.equal((await iste('GET', '/ben', undefined, bir)).veri.ad, 'Deneme Kişi İki');
    await iste('DELETE', '/oturum', undefined, bir);
    assert.equal((await iste('GET', '/ben', undefined, bir)).kod, 401);
    assert.equal((await iste('DELETE', '/ben', undefined, iki)).kod, 200);
    assert.equal((await iste('GET', '/ben', undefined, iki)).kod, 401);
    await kodYaz();
    for (let i = 0; i < 5; i++) await dogrula('000000');
    assert.equal((await dogrula('135790')).veri.sonuc, 'cok-deneme');
  } finally {
    await temizle();
  }
  adim('kod, kayıt, oturum, çıkış ve hesap silme');
}

// Tesis ve rezervasyon: kişiler ve oturumlar doğrudan yazılır, tesis iş bitince kaldırılır.
{
  const [sahip, oyuncu, diger] = ['5000000006', '5000000007', '5000000008'].map((telefon, i) => ({ telefon, ad: ['Deneme Sahip', 'Deneme Oyuncu', 'Deneme Diğer'][i], jeton: randomBytes(32).toString('base64url') }));
  const db = istemci.db(ayar.veritabani);
  const no = { $in: [sahip.telefon, oyuncu.telefon, diger.telefon] };
  const sosyal = Object.fromEntries(Object.entries({ maclar: 'mac', teklifler: 'teklif', profiller: 'profil', takipler: 'takip', sikayetler: 'sikayet', bildirimler: 'bildirim', degerler: 'deger', cihazlar: 'cihaz', paketler: 'paket', turnuvalar: 'turnuva', turnuvaKayitlari: 'turnuvakayit', turnuvaMaclari: 'tmac', anilar: 'ani' }).map(([ad, k]) => [ad, db.collection(k)]));
  const c = { tesisler: db.collection('tesis'), rezervasyonlar: db.collection('rezervasyon'), kapatmalar: db.collection('kapatma'), kilitler: db.collection('kilit') };
  const numaralar = no.$in;
  const temizle = async () => {
    const maclar = (await sosyal.maclar.find({ $or: [{ 'sahip.telefon': no }, { 'yer.tesisAd': 'Deneme Tesisi' }] }).toArray()).map((m) => m._id);
    const rezler = (await c.rezervasyonlar.find({ tesisAd: 'Deneme Tesisi' }).toArray()).map((r) => r._id);
    const tesisNo = (await c.tesisler.find({ 'yetkili.telefon': no }).toArray()).map((t) => t._id);
    const turnuvaNo = (await sosyal.turnuvalar.find({ tesisId: { $in: tesisNo } }).toArray()).map((t) => t._id);
    for (const a of await sosyal.anilar.find({ macId: { $in: maclar } }).toArray()) await iste('DELETE', `/medya/${a.dosya}`);
    await Promise.all([
      sosyal.anilar.deleteMany({ macId: { $in: maclar } }), sosyal.paketler.deleteMany({ tesisId: { $in: tesisNo } }), sosyal.turnuvalar.deleteMany({ _id: { $in: turnuvaNo } }),
      sosyal.turnuvaKayitlari.deleteMany({ turnuvaId: { $in: turnuvaNo } }), sosyal.turnuvaMaclari.deleteMany({ turnuvaId: { $in: turnuvaNo } }),
      sosyal.maclar.deleteMany({ _id: { $in: maclar } }), sosyal.teklifler.deleteMany({ $or: [{ 'gonderen.telefon': no }, { 'alan.telefon': no }, { tesisId: { $in: tesisNo } }] }),
      sosyal.profiller.deleteMany({ telefon: no }), sosyal.takipler.deleteMany({ telefon: no }), sosyal.cihazlar.deleteMany({ telefon: no }),
      sosyal.bildirimler.deleteMany({ hedef: { $in: [...numaralar.flatMap((t) => [`o_${t}`, `a_${t}`]), ...tesisNo.map((t) => `t_${t}`)] } }),
      sosyal.degerler.deleteMany({ $or: [{ no: { $in: [...maclar, ...rezler, ...numaralar] } }, { tur: 'bilplan', no: { $regex: new RegExp(`(${[...numaralar, ...rezler, ...maclar, ...tesisNo].join('|')})`) } }] }),
    ]);
    for (const { _id } of await c.tesisler.find({ 'yetkili.telefon': no }).toArray()) {
      await Promise.all([c.rezervasyonlar.deleteMany({ tesisId: _id }), c.kapatmalar.deleteMany({ tesisId: _id }), c.kilitler.deleteOne({ _id })]);
      await c.tesisler.deleteOne({ _id });
    }
    await Promise.all([db.collection('kisi').deleteMany({ telefon: no }), db.collection('oturum').deleteMany({ telefon: no })]);
  };
  const islem = async (k, ad, ...args) => { const y = await iste('POST', '/islem', { ad, args }, `Bearer ${k.jeton}`); return { kod: y.kod, ...y.veri }; };
  await temizle();
  try {
    for (const k of [sahip, oyuncu, diger]) {
      await db.collection('kisi').insertOne({ _id: `deneme-${k.telefon}`, telefon: k.telefon, ad: k.ad, kayit: new Date() });
      await db.collection('oturum').insertOne({ _id: jetonOzeti(k.jeton), telefon: k.telefon, tur: 'oturum', bitis: new Date(Date.now() + 600_000) });
    }
    const gun = new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10);
    const ekle = await islem(sahip, 'panel.tesisEkle', {
      ad: 'Deneme Tesisi', semt: 'Aydıntepe', sehir: 'Bayburt', adres: 'Deneme Sokak No: 1', nokta: { enlem: 40.25, boylam: 40.22 }, acilis: 8, kapanis: 22, aksam: 18, onay: 'onayli',
      kortlar: [{ id: 'k1', ad: 'Kort 1', zemin: 'toprak', kapali: false, gunduzFiyat: 500, aksamFiyat: 700 }],
    });
    assert.equal(ekle.kod, 200, JSON.stringify(ekle));
    const id = ekle.sonuc;
    assert.equal((await iste('GET', '/ben', undefined, `Bearer ${sahip.jeton}`)).veri.tesisId, id);
    assert.equal((await islem(oyuncu, 'tesis.tesis', id)).sonuc, null, 'onaysız tesis görünmemeli');
    assert.equal((await islem(sahip, 'yonetim.onayla', id)).kod, 403);
    // Yayımlama, canlıdaki yönetici ayarına ve işlem kayıtlarına dokunmadan panelin koduyla yapılır.
    const kayitlar = db.collection('deneme_islemkaydi');
    const panel = yonetim({ ...c, kisiler: db.collection('kisi'), oturumlar: db.collection('oturum'), kayitlar, haberler: db.collection('haber'), turnuvalar: db.collection('turnuva'), tesisIslem: tesisIslemleri({ ...c, ...sosyal, yoneticiler: [sahip.telefon] }).islem, oturumMs: 0 });
    const yonet = (ad, ...args) => panel.islem(sahip, ad, args);
    try {
      assert.ok((await yonet('ozet')).bekleyenler.some((t) => t.id === id));
      await yonet('tesisOnayla', id);
      assert.equal((await yonet('tesis', id)).dogrulama.durum, 'onayli');
      assert.ok((await yonet('kullanicilar', 'DENEME oyun', 1)).satirlar.some((k) => k.ad === oyuncu.ad));
      assert.equal((await yonet('kullanici', `deneme-${oyuncu.telefon}`)).oturum, 1);
      assert.ok((await yonet('rapor', gun, gun)).tesisler.some((t) => t.id === id));
      assert.equal((await yonet('rezervasyonlar', { tesisId: id }, 1)).toplam, 0);
      assert.equal((await yonet('kayitlar', 1)).toplam, 2);
    } finally { await kayitlar.drop(); }
    assert.equal((await iste('POST', '/yonetim/api/islem', { ad: 'ozet', args: [] })).kod, 401);
    adim('yönetim paneli');
    assert.equal((await islem(oyuncu, 'tesis.tesisler', 0, 'Bayburt')).sonuc.length, 1);
    adim('tesis kaydı, onay ve listeleme');
    const secim = { tesisId: id, kortId: 'k1', gun, saat: 10, sure: 1 };
    const ayni = await Promise.all([oyuncu, diger, oyuncu, diger, oyuncu, diger].map((k) => islem(k, 'rezervasyon.olustur', secim)));
    assert.deepEqual(ayni.map((x) => x.kod).sort(), [200, 409, 409, 409, 409, 409], 'aynı saat bir kez verilmeli');
    adim('aynı saate aynı anda altı istek');
    const r = ayni.find((x) => x.kod === 200).sonuc;
    const alan = r.telefon === oyuncu.telefon ? oyuncu : diger;
    assert.equal((await islem(sahip, 'panel.talepler', id)).sonuc.length, 1);
    assert.equal((await islem(alan, 'panel.talepler', id)).kod, 403);
    assert.equal((await islem(sahip, 'panel.yanitla', id, r.id, 'onayli')).kod, 200);
    assert.equal((await islem(alan, 'rezervasyon.getir', r.id)).sonuc.kayit, 'onayli');
    assert.equal((await islem(alan, 'rezervasyon.iptal', r.id)).kod, 200);
    assert.deepEqual((await islem(alan, 'tesis.doluSaatler', id, gun)).sonuc, {});
    const PROFIL = { seviye: 3, sehir: 'Bayburt', semtler: ['Aydıntepe'], vakitler: ['ici-aksam'], tanitim: '', gorunur: false };
    for (const k of [oyuncu, diger]) assert.equal((await islem(k, 'rakip.profilKaydet', PROFIL)).kod, 200);
    // Gerçek oyuncuların listesine girmesinler diye profiller yalnızca deneme süresince ve kısa süreyle açılır.
    for (const k of [oyuncu, diger]) await islem(k, 'rakip.profilKaydet', { ...PROFIL, gorunur: true });
    const rakipNo = (await islem(oyuncu, 'rakip.oyuncular')).sonuc.find((o) => o.ad.startsWith('Deneme'))?.no;
    const teklif = await islem(oyuncu, 'rakip.teklifEt', { rakipNo, secim: { ...secim, saat: 12, tutar: 500 }, paylasim: 'ortak', mesaj: '' });
    for (const k of [oyuncu, diger]) await islem(k, 'rakip.profilKaydet', PROFIL);
    assert.equal(teklif.kod, 200, JSON.stringify(teklif));
    assert.equal((await islem(diger, 'rakip.yanitla', teklif.sonuc, 'kabul')).kod, 200);
    const mac = (await islem(oyuncu, 'rezervasyon.listele')).sonuc.find((x) => x.saat === 12);
    assert.equal((await islem(diger, 'davet.listele')).sonuc[0].id, mac.id);
    adim('oyuncu profili, maç teklifi, kabul ve ortak rezervasyon');
    const serbest = (await islem(oyuncu, 'mac.serbestBaslat', { rakip: diger.ad, format: 'kisa', ilkServis: 0, yer: 'Deneme Tesisi' })).sonuc;
    const kodu = (await islem(oyuncu, 'mac.mac', serbest)).sonuc.yonetim.kod;
    assert.equal((await islem(sahip, 'mac.mac', serbest)).sonuc, null);
    assert.equal((await islem(diger, 'mac.katil', kodu)).sonuc, serbest);
    assert.equal((await islem(oyuncu, 'mac.skorYaz', serbest, '', '0')).kod, 200);
    assert.equal((await islem(oyuncu, 'mac.skorYaz', serbest, '', '1')).kod, 409, 'eski skorun üzerine yazılmamalı');
    assert.equal((await islem(oyuncu, 'mac.bitir', serbest)).kod, 200);
    assert.equal((await islem(diger, 'mac.sonucYanitla', serbest, '0', 'onaylandi')).kod, 200);
    assert.equal((await islem(oyuncu, 'mac.mac', serbest)).sonuc.sonuc, 'onaylandi');
    adim('maç başlatma, kodla katılma, skor ve sonuç onayı');
    const canli = async (yol) => { await new Promise((r) => setTimeout(r, 4_500)); const y = await fetch(kok + yol); return { kod: y.status, veri: await y.json() }; };
    const yayinda = async () => (await canli('/canli')).veri.maclar.find((m) => m.id === serbest);
    assert.equal(await yayinda(), undefined, 'izin verilmeyen maç yayınlanmamalı');
    assert.equal((await islem(oyuncu, 'mac.yayinla', serbest, true)).kod, 200);
    assert.deepEqual((await yayinda()).oyuncular, ['Deneme O.', 'Rakip oyuncu']);
    assert.equal((await islem(oyuncu, 'mac.yayinla', serbest, false)).kod, 200);
    assert.equal(await yayinda(), undefined);
    adim('skor yayınlama ve yayından kaldırma');
    const a = (await islem(diger, 'ani.baslat', serbest, { dosyaTuru: 'image/jpeg', boyut: icerik.length })).sonuc;
    assert.equal((await islem(diger, 'ani.tamamla', a.id)).kod, 409);
    assert.equal((await fetch(a.yukle, { method: 'PUT', headers: a.basliklar, body: icerik })).status, 200);
    const aniNo = await islem(diger, 'ani.tamamla', a.id);
    assert.equal(aniNo.kod, 200, JSON.stringify(aniNo));
    const { dosya } = (await islem(oyuncu, 'ani.mac', serbest)).sonuc.anilar[0];
    assert.equal((await fetch(dosya)).status, 200);
    assert.equal((await islem(sahip, 'ani.mac', serbest)).sonuc, null);
    assert.equal((await islem(oyuncu, 'ani.sil', aniNo.sonuc)).kod, 200);
    assert.equal((await fetch(dosya)).status, 404);
    adim('maç anısı yükleme, görme ve silme');
    const tamam = async (...x) => { const y = await islem(...x); assert.equal(y.kod, 200, `${x[1]} ${JSON.stringify(y)}`); return y.sonuc; };
    await tamam(sahip, 'panel.antrenorKaydet', id, { ad: diger.ad, telefon: diger.telefon });
    const [hoca] = await tamam(sahip, 'panel.antrenorler', id);
    await tamam(sahip, 'panel.ayarKaydet', id, { paketler: [{ ders: 5, fiyat: 4000 }] });
    const paket = await tamam(oyuncu, 'ders.talepEt', { tesisId: id, ders: 5, antrenorId: hoca.id });
    await tamam(sahip, 'dersPanel.tanimla', id, paket.id, hoca.id, 'Nakit');
    const ders = (await tamam(oyuncu, 'ders.uygunSaatler', paket.id, gun))[0];
    const dersNo = (await tamam(oyuncu, 'ders.dersAyir', paket.id, gun, ders.saat)).id;
    assert.ok((await tamam(diger, 'antrenor.program')).some((x) => x.id === dersNo));
    const ozet = await tamam(sahip, 'panel.ozet', id, 'gecen7');
    assert.equal(ozet.paketTutari, 4000);
    assert.ok((await tamam(sahip, 'panel.ozet', id, 'gelecek7')).kullanim.ders >= 1);
    assert.equal((await islem(oyuncu, 'panel.ozet', id, 'gecen7')).kod, 403);
    await tamam(oyuncu, 'rezervasyon.iptal', dersNo);
    await tamam(sahip, 'dersPanel.iptal', id, paket.id);
    assert.equal((await islem(sahip, 'panel.antrenorCikar', id, hoca.id)).kod, 409, 'paket satan tesis antrenörsüz kalmamalı');
    await tamam(sahip, 'panel.ayarKaydet', id, { paketler: [] });
    await tamam(sahip, 'panel.antrenorCikar', id, hoca.id);
    adim('ders paketi, ders ayırma, antrenör programı ve tesis özeti');
    const sonra = (n) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
    const HAFTA = Array.from({ length: 7 }, () => ({ bas: 8, bit: 22 }));
    const istek = { kategoriId: 'a', musaitlik: { hafta: HAFTA, kapaliGunler: [] } };
    const tno = await tamam(sahip, 'turnuvaPanel.kaydet', id, null, {
      ad: 'Deneme Turnuvası', sonKayit: sonra(3), bas: sonra(5), bit: sonra(12), kategoriler: [{ id: 'a', ad: 'A', grup: 1 }], grupKisi: 3, cikan: 2, grupBicimi: 'kisa', elemeBicimi: 'kisa',
      grupErteleme: 1, elemeErteleme: 1, ertelemeSaat: 2, varisDakika: 10, beklemeDakika: 15, ucret: 0, ekKural: '', webde: true,
    });
    await tamam(oyuncu, 'turnuva.kaydol', tno, istek);
    await tamam(sahip, 'turnuvaPanel.onayla', id, (await sosyal.turnuvaKayitlari.findOne({ turnuvaId: tno }))._id, 'a');
    for (const ad of ['Deneme Bir', 'Deneme İki']) await tamam(sahip, 'turnuvaPanel.oyuncuEkle', id, tno, { telefon: '', ad }, istek);
    await tamam(sahip, 'turnuvaPanel.kuraCek', id, tno, []);
    assert.deepEqual((await canli(`/canli/turnuva/${tno}`)).veri.kategoriSonuclari, [], 'taslak yayınlanmamalı');
    await tamam(sahip, 'turnuvaPanel.yayimla', id, tno);
    const acik = (await canli(`/canli/turnuva/${tno}`)).veri;
    assert.equal(acik.kategoriSonuclari[0].gruplar[0].maclar.length, 3);
    assert.ok(!JSON.stringify(acik).includes(oyuncu.telefon));
    await tamam(oyuncu, 'turnuva.cekil', tno);
    await tamam(sahip, 'turnuvaPanel.iptal', id, tno);
    assert.equal((await canli(`/canli/turnuva/${tno}`)).kod, 404);
    adim('turnuva kaydı, kura, program ve herkese açık sonuç sayfası');
    assert.ok((await islem(oyuncu, 'bildirim.liste', `o_${oyuncu.telefon}`)).sonuc.length > 0);
    assert.equal((await islem(diger, 'bildirim.liste', `o_${oyuncu.telefon}`)).kod, 403);
    adim('bildirim listesi ve yetkisi');
    assert.equal((await iste('DELETE', '/ben', undefined, `Bearer ${sahip.jeton}`)).kod, 409);
    assert.equal((await iste('DELETE', '/ben', undefined, `Bearer ${alan.jeton}`)).kod, 200);
    assert.equal(await c.rezervasyonlar.countDocuments({ telefon: alan.telefon }), 0);
    adim('talep, onay, iptal, yetki ve hesap silme');
  } finally {
    await temizle();
  }
}

for (const dosyaTuru of ['image/jpeg', 'video/mp4']) {
  const b = await iste('POST', '/medya', { macId, dosyaTuru, boyut: icerik.length });
  assert.equal(b.kod, 201);
  assert.equal((await iste('POST', `/medya/${b.veri.id}/tamam`)).kod, 409);
  const buyuk = await fetch(b.veri.yukle, { method: 'PUT', headers: b.veri.basliklar, body: Buffer.alloc(icerik.length + 1) });
  assert.equal(buyuk.status, 403, 'farklı boyut depoya kabul edilmemeli');
  const p = await fetch(b.veri.yukle, { method: 'PUT', headers: b.veri.basliklar, body: icerik });
  assert.equal(p.status, 200, await p.text());
  const t = await iste('POST', `/medya/${b.veri.id}/tamam`);
  assert.equal(t.kod, 200);
  assert.deepEqual(Buffer.from(await (await fetch(t.veri.adres)).arrayBuffer()), icerik);
  assert.ok((await fetch(t.veri.adres.split('?')[0])).status >= 400, 'imzasız adres açılmamalı');
  adim(`${dosyaTuru} yükleme ve okuma`);
}
const hepsi = (await iste('GET', `/medya?macId=${macId}`)).veri;
assert.equal(hepsi.length, 2);

const yedekDepo = depo(ayar.yedek);
// Gerçek günlük yedeklere karışmasın diye çok eski bir tarih kullanılır.
const gun = '1999-01-01';
const kaynak = istemci.db(ayar.veritabani);
const hedef = istemci.db('deneme_geri_yukleme');
try {
  await hedef.dropDatabase();
  const yaz = { ...yedekDepo, liste: async () => [] };
  assert.ok(await gunlukYedek(kaynak, yaz, Date.parse(gun)));
  assert.ok((await geriYukle(hedef, yedekDepo, gun)) >= 2);
  assert.deepEqual(await hedef.collection('medya').find({ macId }).sort({ _id: 1 }).toArray(), await kaynak.collection('medya').find({ macId }).sort({ _id: 1 }).toArray());
  adim('yedek alma ve geri yükleme');
} finally {
  await hedef.dropDatabase();
  await yedekDepo.sil(`gunluk/${gun}.jsonl.gz`);
  await istemci.close();
}

for (const m of hepsi) {
  assert.equal((await iste('DELETE', `/medya/${m.id}`)).kod, 200);
  assert.equal((await fetch(m.adres)).status, 404);
}
assert.equal((await iste('GET', `/medya?macId=${macId}`)).veri.length, 0);
adim('silme');
console.log('BÜTÜN ADIMLAR TAMAM');
