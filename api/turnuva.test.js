import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ADA, CAN, DIGER, SAHIP, YONETICI, kur } from './ortakDeneme.js';
import { uygulama } from './uygulama.js';

const HAFTA = Array.from({ length: 7 }, () => ({ bas: 8, bit: 23 }));
const ISTEK = { kategoriId: 'a', musaitlik: { hafta: HAFTA, kapaliGunler: [] } };
const AYAR = {
  ad: 'Deneme Kupası', sonKayit: '2026-12-29', bas: '2026-12-30', bit: '2027-01-05', kategoriler: [{ id: 'a', ad: 'A', grup: 1 }], grupKisi: 4, cikan: 2, grupBicimi: 'kisa', elemeBicimi: 'kisa',
  grupErteleme: 1, elemeErteleme: 1, ertelemeSaat: 2, varisDakika: 10, beklemeDakika: 15, ucret: 0, ekKural: '', webde: true,
};
async function programli() {
  const s = await kur();
  const { is, id } = s;
  const no = await is(SAHIP, 'turnuvaPanel.kaydet', id, null, AYAR);
  await is(ADA, 'turnuva.kaydol', no, ISTEK);
  await is(SAHIP, 'turnuvaPanel.onayla', id, s.k.turnuvaKayitlari.kayitlar[0]._id, 'a');
  for (const x of [CAN, DIGER, { telefon: '', ad: 'Mert Kaya' }]) await is(SAHIP, 'turnuvaPanel.oyuncuEkle', id, no, { telefon: x.telefon, ad: x.ad }, ISTEK);
  await is(SAHIP, 'turnuvaPanel.kuraCek', id, no, []);
  return { ...s, no };
}
const oyna = async ({ is, id, no, saat }, uygun) => {
  for (;;) {
    const m = (await is(SAHIP, 'turnuvaPanel.getir', id, no)).maclar.filter((x) => !x.sonuc && uygun(x)).sort((a, b) => `${a.yer.gun}${a.yer.saat + 10}`.localeCompare(`${b.yer.gun}${b.yer.saat + 10}`))[0];
    if (!m) return;
    saat.an = Date.parse(`${m.yer.gun}T${String(m.yer.saat).padStart(2, '0')}:40:00+03:00`);
    await is(SAHIP, 'turnuvaPanel.skorKaydet', id, no, m.id, [[4, 1]]);
  }
};

test('kayıt, kura, yayım, skor, eleme ve derece sunucuda tamamlanır', async () => {
  const s = await programli();
  const { is, id, no, k, t, kodlar } = s;
  assert.match(no, /^s-[0-9a-f]{16}$/);
  assert.equal(k.turnuvaMaclari.kayitlar.length, 6);
  assert.deepEqual((await is(ADA, 'turnuva.getir', no)).maclar, [], 'taslağı oyuncu görmemeli');
  assert.ok(!JSON.stringify(await is(ADA, 'turnuva.listele')).includes(CAN.telefon));
  await assert.rejects(is(ADA, 'turnuvaPanel.getir', id, no), { durum: 403 });
  await is(SAHIP, 'turnuvaPanel.yayimla', id, no);
  assert.ok((await kodlar(ADA)).includes('programYayin'));
  const [m] = (await is(ADA, 'turnuva.getir', no)).maclar;
  assert.ok((await is(DIGER, 'tesis.doluSaatler', id, m.yer.gun))[m.yer.kortId].includes(m.yer.saat));
  await assert.rejects(is(ADA, 'rezervasyon.olustur', { tesisId: id, kortId: m.yer.kortId, gun: m.yer.gun, saat: m.yer.saat }), { tur: 'dolu' });
  assert.ok((await is(SAHIP, 'panel.takvim', id, m.yer.gun)).some((x) => x.turnuvaMac === m.id));
  await oyna(s, (x) => x.tur === 0);
  await is(SAHIP, 'turnuvaPanel.elemeKur', id, no, 'a');
  await oyna(s, () => true);
  const son = await is(SAHIP, 'turnuvaPanel.getir', id, no);
  assert.ok(son.maclar.every((x) => x.sonuc) && son.maclar.length === 7);
  const derece = await Promise.all([ADA, CAN, DIGER].map((x) => is(x, 'rakip.paylasilabilirDereceler')));
  assert.ok(derece.flat().length >= 1);
  const y = await t.canli.turnuva(no);
  assert.equal(y.kategoriSonuclari[0].gruplar[0].tablo.length, 4);
  assert.equal(y.kategoriSonuclari[0].eleme.at(-1).ad, 'Final');
});

test('kort kapatılınca turnuva maçı da taşınır; yeniden kura eski maçları bırakmaz', async () => {
  const { is, id, no, k } = await programli();
  await is(SAHIP, 'turnuvaPanel.kuraCek', id, no, []);
  assert.equal(k.turnuvaMaclari.kayitlar.length, 6);
  const m = k.turnuvaMaclari.kayitlar[0];
  const istek = { tesisId: id, gun: m.yer.gun, bas: m.yer.saat, bit: m.yer.saat + 1, kortIdler: [m.yer.kortId], neden: 'bakim' };
  const plan = await is(SAHIP, 'panel.kapatmaPlani', istek);
  assert.equal(plan[0].turnuva, true);
  await is(SAHIP, 'panel.kapat', istek, plan);
  assert.notEqual(k.turnuvaMaclari.kayitlar.find((x) => x._id === m._id).yer?.kortId, istek.kortIdler[0]);
  await is(SAHIP, 'turnuvaPanel.taslakSil', id, no);
  assert.equal(k.turnuvaMaclari.kayitlar.length, 0);
});

test('hesabı silinen oyuncu turnuvadan çekilir ve numarası kalmaz', async () => {
  const { is, id, no, t, k } = await programli();
  await assert.rejects(t.hesapSiliniyor(ADA.telefon), /program/);
  await is(SAHIP, 'turnuvaPanel.yayimla', id, no);
  await t.hesapSiliniyor(ADA.telefon);
  assert.ok(!JSON.stringify(k.turnuvaKayitlari.kayitlar).includes(ADA.telefon));
  assert.equal(k.turnuvaKayitlari.kayitlar[0].durum, 'cekildi');
});

test('herkese açık skorlar yalnızca izin verilen maç ve adı gösterir', async () => {
  const s = await kur();
  const { is, t, saat } = s;
  const mac = await is(ADA, 'mac.serbestBaslat', { rakip: CAN.ad, format: 'kisa', ilkServis: 0, yer: 'Ev adresi 5' });
  const { kod } = (await is(ADA, 'mac.mac', mac)).yonetim;
  await is(CAN, 'mac.katil', kod);
  await is(ADA, 'mac.rakipBelirle', mac, 0);
  const liste = async () => { saat.an += 5_000; return (await t.canli.liste()).maclar; };
  assert.deepEqual(await liste(), []);
  await assert.rejects(is(DIGER, 'mac.yayinla', mac, true));
  await is(ADA, 'mac.yayinla', mac, true);
  await is(ADA, 'mac.skorYaz', mac, '', '0');
  let [m] = await liste();
  assert.deepEqual([m.oyuncular, m.durum, m.puan], [['Ada A.', 'Rakip oyuncu'], 'devam', ['15', '0']]);
  assert.ok(!/50000000|Ev adresi|Er"/.test(JSON.stringify(m)));
  assert.deepEqual((await is(CAN, 'mac.mac', mac)).yayin, { ben: false, diger: true });
  await is(CAN, 'mac.yayinla', mac, true);
  [m] = await liste();
  assert.deepEqual(m.oyuncular, ['Ada A.', 'Can E.']);
  for (const x of [ADA, CAN]) await is(x, 'mac.yayinla', mac, false);
  assert.deepEqual(await liste(), []);
});

test('yayındaki oyuncunun açık profili herkese sınırlı bilgiyle gösterilir', async () => {
  const { is, t, saat } = await kur();
  const PROFIL = { seviye: 3, sehir: 'Adana', semtler: ['Çukurova'], vakitler: ['ici-aksam'], tanitim: 'Toprak kort severim', gorunur: true };
  const mac = await is(ADA, 'mac.serbestBaslat', { rakip: CAN.ad, format: 'kisa', ilkServis: 0, yer: 'Ev' });
  await is(CAN, 'mac.katil', (await is(ADA, 'mac.mac', mac)).yonetim.kod);
  await is(ADA, 'mac.rakipBelirle', mac, 0);
  for (const x of [ADA, CAN]) await is(x, 'rakip.profilKaydet', PROFIL);
  const no = (await is(ADA, 'rakip.profil')).no;
  const canNo = (await is(CAN, 'rakip.profil')).no;
  const bak = async (n) => { saat.an += 5_000; return t.canli.oyuncu(n); };
  const ilk = async () => { saat.an += 5_000; return (await t.canli.liste()).maclar[0]; };
  assert.equal(await bak(no), null, 'yayında maçı yokken');
  await is(ADA, 'mac.yayinla', mac, true);
  assert.deepEqual((await ilk()).profiller, [no, null]);
  assert.deepEqual(await bak(no), { no, ad: 'Ada A.', seviye: 'Orta', sehir: 'Adana', tanitim: 'Toprak kort severim' });
  assert.equal(await bak(canNo), null, 'skoru yayınlamayan rakip');
  await is(ADA, 'rakip.profilKaydet', { ...PROFIL, gorunur: false });
  assert.equal(await bak(no), null, 'kapalı profil');
  assert.equal((await ilk()).profiller, undefined);
  await is(ADA, 'rakip.profilKaydet', PROFIL);
  await is(ADA, 'mac.yayinla', mac, false);
  assert.equal(await bak(no), null, 'yayından kaldırılınca');
  for (const n of ['x', 's-0000000000000000']) assert.equal(await bak(n), null);
});

test('canlı skor uçları oturumsuz ve her siteden okunur, yayında olmayan turnuva görünmez', async () => {
  const s = await programli();
  const { is, id, no, t } = s;
  const sunucu = uygulama({ kimlik: {}, tesisler: t, canli: t.canli, medya: {}, durum: async () => ({}), anahtar: 'a' });
  await new Promise((r) => sunucu.listen(0, '127.0.0.1', r));
  const iste = async (yol) => { s.saat.an += 5_000; const y = await fetch(`http://127.0.0.1:${sunucu.address().port}${yol}`); return [y.status, await y.json(), y.headers.get('access-control-allow-origin')]; };
  try {
    const [kod, v, cors] = await iste('/canli');
    assert.deepEqual([kod, cors, v.turnuvalar.length, v.maclar.length], [200, '*', 1, 0]);
    assert.deepEqual((await iste(`/canli/turnuva/${no}`))[1].kategoriSonuclari, [], 'taslak program görünmemeli');
    await is(SAHIP, 'turnuvaPanel.yayimla', id, no);
    const [, a] = await iste(`/canli/turnuva/${no}`);
    assert.equal(a.kategoriSonuclari[0].gruplar[0].maclar.length, 6);
    assert.ok(!/50000000|Ada Ak|Can Er/.test(JSON.stringify(a)));
    for (const y of ['/canli/turnuva/x', '/canli/turnuva/s-0000000000000000', '/canli/oyuncu/s-0000000000000000', '/canli/oyuncu', '/canli/baska']) assert.deepEqual((await iste(y)).slice(0, 1), [404]);
    const { turnuva } = await is(SAHIP, 'turnuvaPanel.getir', id, no);
    assert.equal(turnuva.webde, true);
    await is(YONETICI, 'yonetim.duzeltmeIste', id, 'Adresi tamamlayınız');
    assert.equal((await iste(`/canli/turnuva/${no}`))[0], 404, 'yayından kalkan tesis');
  } finally { sunucu.close(); }
});
