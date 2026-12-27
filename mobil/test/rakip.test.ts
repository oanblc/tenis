import assert from 'node:assert/strict';
import { test } from 'node:test';

import { DOLU_METNI, EN_ERKEN_SAAT, kisaAd, teklifEdilebilir, uygunOyuncular, vakitYaz, vakti, type OyuncuKarti, type ProfilBilgisi } from '../src/rakip/kurallar';
import { gunOzeti, gunlereAyir, setYazisi } from '../src/rakip/paylasim';
import { baslangicMs } from '../src/rezervasyon/kurallar';
import { ornekRezervasyon, type OrnekRezervasyonlar } from '../src/rezervasyon/ornekServis';
import { ornekServis } from '../src/tesis/ornekServis';
import { bosSaatler, saatUcretleri, topla } from '../src/tesis/saat';
import type { TesisServisi } from '../src/tesis/tipler';

const [AYSE, MERT, DENIZ] = ['5321234567', '5337654321', '5441112233'].map((telefon, i) => ({ telefon, ad: ['Ayşe Yılmaz', 'Mert Can', 'Deniz Korkmaz'][i] }));
const GUN = '2026-12-28';
const BILGI: ProfilBilgisi = { seviye: 3, semtler: ['Ataşehir'], vakitler: ['ici-aksam'], tanitim: '', gorunur: true };
const SAAT = 3_600_000;

async function kur() {
  const kayit = new Map<string, string>();
  const saat = { simdi: Date.parse('2026-12-26T13:00:00+03:00') };
  const depo = { oku: async (a: string) => kayit.get(a) ?? null, yaz: async (a: string, d: string) => void kayit.set(a, d) };
  const s: OrnekRezervasyonlar = ornekRezervasyon(depo, () => tesis, () => saat.simdi, () => 0.0719);
  const tesis: TesisServisi = ornekServis(() => saat.simdi, 0, (t, g) => s.doluSaatler(t, g), (t) => s.ayar(t), s.eklenenTesisler);
  for (const k of [AYSE, MERT, DENIZ]) await s.rakip.profilKaydet(k, BILGI);
  const no = async (k: typeof AYSE) => (await s.rakip.profil(k.telefon))!.no;
  const kodlar = async (k: typeof AYSE) => (await s.bildirim.liste(`o_${k.telefon}`)).map((b) => b.kod);
  const bos = async (tesisId: string, sira = 0) => {
    const t = (await tesis.tesis(tesisId))!;
    const kort = t.kortlar[0];
    const x = bosSaatler(t, kort.id, GUN, await tesis.doluSaatler(tesisId, GUN), saat.simdi)[sira];
    return { tesisId, kortId: kort.id, gun: GUN, saat: x, sure: 1, tutar: topla(saatUcretleri(t, kort, x, 1)) };
  };
  const teklif = async (g: typeof AYSE, a: typeof AYSE, tesisId = 'sahil', sira = 0) => s.rakip.teklifEt(g, { rakipNo: await no(a), secim: await bos(tesisId, sira), paylasim: 'ortak', mesaj: '' });
  return { s, saat, tesis, no, kodlar, bos, teklif };
}

test('oyuncu listesi: numara ve soyad gizlidir; kendisi, gizli ve engellenen oyuncular görünmez', async () => {
  const { s, no } = await kur();
  const liste = await s.rakip.oyuncular(AYSE.telefon);
  assert.deepEqual(liste.map((o) => o.ad), ['Mert C.', 'Deniz K.']);
  assert.ok(!JSON.stringify(liste).includes(MERT.telefon));
  await s.rakip.profilKaydet(DENIZ, { ...BILGI, gorunur: false });
  assert.equal((await s.rakip.oyuncular(AYSE.telefon)).length, 1);
  await s.rakip.engelle(MERT.telefon, await no(AYSE));
  assert.deepEqual(await s.rakip.oyuncular(AYSE.telefon), []);
  assert.deepEqual(await s.rakip.oyuncular(MERT.telefon), []);
  await s.rakip.engelKaldir(MERT.telefon, await no(AYSE));
  assert.equal((await s.rakip.oyuncular(AYSE.telefon)).length, 1);
  assert.deepEqual(await s.rakip.oyuncular('5000000000'), [], 'profili olmayan liste göremez');
});

test('sıralama ve yardımcılar', () => {
  const o = (ad: string, x: Partial<OyuncuKarti>): OyuncuKarti => ({ ...BILGI, no: ad, ad, mac: 0, ...x });
  const liste = [o('uzak', { semtler: ['Beykoz'] }), o('ileri', { seviye: 5 }), o('uygun', {})];
  assert.deepEqual(uygunOyuncular(liste, BILGI, { yakin: false, semt: null }).map((x) => x.ad), ['uygun', 'ileri', 'uzak']);
  assert.deepEqual(uygunOyuncular(liste, BILGI, { yakin: true, semt: 'Beykoz' }).map((x) => x.ad), ['uzak']);
  assert.equal(kisaAd('Ayşe Nur ince'), 'Ayşe Nur İ.');
  assert.equal(vakti('2026-12-27', 19), 'sonu-aksam');
  assert.equal(vakti('2026-12-28', 17), 'ici-gunduz');
});

test('teklif kabul edilince kort ayrılır, rakip eklenir, maç oynanır ve sonucu rakip onaylar', async () => {
  const { s, saat, kodlar, teklif } = await kur();
  const id = await teklif(AYSE, MERT);
  assert.deepEqual(await s.oyuncu.listele(AYSE.telefon), [], 'yanıttan önce kort ayrılmaz');
  assert.deepEqual(await kodlar(MERT), ['teklifGeldi']);
  assert.equal((await s.rakip.teklif(MERT.telefon, id))!.rakip.ad, 'Ayşe Y.');
  assert.equal(await s.rakip.teklif(DENIZ.telefon, id), null);
  await assert.rejects(s.rakip.yanitla(AYSE.telefon, id, 'kabul'), { tur: 'degistirilemez' }, 'gönderen kendi teklifini kabul edemez');
  await s.rakip.yanitla(MERT.telefon, id, 'kabul');
  await assert.rejects(s.rakip.yanitla(MERT.telefon, id, 'kabul'), { tur: 'degistirilemez' });
  const [r] = await s.oyuncu.listele(AYSE.telefon);
  assert.equal(r.kayit, 'onayli');
  assert.equal((await s.rakip.teklif(AYSE.telefon, id))!.rezId, r.id);
  assert.equal((await s.rakip.teklif(AYSE.telefon, id))!.rakip.ad, 'Mert Can');
  assert.deepEqual(await kodlar(AYSE), ['teklifKabul']);
  const [d] = await s.davet.listele(MERT.telefon);
  assert.equal(d.girisKodu, r.kod);
  assert.ok(!('tutar' in d));

  saat.simdi = baslangicMs(r.gun, r.saat) - 60_000;
  assert.ok((await kodlar(MERT)).includes('rezHatirlat') && (await kodlar(AYSE)).includes('rezHatirlat'));
  saat.simdi = baslangicMs(r.gun, r.saat);
  const mac = await s.mac.baslat(AYSE, r.id, { rakip: 'Mert Can', format: 'serbest', ilkServis: 0 });
  assert.ok((await s.mac.mac(MERT.telefon, mac))!.rakipBelirli, 'rakip kod girmeden maçı görür');
  assert.equal((await s.mac.rezervasyonMaci(MERT.telefon, r.id))?.id, mac, 'davetli, rezervasyon sayfasından maça ulaşır');
  assert.equal(await s.mac.rezervasyonMaci(DENIZ.telefon, r.id), null);
  await s.mac.skorYaz(AYSE.telefon, mac, '', '0');
  await s.mac.bitir(AYSE.telefon, mac);
  await s.mac.sonucYanitla(MERT.telefon, mac, '0', 'onaylandi');
  assert.equal((await s.rakip.oyuncular(AYSE.telefon)).find((o) => o.ad === 'Mert C.')!.mac, 1);
});

test('tesis onayı gereken saatte sonuç iki oyuncuya da bildirilir', async () => {
  const { s, saat, kodlar, teklif } = await kur();
  await s.rakip.yanitla(MERT.telefon, await teklif(AYSE, MERT, 'koru'), 'kabul');
  const [r] = await s.oyuncu.listele(AYSE.telefon);
  assert.equal(r.kayit, 'bekliyor');
  assert.match((await s.bildirim.liste(`o_${AYSE.telefon}`))[0].metin, /onayına sunulmuştur/);
  await s.panel.yanitla('koru', r.id, 'onayli');
  assert.equal((await kodlar(MERT))[0], 'davetOnay');
  await s.rakip.yanitla(MERT.telefon, await teklif(AYSE, MERT, 'koru'), 'kabul');
  const iki = (await s.oyuncu.listele(AYSE.telefon))[1];
  saat.simdi = iki.sonYanit!;
  assert.ok((await kodlar(MERT)).includes('davetRet'));
});

test('ret, geri çekme, süre dolması ve karşı teklif', async () => {
  const { s, saat, kodlar, teklif, no } = await kur();
  await s.rakip.yanitla(MERT.telefon, await teklif(AYSE, MERT), 'ret');
  assert.deepEqual(await kodlar(AYSE), ['teklifRet']);
  await s.rakip.geriCek(AYSE.telefon, await teklif(AYSE, MERT));
  assert.equal((await kodlar(MERT))[0], 'teklifGeri');
  const ilk = await teklif(AYSE, MERT);
  await assert.rejects(teklif(AYSE, MERT, 'sahil', 1), { tur: 'degistirilemez' }, 'aynı oyuncuya ikinci bekleyen teklif');
  await teklif(MERT, AYSE, 'sahil', 1);
  assert.equal((await s.rakip.teklif(AYSE.telefon, ilk))!.durum, 'karsi', 'karşı teklif öncekini kapatır');
  assert.equal((await kodlar(AYSE)).filter((k) => k === 'teklifRet').length, 1);
  assert.equal((await kodlar(AYSE))[0], 'teklifGeldi');
  saat.simdi += 24 * SAAT;
  assert.equal((await kodlar(MERT))[0], 'teklifSure');
  const [t] = await s.rakip.teklifler(AYSE.telefon);
  await assert.rejects(s.rakip.yanitla(AYSE.telefon, t.id, 'kabul'), { tur: 'degistirilemez' });
  const dorduncu = await teklif(AYSE, MERT);
  await s.rakip.engelle(MERT.telefon, await no(AYSE));
  assert.equal((await s.rakip.teklif(AYSE.telefon, dorduncu))!.durum, 'ret');
  await assert.rejects(teklif(AYSE, MERT), { tur: 'degistirilemez' });
});

test('kabul anında kort dolmuşsa maç kesinleşmez; aynı saate giden diğer teklifler kapanır', async () => {
  const { s, kodlar, teklif, bos } = await kur();
  const yer = await bos('sahil');
  const id = await teklif(AYSE, MERT);
  await s.oyuncu.olustur(DENIZ, yer);
  await assert.rejects(s.rakip.yanitla(MERT.telefon, id, 'kabul'), /önce dolmuştur/);
  assert.equal((await s.rakip.teklif(AYSE.telefon, id))!.durum, 'dolu');
  assert.deepEqual(await kodlar(AYSE), ['teklifDolu']);
  const [a, b] = [await teklif(AYSE, MERT), await teklif(AYSE, DENIZ)];
  await s.rakip.yanitla(MERT.telefon, a, 'kabul');
  assert.equal((await s.rakip.teklif(DENIZ.telefon, b))!.durum, 'geri');
  assert.equal((await kodlar(DENIZ))[0], 'teklifGeri');
});

test('kabul edilen teklif için kort ayrılamazsa iki oyuncuya da gerçek neden bildirilir', async () => {
  for (const [neden, hazirla] of [
    ['cakisma', async (k: Awaited<ReturnType<typeof kur>>) => void (await k.s.panel.kaydet(AYSE, { ...(await k.bos('sahil')), kortId: 's2' }))],
    ['sinir', async (k: Awaited<ReturnType<typeof kur>>) => { for (const i of [1, 2]) await k.s.oyuncu.olustur(AYSE, await k.bos('sahil', i)); }],
    ['ucret', async (k: Awaited<ReturnType<typeof kur>>) => k.s.panel.ayarKaydet('sahil', { kortlar: (await k.tesis.tesis('sahil'))!.kortlar.map((x) => ({ ...x, gunduzFiyat: 990, aksamFiyat: 995 })) })],
    ['kural', async (k: Awaited<ReturnType<typeof kur>>) => k.s.panel.ayarKaydet('sahil', { enAzSure: 2 })],
  ] as const) {
    const k = await kur();
    const id = await k.teklif(AYSE, MERT);
    await hazirla(k);
    const once = (await k.s.oyuncu.listele(AYSE.telefon)).length;
    await assert.rejects(k.s.rakip.yanitla(MERT.telefon, id, 'kabul'), { tur: 'degistirilemez' });
    const t = (await k.s.rakip.teklif(MERT.telefon, id))!;
    assert.deepEqual([t.durum, t.doluNedeni], ['dolu', neden]);
    assert.equal((await k.s.oyuncu.listele(AYSE.telefon)).length, once, 'ikinci kort ayrılmaz');
    assert.ok((await k.s.bildirim.liste(`o_${AYSE.telefon}`)).find((b) => b.kod === 'teklifDolu')!.metin.includes(DOLU_METNI[neden].bildirim));
  }
});

test('teklif sınırları', async () => {
  const { s, saat, no, bos, teklif } = await kur();
  const secim = await bos('sahil');
  const istek = { rakipNo: await no(MERT), secim, paylasim: 'ortak' as const, mesaj: '' };
  await assert.rejects(s.rakip.teklifEt({ telefon: '5000000000', ad: 'Profil Yok' }, istek), /profili oluştur/);
  await assert.rejects(s.rakip.teklifEt(AYSE, { ...istek, rakipNo: await no(AYSE) }), { tur: 'degistirilemez' });
  await assert.rejects(s.rakip.teklifEt(AYSE, { ...istek, secim: { ...secim, tutar: 1 } }), { tur: 'ucret-degisti' });
  const once = saat.simdi;
  saat.simdi = baslangicMs(GUN, secim.saat) - 2 * SAAT;
  await assert.rejects(s.rakip.teklifEt(AYSE, istek), { tur: 'gecersiz' });
  saat.simdi = once;
  await s.rakip.profilKaydet(AYSE, { ...BILGI, gorunur: false });
  await assert.rejects(teklif(AYSE, MERT), { tur: 'degistirilemez' });
  await assert.rejects(s.rakip.profilKaydet(AYSE, { ...BILGI, semtler: [] }), { tur: 'gecersiz' });
});

test('hesap silinince profil kalkar, bekleyen teklifler kapanır ve kişisel bilgi kalmaz', async () => {
  const { s, no, kodlar, teklif } = await kur();
  const [giden, gelen, mertNo] = [await teklif(MERT, AYSE), await teklif(DENIZ, MERT, 'sahil', 1), await no(MERT)];
  await s.hesap.adDegistir(MERT.telefon, 'Mert Demir');
  assert.equal((await s.rakip.oyuncu(AYSE.telefon, mertNo))!.ad, 'Mert D.');
  assert.equal((await s.rakip.teklif(AYSE.telefon, giden))!.rakip.ad, 'Mert D.');
  await s.hesap.sil(MERT.telefon);
  assert.equal(await s.rakip.profil(MERT.telefon), null);
  assert.equal(await s.rakip.oyuncu(AYSE.telefon, mertNo), null);
  assert.equal((await s.rakip.teklif(AYSE.telefon, giden))!.durum, 'geri');
  assert.equal((await s.rakip.teklif(DENIZ.telefon, gelen))!.durum, 'ret');
  assert.ok(!(await s.rakip.teklif(AYSE.telefon, giden))!.rakip.ad.includes('Mert'));
  assert.ok((await kodlar(AYSE)).includes('teklifGeri'));
});

test('örnek oyuncular bir kez eklenir', async () => {
  const { s } = await kur();
  await s.rakip.ornekleriEkle();
  await s.rakip.ornekleriEkle();
  assert.equal((await s.rakip.oyuncular(AYSE.telefon)).length, 7);
});

test('tesis listesinde teklif edilemeyecek kadar yakın saat gösterilmez', async () => {
  const { saat, tesis } = await kur();
  const [hepsi, teklif] = await Promise.all([tesis.tesisler(), tesis.tesisler(EN_ERKEN_SAAT)]);
  assert.ok(hepsi.some(({ enYakin }) => enYakin && !teklifEdilebilir(enYakin.gun, enYakin.saat, saat.simdi)));
  assert.ok(teklif.every(({ enYakin }) => enYakin && teklifEdilebilir(enYakin.gun, enYakin.saat, saat.simdi)));
});

test('uygun zamanlar: her zaman dilimi bölünmeden yazılır, tümü seçiliyse özetlenir', () => {
  assert.equal(vakitYaz(['ici-aksam', 'sonu-gunduz']), 'Hafta\u00A0içi\u00A0akşam, hafta\u00A0sonu\u00A0gündüz');
  assert.equal(vakitYaz(['ici-gunduz', 'ici-aksam', 'sonu-gunduz', 'sonu-aksam']), 'Tüm zamanlar');
});

test('oyuncu biten maçlarını profilinde paylaşır; rakibin adı yalnızca profili açıksa görünür', async () => {
  const { s, saat, no, teklif } = await kur();
  await s.rakip.yanitla(MERT.telefon, await teklif(AYSE, MERT), 'kabul');
  const [r] = await s.oyuncu.listele(AYSE.telefon);
  saat.simdi = baslangicMs(r.gun, r.saat);
  const kazan = '0000'.repeat(4);
  const maclar: string[] = [];
  for (let i = 0; i < 3; i++) {
    const id = await s.mac.baslat(AYSE, r.id, { rakip: 'Mert Can', format: 'kisa', ilkServis: 0 });
    if (i === 0) await assert.rejects(s.rakip.paylasimDegistir(AYSE.telefon, { ekle: [id] }), { tur: 'degistirilemez' }, 'süren maç paylaşılamaz');
    for (let n = 0; n < kazan.length; n++) await s.mac.skorYaz(AYSE.telefon, id, kazan.slice(0, n), kazan.slice(0, n + 1));
    maclar.push(id);
  }
  await s.mac.sonucYanitla(MERT.telefon, maclar[0], kazan, 'onaylandi');
  const ayse = await no(AYSE);
  assert.equal((await s.rakip.paylasilabilirMaclar(AYSE.telefon)).length, 3);
  assert.deepEqual(await s.rakip.paylasilanMaclar(DENIZ.telefon, ayse), [], 'seçilmeden yayınlanmaz');
  await s.rakip.paylasimDegistir(AYSE.telefon, { ekle: maclar });
  const gor = () => s.rakip.paylasilanMaclar(DENIZ.telefon, ayse);
  const liste = await gor();
  assert.deepEqual(liste.map((m) => [m.sonuc, m.onayli, m.rakip, setYazisi(m)]), [['galibiyet', true, 'Mert C.', '4-0'], ['galibiyet', false, 'Mert C.', '4-0'], ['galibiyet', false, 'Mert C.', '4-0']]);
  assert.ok(!JSON.stringify(liste).includes(MERT.telefon));
  assert.deepEqual(gunlereAyir(liste).map((g) => gunOzeti(g.maclar)), ['3 maç, 3 galibiyet']);

  const [kendi] = await s.rakip.paylasilabilirMaclar(MERT.telefon);
  assert.deepEqual([kendi.sonuc, setYazisi(kendi), kendi.paylasildi], ['maglubiyet', '0-4', false], 'rakip kendi tarafından görür, paylaşımı ayrıdır');
  await assert.rejects(s.rakip.paylasimDegistir(DENIZ.telefon, { ekle: maclar }), { tur: 'degistirilemez' }, 'oynamadığı maçı paylaşamaz');
  await s.mac.sonucYanitla(MERT.telefon, maclar[1], kazan, 'itiraz');
  assert.equal((await gor()).length, 2, 'itiraz edilen maç gizlenir');
  await s.rakip.paylasimDegistir(AYSE.telefon, { cikar: [maclar[2]] });
  await s.rakip.profilKaydet(MERT, { ...BILGI, gorunur: false });
  assert.deepEqual((await gor()).map((m) => m.rakip), [null]);
  await s.rakip.profilKaydet(AYSE, { ...BILGI, gorunur: false });
  assert.deepEqual(await gor(), [], 'kapalı profilin maçları görünmez');
  assert.equal((await s.rakip.paylasilanMaclar(AYSE.telefon, ayse)).length, 1, 'profil kaydı paylaşımı silmez');
});

test('örnek maçlar rakibin maç listesinde de görünür ve ikinci kez eklenmez', async () => {
  const { s } = await kur();
  await s.rakip.ornekleriEkle();
  await s.rakip.ornekleriEkle();
  const deniz = await s.mac.maclar(DENIZ.telefon);
  const mert = await s.mac.maclar(MERT.telefon);
  assert.ok(deniz.length <= 1 && mert.length <= 3);
  assert.equal(deniz.length, mert.filter((m) => m.oyuncular[1] === DENIZ.ad).length);
  assert.ok(mert.length > 0);
});
