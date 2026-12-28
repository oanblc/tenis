import assert from 'node:assert/strict';
import { test } from 'node:test';

import { HAFTA } from '../src/ders/saatler';
import { sahteServis } from '../src/giris/sahteServis';
import { macDurumu } from '../src/mac/kurallar';
import { qrAdresi, qrdakiKod, baglantiKodu } from '../src/mac/kodBaglantisi';
import { baslangicMs, musteriIptali } from '../src/rezervasyon/kurallar';
import { ornekRezervasyon, type OrnekRezervasyonlar } from '../src/rezervasyon/ornekServis';
import { ornekServis } from '../src/tesis/ornekServis';
import { bosSaatler, gunEkle } from '../src/tesis/saat';
import type { TesisServisi } from '../src/tesis/tipler';
import { VARSAYILAN, turnuvaDurumu } from '../src/turnuva/kurallar';
import { macBasi } from '../src/turnuva/maclar';

const C = 'cinaralti';
const [AYSE, MERT] = [{ telefon: '5321234567', ad: 'Ayşe Yılmaz' }, { telefon: '5337654321', ad: 'Mert Can' }];
const KEREM = '5550000011';
const GUN = '2026-12-27';
const TAM = { hafta: HAFTA.map(() => ({ bas: 9, bit: 24 })), kapaliGunler: [] };
const tr = (gun: string, saat = '12:00') => Date.parse(`${gun}T${saat}:00+03:00`);

function kur(bas = tr('2026-12-26', '10:00')) {
  const kayit = new Map<string, string>();
  const saat = { simdi: bas };
  let r = 7;
  const depo = { oku: async (a: string) => kayit.get(a) ?? null, yaz: async (a: string, d: string) => void kayit.set(a, d) };
  const s: OrnekRezervasyonlar = ornekRezervasyon(depo, () => tesis, () => saat.simdi, () => ((r = (r * 16807) % 2147483647) % 1000) / 1000);
  const tesis: TesisServisi = ornekServis(() => saat.simdi, 0, (t, g) => s.doluSaatler(t, g), (t) => s.ayar(t), s.eklenenTesisler);
  const bos = async (t: string, kort: string, gun = GUN) => bosSaatler((await tesis.tesis(t))!, kort, gun, await tesis.doluSaatler(t, gun), saat.simdi);
  const paket = (antrenorId = 'a1', ders = 5) => s.dersPanel.dogrudanTanimla(AYSE, { tesisId: C, ders, antrenorId }, null);
  const ders = async (paketId: string, gun = GUN, i = 0) => s.ders.dersAyir(AYSE.telefon, paketId, gun, (await s.ders.uygunSaatler(AYSE.telefon, paketId, gun))[i].saat);
  const kodlar = async (hedef: string) => (await s.bildirim.liste(hedef)).map((b) => b.kod);
  return { s, tesis, saat, bos, paket, ders, kodlar, kayit, depo };
}
async function turnuva(x: ReturnType<typeof kur>, yayimla = true) {
  const p = x.s.turnuva.panel;
  const id = await p.kaydet(C, null, { ...VARSAYILAN, ad: 'Deneme', sonKayit: GUN, bas: '2026-12-28', bit: '2027-01-02', kategoriler: [{ id: '1', ad: 'A', grup: 1 }] });
  for (const k of [AYSE, MERT, { telefon: '', ad: 'Can Ak' }, { telefon: '', ad: 'Elif Su' }]) await p.oyuncuEkle(C, id, k, { kategoriId: '1', musaitlik: TAM });
  await p.kuraCek(C, id, []);
  if (yayimla) await p.yayimla(C, id);
  const ayrinti = async () => (await p.getir(C, id))!;
  return { p, id, ayrinti };
}

test('çekilen oyuncunun boşalan kortu, maç saati geldiğinde de yeni müşteride kalır', async () => {
  const x = kur();
  const t = await turnuva(x);
  const { maclar, basvurular } = await t.ayrinti();
  const b = basvurular.find((k) => k.telefon === AYSE.telefon)!;
  const { yer } = maclar.find((m) => m.oyuncular.includes(b.id) && m.yer)!;
  await x.s.turnuva.oyuncu.cekil(AYSE.telefon, t.id);
  await x.s.panel.kaydet({ telefon: '', ad: 'Yeni Müşteri' }, { tesisId: C, kortId: yer!.kortId, gun: yer!.gun, saat: yer!.saat });
  x.saat.simdi = tr(yer!.gun, `${String(yer!.saat).padStart(2, '0')}:05`);
  const o = (await x.s.panel.takvim(C, yer!.gun)).filter((k) => k.kortId === yer!.kortId && k.saat === yer!.saat);
  assert.deepEqual(o.map((k) => k.ad), ['Yeni Müşteri']);
});

test('başlamış turnuva uzatılır ve iptal edilir; oynanmamış maç varken sona ermiş sayılmaz', async () => {
  const x = kur();
  const { p, id, ayrinti } = await turnuva(x);
  x.saat.simdi = tr('2027-01-04');
  const once = await ayrinti();
  assert.equal(turnuvaDurumu(once.turnuva, x.saat.simdi, once.maclar), 'devam');
  await assert.rejects(p.bitisUzat(C, id, '2027-01-03'), { tur: 'gecersiz' });
  await assert.rejects(p.bitisUzat(C, id, '2027-06-01'), { tur: 'gecersiz' });
  await assert.rejects(p.bitisUzat('sahil', id, '2027-01-10'), { tur: 'degistirilemez' });
  await p.bitisUzat(C, id, '2027-01-10');
  assert.equal((await ayrinti()).turnuva.bit, '2027-01-10');
  assert.ok((await x.kodlar(`o_${AYSE.telefon}`)).includes('turnuvaUzadi'));
  await p.iptal(C, id);
  assert.ok((await x.kodlar(`o_${AYSE.telefon}`)).includes('turnuvaIptal'));
  await assert.rejects(p.bitisUzat(C, id, '2027-01-12'), { tur: 'degistirilemez' });
});

test('maç saati geçmiş taslak yayımlanmaz', async () => {
  const x = kur();
  const { p, id } = await turnuva(x, false);
  x.saat.simdi = tr('2027-01-01');
  await assert.rejects(p.yayimla(C, id), { tur: 'degistirilemez' });
  x.saat.simdi = tr('2027-01-05');
  await assert.rejects(p.yayimla(C, id), { tur: 'degistirilemez' });
  await p.bitisUzat(C, id, '2027-01-12');
  await p.kuraCek(C, id, []);
  await p.yayimla(C, id);
});

test('tesis yayından kalkınca kayıtlı oyuncu turnuvasını görür, yeni oyuncu kaydolamaz', async () => {
  const x = kur();
  const yeni = { ad: 'Yeni Tesis', semt: 'Kadıköy', sehir: 'İstanbul', adres: 'Deneme Sokak No 5', acilis: 8, kapanis: 22, aksam: 18, onay: 'otomatik' as const, kortlar: [{ id: 'n1', ad: 'Kort 1', zemin: 'sert' as const, kapali: false, gunduzFiyat: 100, aksamFiyat: 200 }], antrenorler: [] };
  const tesisId = await x.s.panel.tesisEkle({ telefon: '5320000099', ad: 'Yeni Sahip' }, yeni);
  await x.s.yonetim.onayla('5550000099', tesisId);
  const id = await x.s.turnuva.panel.kaydet(tesisId, null, { ...VARSAYILAN, ad: 'Deneme', sonKayit: GUN, bas: '2026-12-28', bit: '2027-01-02', kategoriler: [{ id: '1', ad: 'A', grup: 1 }] });
  await x.s.turnuva.oyuncu.kaydol(AYSE, id, { kategoriId: '1', musaitlik: TAM });
  await x.s.yonetim.duzeltmeIste('5550000099', tesisId, 'Adres eksik');
  assert.ok(await x.s.turnuva.oyuncu.getir(AYSE.telefon, id));
  assert.equal(await x.s.turnuva.oyuncu.getir(MERT.telefon, id), null);
  await assert.rejects(x.s.turnuva.oyuncu.kaydol(MERT, id, { kategoriId: '1', musaitlik: TAM }), { tur: 'degistirilemez' });
});

test('aynı kort ve saat iki kez kapatılmaz; örtüşen istekte yalnızca açık bölüm kapanır', async () => {
  const x = kur();
  const kapat = async (bas: number, bit: number, kortIdler: string[]) => {
    const istek = { tesisId: 'sahil', gun: GUN, bas, bit, kortIdler, neden: 'bakim' as const };
    await x.s.panel.kapat(istek, await x.s.panel.kapatmaPlani(istek));
  };
  await kapat(10, 12, ['s1']);
  await assert.rejects(kapat(10, 12, ['s1']), { tur: 'gecersiz' });
  await kapat(9, 14, ['s1']);
  const liste = await x.s.panel.kapatmalar('sahil', GUN);
  assert.deepEqual(liste.map((k) => [k.bas, k.bit]), [[10, 12], [9, 10], [12, 14]]);
  await x.s.panel.kortAc('sahil', liste[0].id);
  assert.ok((await x.bos('sahil', 's1')).includes(10) || !(await x.s.doluSaatler('sahil', GUN)).s1?.includes(10));
});

test('paket yeni antrenöre aktarılır; uygun olmayan ders iptal edilip hakkı döner, eski antrenör çıkarılabilir', async () => {
  const x = kur();
  const p = await x.paket();
  const [d1, d2] = [await x.ders(p.id), await x.ders(p.id, '2026-12-28')];
  await assert.rejects(x.s.panel.antrenorCikar(C, 'a1'), { tur: 'gecersiz' });
  const naz = (await x.s.panel.antrenorler(C)).find((a) => a.id === 'a2')!.telefon;
  await x.s.antrenor.izinEkle(naz, { bas: '2026-12-28', bit: '2026-12-28' });
  await x.s.antrenor.notKaydet(KEREM, d1.id, { metin: 'Özel not', paylasildi: false });
  const plan = await x.s.dersPanel.aktarmaPlani(C, p.id, 'a2');
  assert.deepEqual(plan, { aktarilan: [d1.id], iptal: [d2.id] });
  await assert.rejects(x.s.dersPanel.antrenorDegistir(C, p.id, 'a2', { aktarilan: [], iptal: [] }), { tur: 'plan-degisti' });
  await assert.rejects(x.s.dersPanel.aktarmaPlani(C, p.id, 'a1'), { tur: 'degistirilemez' });
  await x.s.dersPanel.antrenorDegistir(C, p.id, 'a2', plan);
  const a = (await x.s.ders.paket(AYSE.telefon, p.id))!;
  assert.deepEqual([a.paket.antrenorId, a.sayim.ayrilan, a.sayim.bos], ['a2', 1, 4]);
  assert.deepEqual((await x.s.antrenor.program(naz)).map((d) => [d.id, d.not]), [[d1.id, null]], 'özel not yeni antrenöre görünmez');
  assert.ok((await x.kodlar(`a_${KEREM}`)).includes('hocaAktarildi'));
  assert.ok((await x.kodlar(`o_${AYSE.telefon}`)).includes('paketHoca'));
  await x.s.panel.antrenorCikar(C, 'a1');
});

test('paket iptalinde kalan haklar ve dersler sona erer, öğrenci tek bildirim alır', async () => {
  const x = kur();
  const p = await x.paket();
  const d = await x.ders(p.id);
  await assert.rejects(x.s.dersPanel.iptal('sahil', p.id), { tur: 'degistirilemez' });
  await x.s.dersPanel.iptal(C, p.id);
  assert.equal((await x.s.oyuncu.getir(AYSE.telefon, d.id))!.kayit, 'iptal');
  assert.deepEqual(await x.kodlar(`o_${AYSE.telefon}`), ['paketIptal', 'paketOnay']);
  assert.ok((await x.kodlar(`a_${KEREM}`)).includes('hocaIptal'));
  assert.deepEqual(await x.s.ders.uygunSaatler(AYSE.telefon, p.id, GUN), []);
  await assert.rejects(x.s.dersPanel.iptal(C, p.id), { tur: 'degistirilemez' });
  await x.s.panel.antrenorCikar(C, 'a1');
});

test('antrenör kaydı başka kişiye devredilemez; numarası değişen antrenörün özel notu açılmaz, izni korunur', async () => {
  const x = kur();
  const p = await x.paket();
  const d = await x.ders(p.id);
  await x.s.antrenor.notKaydet(KEREM, d.id, { metin: 'Özel not', paylasildi: false });
  await x.s.antrenor.izinEkle(KEREM, { bas: '2026-12-30', bit: '2026-12-30' });
  const yeni = '5559998877';
  await assert.rejects(x.s.panel.antrenorKaydet(C, { id: 'a1', ad: 'Başka Kişi', telefon: yeni }), { tur: 'gecersiz' });
  const { ad } = (await x.s.panel.antrenorler(C)).find((a) => a.id === 'a1')!;
  await x.s.panel.antrenorKaydet(C, { id: 'a1', ad, telefon: yeni });
  assert.deepEqual((await x.s.antrenor.program(yeni)).map((k) => k.not), [null]);
  assert.equal((await x.s.antrenor.izinler(yeni)).length, 1);
  assert.deepEqual(await x.s.antrenor.program(KEREM), []);
});

test('aynı saatteki rezervasyon, ders, davet ve turnuva maçı tesis fark etmeksizin bulunur', async () => {
  const x = kur();
  const [saat] = await x.bos('sahil', 's1');
  const r = await x.s.oyuncu.olustur(AYSE, { tesisId: 'sahil', kortId: 's1', gun: GUN, saat });
  assert.deepEqual((await x.s.oyuncu.cakisanlar(AYSE.telefon, { gun: GUN, saat })).map((c) => c.ad), [r.kortAd]);
  assert.deepEqual(await x.s.oyuncu.cakisanlar(AYSE.telefon, { gun: GUN, saat: saat + 1 }), []);
  assert.equal((await x.s.oyuncu.cakisanlar(AYSE.telefon, { gun: GUN, saat: saat - 1, sure: 2 })).length, 1);
  await x.s.davet.kabulEt(MERT, await x.s.davet.olustur(AYSE.telefon, r.id));
  assert.equal((await x.s.oyuncu.cakisanlar(MERT.telefon, { gun: GUN, saat })).length, 1);
  await x.s.oyuncu.iptal(AYSE.telefon, r.id);
  assert.deepEqual(await x.s.oyuncu.cakisanlar(MERT.telefon, { gun: GUN, saat }), []);
  const t = await turnuva(x);
  const { maclar, basvurular } = await t.ayrinti();
  const b = basvurular.find((k) => k.telefon === MERT.telefon)!;
  const { yer } = maclar.find((m) => m.oyuncular.includes(b.id) && m.yer)!;
  assert.deepEqual((await x.s.oyuncu.cakisanlar(MERT.telefon, { gun: yer!.gun, saat: yer!.saat })).map((c) => c.ad), ['Deneme maçı']);
});

test('telefon kaydında da iptal süresi işler; özet açıkken değişen ücretle kayıt oluşmaz', async () => {
  const x = kur();
  await x.s.panel.ayarKaydet('sahil', { iptalSaat: 24 });
  const [a, b] = await x.bos('sahil', 's1', '2026-12-26');
  const r = await x.s.panel.kaydet(AYSE, { tesisId: 'sahil', kortId: 's1', gun: '2026-12-26', saat: b ?? a });
  assert.equal(musteriIptali(r, x.saat.simdi), 'kapali');
  const t = (await x.tesis.tesis('sahil'))!;
  const [saat] = await x.bos('sahil', 's1');
  const secim = { tesisId: 'sahil', kortId: 's1', gun: GUN, saat, tutar: saat >= t.aksam ? t.kortlar[0].aksamFiyat : t.kortlar[0].gunduzFiyat };
  await x.s.panel.ayarKaydet('sahil', { kortlar: t.kortlar.map((k) => ({ ...k, gunduzFiyat: 5000, aksamFiyat: 5000 })) });
  await assert.rejects(x.s.oyuncu.olustur(AYSE, secim), { tur: 'ucret-degisti' });
  assert.equal((await x.s.oyuncu.olustur(AYSE, { ...secim, tutar: 5000 })).tutar, 5000);
});

test('ad değişikliği süren kayıtlara işler; hesap silinince kayıtlar sona erer ve kişisel bilgi kalmaz', async () => {
  const x = kur();
  const t = await turnuva(x);
  const p = await x.paket();
  const d = await x.ders(p.id);
  const [saat] = await x.bos('sahil', 's1');
  const r = await x.s.oyuncu.olustur(AYSE, { tesisId: 'sahil', kortId: 's1', gun: GUN, saat });
  await x.s.davet.kabulEt(MERT, await x.s.davet.olustur(AYSE.telefon, r.id));
  await assert.rejects(x.s.hesap.adDegistir(AYSE.telefon, 'Ayşe'), { tur: 'gecersiz' });
  await x.s.hesap.adDegistir(AYSE.telefon, 'Ayşe Kaya');
  assert.deepEqual([(await x.s.panel.getir('sahil', r.id))!.ad, (await x.s.dersPanel.paket(C, p.id))!.paket.ad, (await t.ayrinti()).basvurular[0].ad], ['Ayşe Kaya', 'Ayşe Kaya', 'Ayşe Kaya']);
  await x.s.hesap.sil(AYSE.telefon);
  assert.equal((await x.s.panel.getir('sahil', r.id))!.kayit, 'iptal');
  assert.equal((await x.s.panel.getir(C, d.id))!.kayit, 'iptal');
  assert.equal((await t.ayrinti()).basvurular[0].durum, 'cekildi');
  await x.kodlar(`t_${C}`);
  const kalan = [...x.kayit].filter(([a, m]) => !a.startsWith('bil_') && (m.includes(AYSE.telefon) || m.includes('Ayşe Kaya')));
  assert.deepEqual(kalan.map(([a]) => a), []);
  assert.deepEqual(await x.s.bildirim.liste(`o_${AYSE.telefon}`), []);
  assert.deepEqual(await x.s.oyuncu.listele(AYSE.telefon), []);
});

test('iptal süresi geçmiş rezervasyonu olan veya görevli kişinin hesabı silinmez', async () => {
  const x = kur();
  await x.s.panel.ayarKaydet('sahil', { iptalSaat: 24 });
  const [saat] = await x.bos('sahil', 's1', '2026-12-26');
  await x.s.oyuncu.olustur(AYSE, { tesisId: 'sahil', kortId: 's1', gun: '2026-12-26', saat });
  await assert.rejects(x.s.hesap.sil(AYSE.telefon), { tur: 'degistirilemez' });
  assert.equal((await x.s.oyuncu.listele(AYSE.telefon))[0].ad, AYSE.ad);
  for (const no of [KEREM, '5550000001', '5550000099']) await assert.rejects(x.s.hesap.sil(no), { tur: 'degistirilemez' });
  x.saat.simdi = tr(gunEkle(GUN, 1));
  await x.s.hesap.sil(AYSE.telefon);
});

test('üyelik silinince aynı numara yeniden kaydolur', async () => {
  const x = kur();
  const servis = sahteServis(x.depo, () => x.saat.simdi, 0);
  await servis.adDegistir(AYSE.telefon, 'Ayşe Kaya');
  await servis.kodGonder(AYSE.telefon);
  assert.equal((await servis.kodDogrula(AYSE.telefon, '123456'))!.ad, 'Ayşe Kaya');
  await servis.hesapSil(AYSE.telefon);
  await servis.kodGonder(AYSE.telefon);
  assert.equal(await servis.kodDogrula(AYSE.telefon, '123456'), null);
});

async function macBaslat(x: ReturnType<typeof kur>) {
  const [saat] = await x.bos('sahil', 's1');
  const r = await x.s.oyuncu.olustur(AYSE, { tesisId: 'sahil', kortId: 's1', gun: GUN, saat });
  await x.s.davet.kabulEt(MERT, await x.s.davet.olustur(AYSE.telefon, r.id));
  x.saat.simdi = baslangicMs(GUN, saat) + 60_000;
  const id = await x.s.mac.baslat(AYSE, r.id, { rakip: MERT.ad, format: 'dokuz', ilkServis: 0 });
  let skor = '';
  const yaz = async (ek: string) => { for (const c of ek) { await x.s.mac.skorYaz(AYSE.telefon, id, skor, skor + c); skor += c; } return skor; };
  return { r, id, yaz };
}

test('itiraz edilen sonuç düzeltilip yeniden onaya sunulur; onaylanan veya süresi geçen sonuç açılmaz', async () => {
  const x = kur();
  const { mac } = x.s;
  const { r, id, yaz } = await macBaslat(x);
  const eski = await yaz('00001111');
  await mac.bitir(AYSE.telefon, id);
  await mac.sonucYanitla(MERT.telefon, id, eski, 'itiraz');
  await assert.rejects(mac.yenidenAc(MERT.telefon, id), { tur: 'degistirilemez' });
  // Kort süresinden bir gün sonra açılan maç hemen kapanmaz.
  x.saat.simdi += 30 * 3_600_000;
  await mac.yenidenAc(AYSE.telefon, id);
  assert.equal(macDurumu((await mac.mac(AYSE.telefon, id))!, x.saat.simdi), 'devam');
  const yeni = await yaz('1111');
  await mac.bitir(AYSE.telefon, id);
  assert.equal((await x.kodlar(`o_${MERT.telefon}`)).filter((k) => k === 'macOnayBekler').length, 2);
  await mac.sonucYanitla(MERT.telefon, id, yeni, 'onaylandi');
  await assert.rejects(mac.yenidenAc(AYSE.telefon, id), { tur: 'degistirilemez' });
  await assert.rejects(mac.baslat(AYSE, r.id, { rakip: 'Can Ak', format: 'dokuz', ilkServis: 0 }), { tur: 'degistirilemez' });
});

test('başka maç sürerken eski sonuç açılmaz; tamamlanan maçın son sayısı geri alınır, süresi geçince alınmaz', async () => {
  const x = kur();
  const { mac } = x.s;
  const { r, id, yaz } = await macBaslat(x);
  const s = await yaz('0000'.repeat(9));
  const ikinci = await mac.baslat(AYSE, r.id, { rakip: 'Can Ak', format: 'dokuz', ilkServis: 0 });
  await assert.rejects(mac.yenidenAc(AYSE.telefon, id), /devam eden/);
  await mac.bitir(AYSE.telefon, ikinci);
  await mac.sonucYanitla(MERT.telefon, id, s, 'itiraz');
  await mac.yenidenAc(AYSE.telefon, id);
  assert.equal((await mac.mac(AYSE.telefon, id))!.sayilar.length, s.length - 1);
  await mac.skorYaz(AYSE.telefon, id, s.slice(0, -1), s);
  x.saat.simdi += 60 * 3_600_000;
  await assert.rejects(mac.skorYaz(AYSE.telefon, id, s, s.slice(0, -1)), { tur: 'degistirilemez' });
  await assert.rejects(mac.yenidenAc(AYSE.telefon, id), { tur: 'degistirilemez' });
});

test('yarıda bitirilen maçta önde olan oyuncu kazanmış sayılır, eşitlik berabere yazılır', async () => {
  for (const [sayilar, sonuc] of [['0000'.repeat(5) + '1111'.repeat(2), 'galibiyet'], ['00001111', 'berabere']] as const) {
    const x = kur();
    const { id, yaz } = await macBaslat(x);
    const skor = await yaz(sayilar);
    await x.s.mac.bitir(AYSE.telefon, id);
    await x.s.mac.sonucYanitla(MERT.telefon, id, skor, 'onaylandi');
    assert.equal((await x.s.rakip.paylasilabilirMaclar(AYSE.telefon))[0].sonuc, sonuc);
  }
});

test('turnuva maçı oyuncunun başka bir kaydıyla çakışmaz; iptal edilen turnuvanın derecesi kalmaz', async () => {
  const x = kur();
  const gunler = Array.from({ length: 6 }, (_, i) => gunEkle('2026-12-28', i));
  const dolu = new Set<string>();
  for (const gun of gunler) for (const saat of (await x.bos('sahil', 's1', gun)).filter((n) => n < 20)) {
    await x.s.panel.kaydet(AYSE, { tesisId: 'sahil', kortId: 's1', gun, saat });
    dolu.add(`${gun}|${saat}`);
  }
  const { p, id, ayrinti } = await turnuva(x);
  const { maclar, basvurular } = await ayrinti();
  const b = basvurular.find((k) => k.telefon === AYSE.telefon)!;
  const benim = maclar.filter((m) => m.oyuncular.includes(b.id) && m.yer);
  assert.ok(dolu.size > 20 && benim.length > 0);
  assert.ok(benim.every((m) => !dolu.has(`${m.yer!.gun}|${m.yer!.saat}`)));
  const secenekler = await p.macSaatleri(C, id, benim[0].id, gunler[1]);
  const yan = benim[0].oyuncular.indexOf(b.id);
  assert.ok(secenekler.filter((y) => dolu.has(`${gunler[1]}|${y.saat}`)).every((y) => !y.uygun[yan]));

  for (;;) {
    const [m] = (await ayrinti()).maclar.filter((y) => !y.sonuc && y.yer).sort((a, c) => macBasi(a)! - macBasi(c)!);
    if (!m) {
      if ((await ayrinti()).maclar.some((y) => y.tur > 0)) break;
      await p.elemeKur(C, id, '1');
      continue;
    }
    x.saat.simdi = Math.max(x.saat.simdi, macBasi(m)! + 3_600_000);
    const ben = m.oyuncular.indexOf(b.id) === 1 ? 1 : 0;
    const set = (n: number): [number, number] => (ben === 0 ? [n, 1] : [1, n]);
    await p.skorKaydet(C, id, m.id, m.tur ? [set(6), set(6)] : [set(9)]);
  }
  assert.equal((await x.s.rakip.paylasilabilirDereceler(AYSE.telefon))[0].derece, 'sampiyon');
  const t = (await x.s.turnuva.oyuncu.getir(AYSE.telefon, id))!.turnuva;
  x.kayit.set(`turnuva_${id}`, JSON.stringify({ ...t, iptal: true }));
  assert.deepEqual(await x.s.rakip.paylasilabilirDereceler(AYSE.telefon), []);
});

test('çalışma saati kısalınca dışarıda kalan kayıtlar bildirilir ve o saatler kapatılabilir', async () => {
  const x = kur();
  const son = (await x.bos('sahil', 's1')).at(-1)!;
  const r = await x.s.oyuncu.olustur(AYSE, { tesisId: 'sahil', kortId: 's1', gun: GUN, saat: son });
  assert.deepEqual(await x.s.panel.saatDisi('sahil', 7, son + 1), []);
  assert.deepEqual(await x.s.panel.saatDisi('sahil', 7, son), [{ ad: AYSE.ad, kortAd: r.kortAd, gun: GUN, saat: son, sure: 1 }]);
  await x.s.panel.ayarKaydet('sahil', { kapanis: son });
  assert.deepEqual(await x.s.panel.saatDisi('sahil', 7, son), [], 'önceden dışarıda kalan kayıt yeniden sorulmaz');
  const istek = { tesisId: 'sahil', gun: GUN, bas: son, bit: son + 1, kortIdler: ['s1', 's2'], neden: 'bakim' as const };
  await x.s.panel.kapat(istek, await x.s.panel.kapatmaPlani(istek));
  assert.equal((await x.s.oyuncu.getir(AYSE.telefon, r.id))!.kayit, 'iptal');
});

test('yalnızca bu uygulamanın maç QR kodu kabul edilir', () => {
  assert.equal(qrdakiKod('exp://192.168.1.102:8097/--/mac-katil?kod=012345'), '012345');
  assert.equal(qrdakiKod('sporrandevu://mac-katil?kod=654321'), '654321');
  assert.equal(qrdakiKod('sporrandevu:///mac-katil?kod=654321'), '654321');
  for (const sema of ['exp', 'exps']) assert.equal(qrAdresi(`${sema}://spor0a1b.boltexpo.dev/--/mac-katil?kod=654321`), 'https://spor0a1b.boltexpo.dev/ac.html?kod=654321');
  assert.equal(qrdakiKod('https://spor0a1b.boltexpo.dev/ac.html?kod=654321'), '654321');
  assert.equal(qrdakiKod('https://ornek.com/boltexpo.dev/ac.html?kod=654321'), null);
  assert.equal(qrAdresi('sporrandevu://mac-katil?kod=654321'), 'sporrandevu://mac-katil?kod=654321');
  for (const kotu of ['654321', 'https://ornek.com/mac-katil?kod=654321', 'sporrandevu://mac-katil?kod=65432', 'sporrandevu://davet-katil?kod=654321', 'sporrandevu://mac-katil?kod=6543210']) assert.equal(qrdakiKod(kotu), null, kotu);
  assert.deepEqual(['654321', '12a456', undefined, ['654321']].map(baglantiKodu), ['654321', '', '', '']);
});
