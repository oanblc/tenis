import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ayir, durumu, iptalEdilebilir, kalanSure, saatSec, sonYanitMs, yanitBilgisi, yanitYetismez } from '../src/rezervasyon/kurallar';
import { sonucDurumu } from '../src/mac/kurallar';
import { ornekRezervasyon, type OrnekRezervasyonlar } from '../src/rezervasyon/ornekServis';
import { ornekServis } from '../src/tesis/ornekServis';
import { bosSaatler, kiralanabilir } from '../src/tesis/saat';
import type { TesisServisi } from '../src/tesis/tipler';

const [A, B] = ['5321234567', '5337654321'];
const GUN = '2026-12-26';
const tr = (gun: string, saat: string) => Date.parse(`${gun}T${saat}:00+03:00`);

function kur() {
  const kayit = new Map<string, string>();
  const saat = { simdi: tr('2026-12-25', '13:00') };
  const depo = { oku: async (a: string) => kayit.get(a) ?? null, yaz: async (a: string, d: string) => void kayit.set(a, d) };
  const ornek: OrnekRezervasyonlar = ornekRezervasyon(depo, () => tesis, () => saat.simdi, () => 0.0719);
  const tesis: TesisServisi = ornekServis(() => saat.simdi, 0, (t, g) => ornek.doluSaatler(t, g), (t) => ornek.ayar(t), ornek.eklenenTesisler);
  const { oyuncu: rez, panel } = ornek;
  const bos = async (tesisId: string, kortId: string) => bosSaatler((await tesis.tesis(tesisId))!, kortId, GUN, await tesis.doluSaatler(tesisId, GUN), saat.simdi);
  return { saat, rez, panel, bos, tesis, ders: ornek.ders, dersPanel: ornek.dersPanel, antrenor: ornek.antrenor, roller: ornek.roller, mac: ornek.mac, davet: ornek.davet, yonetim: ornek.yonetim };
}
const kisi = (telefon: string) => ({ telefon, ad: 'Ayşe Yılmaz' });
const secim = (tesisId: string, kortId: string, saat: number) => ({ tesisId, kortId, gun: GUN, saat });

test('anında onaylı rezervasyon saati doldurur, iptal yeniden açar', async () => {
  const { rez, bos, saat } = kur();
  const [s] = await bos('sahil', 's1');
  const r = await rez.olustur(kisi(A), secim('sahil', 's1', s));
  assert.equal(durumu(r, saat.simdi), 'onayli');
  assert.equal(r.kod, 'TN 0719');
  assert.ok(!(await bos('sahil', 's1')).includes(s));
  await rez.iptal(A, r.id);
  assert.ok((await bos('sahil', 's1')).includes(s));
  await assert.rejects(rez.iptal(A, r.id), { tur: 'degistirilemez' });
});

test('onay talebi 30 dakika saati tutar, süre dolunca saat açılır ve geç yanıt işlenmez', async () => {
  const { rez, panel, bos, saat } = kur();
  const [s] = await bos('koru', 'k1');
  const r = await rez.olustur(kisi(A), secim('koru', 'k1', s));
  assert.equal(r.kayit, 'bekliyor');
  saat.simdi += 30 * 60_000 - 1;
  assert.ok(!(await bos('koru', 'k1')).includes(s));
  saat.simdi += 1;
  assert.equal(durumu(r, saat.simdi), 'suresi-doldu');
  assert.ok((await bos('koru', 'k1')).includes(s));
  await assert.rejects(panel.yanitla('koru', r.id, 'onayli'), { tur: 'degistirilemez' });
  assert.equal((await rez.getir(A, r.id))!.kayit, 'bekliyor');
});

test('tesis onaylar ya da reddeder', async () => {
  const { rez, panel, bos } = kur();
  const [x, y] = await bos('koru', 'k1');
  const [r1, r2] = [await rez.olustur(kisi(A), secim('koru', 'k1', x)), await rez.olustur(kisi(A), secim('koru', 'k1', y))];
  await panel.yanitla('koru', r1.id, 'onayli');
  await panel.yanitla('koru', r2.id, 'reddedildi');
  assert.equal((await rez.getir(A, r1.id))!.kayit, 'onayli');
  assert.equal((await rez.getir(A, r2.id))!.kayit, 'reddedildi');
  assert.deepEqual([(await bos('koru', 'k1')).includes(x), (await bos('koru', 'k1')).includes(y)], [false, true]);
});

test('aynı saati aynı anda isteyen iki kişiden yalnızca biri alır', async () => {
  const { rez, bos } = kur();
  const [s] = await bos('sahil', 's1');
  const sonuc = await Promise.allSettled([rez.olustur(kisi(A), secim('sahil', 's1', s)), rez.olustur(kisi(B), secim('sahil', 's1', s))]);
  assert.deepEqual(sonuc.map((x) => x.status), ['fulfilled', 'rejected']);
});

test('aynı tesiste en fazla iki açık rezervasyon olur, başka tesisi etkilemez', async () => {
  const { rez, bos } = kur();
  const [x, y, z] = await bos('sahil', 's1');
  const ilk = await rez.olustur(kisi(A), secim('sahil', 's1', x));
  await rez.olustur(kisi(A), secim('sahil', 's1', y));
  await assert.rejects(rez.olustur(kisi(A), secim('sahil', 's1', z)), { tur: 'sinir' });
  await rez.olustur(kisi(A), secim('koru', 'k1', (await bos('koru', 'k1'))[0]));
  await rez.iptal(A, ilk.id);
  await rez.olustur(kisi(A), secim('sahil', 's1', z));
});

test('kişi yalnızca kendi rezervasyonunu görür ve iptal eder', async () => {
  const { rez, bos } = kur();
  const r = await rez.olustur(kisi(A), secim('sahil', 's1', (await bos('sahil', 's1'))[0]));
  assert.equal(await rez.getir(B, r.id), null);
  assert.deepEqual(await rez.listele(B), []);
  await assert.rejects(rez.iptal(B, r.id), { tur: 'degistirilemez' });
});

test('oyun başlayınca iptal kapanır, bitince geçmişe geçer', async () => {
  const { rez, bos, saat } = kur();
  const [s] = await bos('sahil', 's1');
  const r = await rez.olustur(kisi(A), secim('sahil', 's1', s));
  const bas = tr(GUN, '00:00') + s * 3_600_000;
  assert.ok(iptalEdilebilir(r, bas - 1));
  assert.ok(!iptalEdilebilir(r, bas));
  assert.equal(ayir([r], bas).yaklasan.length, 1);
  assert.equal(durumu(r, bas + 3_600_000), 'tamamlandi');
  assert.equal(ayir([r], bas + 3_600_000).gecmis.length, 1);
  saat.simdi = bas;
  await assert.rejects(rez.iptal(A, r.id), { tur: 'degistirilemez' });
});

test('talep tesiste görünür, başka tesis göremez ve yanıtlayamaz', async () => {
  const { rez, panel, bos } = kur();
  const r = await rez.olustur(kisi(A), secim('koru', 'k1', (await bos('koru', 'k1'))[0]));
  assert.deepEqual((await panel.talepler('koru')).map((x) => x.id), [r.id]);
  assert.deepEqual(await panel.talepler('sahil'), []);
  assert.equal(await panel.getir('sahil', r.id), null);
  await assert.rejects(panel.yanitla('sahil', r.id, 'onayli'), { tur: 'degistirilemez' });
  await rez.iptal(A, r.id);
  await assert.rejects(panel.yanitla('koru', r.id, 'onayli'), { tur: 'degistirilemez' });
  assert.deepEqual(await panel.talepler('koru'), []);
});

test('telefonla kayıt onaysız kesinleşir, müşterinin uygulamasında görünür, dolu saate açılmaz', async () => {
  const { rez, panel, bos } = kur();
  const [s] = await bos('koru', 'k1');
  const r = await panel.kaydet(kisi(A), secim('koru', 'k1', s));
  assert.equal(r.kayit, 'onayli');
  assert.deepEqual((await rez.listele(A)).map((x) => x.id), [r.id]);
  assert.ok(!(await bos('koru', 'k1')).includes(s));
  await assert.rejects(panel.kaydet(kisi(B), secim('koru', 'k1', s)), { tur: 'dolu' });
  assert.equal((await panel.takvim('koru', GUN)).filter((k) => k.kortId === 'k1' && k.saat === s).length, 1);
});

test('numarasız kayıt hiçbir oyuncunun listesine düşmez', async () => {
  const { rez, panel, bos } = kur();
  await panel.kaydet({ telefon: '', ad: 'Burak' }, secim('sahil', 's1', (await bos('sahil', 's1'))[0]));
  assert.deepEqual(await rez.listele(A), []);
});

test('tesis başlamış saate kayıt açar, bitmiş ve çalışma dışı saate açamaz', async () => {
  const { panel, bos, saat } = kur();
  const [s] = await bos('sahil', 's1');
  saat.simdi = tr(GUN, '00:00') + s * 3_600_000 + 600_000;
  await panel.kaydet(kisi(A), secim('sahil', 's1', s));
  await assert.rejects(panel.kaydet(kisi(A), secim('sahil', 's2', s - 1)), { tur: 'dolu' });
  await assert.rejects(panel.kaydet(kisi(A), secim('sahil', 's2', 23)), { tur: 'dolu' });
});

test('tesis iptali müşteriye tesis iptali olarak görünür', async () => {
  const { rez, panel, bos } = kur();
  const r = await rez.olustur(kisi(A), secim('sahil', 's1', (await bos('sahil', 's1'))[0]));
  await assert.rejects(panel.iptal('koru', r.id), { tur: 'degistirilemez' });
  await panel.iptal('sahil', r.id);
  const son = (await rez.getir(A, r.id))!;
  assert.deepEqual([son.kayit, son.iptalEden], ['iptal', 'tesis']);
});

test('takvimde her kort ve saatte en fazla bir kayıt olur', async () => {
  const { rez, panel, bos } = kur();
  await rez.olustur(kisi(A), secim('koru', 'k1', (await bos('koru', 'k1'))[0]));
  const yerler = (await panel.takvim('koru', GUN)).map((k) => `${k.kortId}|${k.saat}`);
  assert.equal(new Set(yerler).size, yerler.length);
  assert.ok(yerler.length > 5);
});

const paketKur = async (k: ReturnType<typeof kur>, ders = 5) => {
  const talep = await k.ders.talepEt(kisi(A), { tesisId: 'cinaralti', ders, antrenorId: 'a1' });
  await k.dersPanel.tanimla('cinaralti', talep.id, 'a1', null);
  const sayim = async () => (await k.ders.paket(A, talep.id))!.sayim;
  const saatler = async (gun = GUN) => k.ders.uygunSaatler(A, talep.id, gun);
  return { id: talep.id, sayim, saatler };
};
const basi = (s: number) => tr(GUN, '00:00') + s * 3_600_000;

test('ayarlar yeni rezervasyonlara uygulanır, eskisini değiştirmez', async () => {
  const { rez, panel, bos, tesis, saat } = kur();
  const t = (await tesis.tesis('sahil'))!;
  const [x, y] = (await bos('sahil', 's1')).slice(-2);
  const eski = await rez.olustur(kisi(A), secim('sahil', 's1', x));
  await panel.ayarKaydet('sahil', { kortlar: t.kortlar.map((k) => ({ ...k, gunduzFiyat: 999, aksamFiyat: 999 })), onay: 'onayli', yanitDakika: 60, acikSinir: 1, iptalSaat: 24 });
  await assert.rejects(rez.olustur(kisi(A), secim('sahil', 's1', y)), { tur: 'sinir' });
  const yeni = await rez.olustur(kisi(B), secim('sahil', 's1', y));
  assert.deepEqual([yeni.kayit, yeni.tutar, yeni.sonYanit! - saat.simdi], ['bekliyor', 999, 3_600_000]);
  await panel.yanitla('sahil', yeni.id, 'onayli');
  saat.simdi = basi(y) - 24 * 3_600_000 + 1;
  await assert.rejects(rez.iptal(B, yeni.id), { tur: 'degistirilemez' });
  assert.equal(eski.tutar, 450 + (x >= 18 ? 200 : 0));
  await rez.iptal(A, eski.id);
});

test('geçersiz ayar kaydedilmez, kısalan çalışma saati listeye yansır', async () => {
  const { panel, tesis, bos } = kur();
  const t = (await tesis.tesis('sahil'))!;
  for (const kotu of [{ acilis: 23 }, { aksam: 6 }, { kortlar: [] }, { kortlar: t.kortlar.map((k) => ({ ...k, gunduzFiyat: 0 })) }, { kortlar: t.kortlar.map((k) => ({ ...k, ad: 'Kort' })) }, { paketler: [{ ders: 5, fiyat: 100 }] }, { dersIptalSaat: 5 }])
    await assert.rejects(panel.ayarKaydet('sahil', kotu), { tur: 'gecersiz' });
  await panel.ayarKaydet('sahil', { acilis: 10, kapanis: 20 });
  const saatler = await bos('sahil', 's1');
  assert.ok(saatler.every((s) => s >= 10 && s < 20));
});

test('yağmurda kayıt kapalı korta taşınır, yer yoksa iptal olur, kort açılınca saat boşalır', async () => {
  const { rez, panel, bos } = kur();
  const [c1, c2, c3] = [await bos('cinaralti', 'c1'), await bos('cinaralti', 'c2'), await bos('cinaralti', 'c3')];
  const s = c1.find((x) => c2.includes(x) && c3.includes(x))!;
  const r1 = await panel.kaydet(kisi(A), secim('cinaralti', 'c1', s));
  const r2 = await panel.kaydet(kisi(B), secim('cinaralti', 'c3', s));
  const istek = { tesisId: 'cinaralti', gun: GUN, bas: 8, bit: 24, kortIdler: ['c1', 'c3'], neden: 'yagmur' as const };
  const plan = await panel.kapatmaPlani(istek);
  assert.deepEqual(plan.map((p) => p.yeniKort?.id ?? null), ['c2', null]);
  await assert.rejects(panel.kapat(istek, []), { tur: 'plan-degisti' });
  await panel.kapat(istek, plan);
  const [a, b] = [(await rez.getir(A, r1.id))!, (await rez.getir(B, r2.id))!];
  assert.deepEqual([a.kortId, a.kayit, a.tasima?.eskiKortAd], ['c2', 'onayli', 'Kort 1']);
  assert.deepEqual([b.kayit, b.iptalEden, b.iptalNedeni], ['iptal', 'tesis', 'yagmur']);
  assert.deepEqual(await bos('cinaralti', 'c1'), []);
  await assert.rejects(panel.kaydet(kisi(A), secim('cinaralti', 'c1', s)), { tur: 'dolu' });
  assert.ok((await panel.takvim('cinaralti', GUN)).every((k) => k.kortId === 'c2' || k.kortId === 'c4'));
  await panel.kortAc('cinaralti', (await panel.kapatmalar('cinaralti', GUN))[0].id);
  assert.ok((await bos('cinaralti', 'c1')).includes(s));
});

test('başlamış saatten kapatma yapılamaz', async () => {
  const { panel, saat } = kur();
  saat.simdi = basi(12);
  const istek = { tesisId: 'cinaralti', gun: GUN, bas: 12, bit: 14, kortIdler: ['c1'], neden: 'bakim' as const };
  await assert.rejects(panel.kapatmaPlani(istek), { tur: 'gecersiz' });
  assert.deepEqual(await panel.kapatmaPlani({ ...istek, bas: 13 }), []);
});

test('ders ayrılınca düşmez, derse girince düşer, iade geri verir', async () => {
  const k = kur();
  const { id, sayim, saatler } = await paketKur(k);
  const { saat } = (await saatler())[0];
  const r = await k.ders.dersAyir(A, id, GUN, saat);
  assert.deepEqual(await sayim(), { kullanilan: 0, ayrilan: 1, kalan: 5, bos: 4 });
  await assert.rejects(k.dersPanel.katilim('cinaralti', r.id, 'geldi'), { tur: 'degistirilemez' });
  k.saat.simdi = basi(saat);
  assert.deepEqual((await k.dersPanel.isaretlenecek('cinaralti')).map((x) => x.id), [r.id]);
  await k.dersPanel.katilim('cinaralti', r.id, 'geldi');
  await assert.rejects(k.dersPanel.katilim('cinaralti', r.id, 'gelmedi'), { tur: 'degistirilemez' });
  assert.deepEqual(await sayim(), { kullanilan: 1, ayrilan: 0, kalan: 4, bos: 4 });
  await k.dersPanel.iade('cinaralti', r.id);
  await assert.rejects(k.dersPanel.iade('cinaralti', r.id), { tur: 'degistirilemez' });
  assert.equal((await sayim()).kalan, 5);
});

test('zamanında iptal dersi iade eder, geç iptal düşürür, tesis iptali düşürmez', async () => {
  const k = kur();
  const { id, sayim, saatler } = await paketKur(k);
  const [x, y, z] = (await saatler()).slice(-3);
  const [r1, r2, r3] = [await k.ders.dersAyir(A, id, GUN, x.saat), await k.ders.dersAyir(A, id, GUN, y.saat), await k.ders.dersAyir(A, id, GUN, z.saat)];
  k.saat.simdi = basi(x.saat) - 6 * 3_600_000;
  await k.rez.iptal(A, r1.id);
  assert.equal((await sayim()).kalan, 5);
  k.saat.simdi = basi(y.saat) - 6 * 3_600_000 + 1;
  await k.rez.iptal(A, r2.id);
  assert.equal((await sayim()).kalan, 4);
  k.saat.simdi = basi(z.saat) - 1;
  await k.panel.iptal('cinaralti', r3.id);
  assert.deepEqual(await sayim(), { kullanilan: 1, ayrilan: 0, kalan: 4, bos: 4 });
});

test('paketteki haktan fazla ders ayrılamaz, antrenör aynı saatte iki derse yazılmaz', async () => {
  const k = kur();
  const { id, saatler } = await paketKur(k);
  const b = await k.dersPanel.dogrudanTanimla(kisi(B), { tesisId: 'cinaralti', ders: 5, antrenorId: 'a1' }, 'Nakit');
  const c = await k.dersPanel.dogrudanTanimla(kisi(B), { tesisId: 'cinaralti', ders: 5, antrenorId: 'a2' }, 'Nakit');
  const ortak = (await saatler()).map((x) => x.saat);
  await k.ders.dersAyir(A, id, GUN, ortak[0]);
  assert.ok(!(await k.ders.uygunSaatler(B, b.id, GUN)).some((x) => x.saat === ortak[0]));
  await assert.rejects(k.ders.dersAyir(B, b.id, GUN, ortak[0]), { tur: 'dolu' });
  void c;
  for (const s of ortak.slice(1, 5)) await k.ders.dersAyir(A, id, GUN, s);
  await assert.rejects(k.ders.dersAyir(A, id, GUN, ortak[5]), { tur: 'degistirilemez' });
});

test('süresi dolan pakette dersler silinmez, uzatınca kullanılır', async () => {
  const k = kur();
  const { id, sayim, saatler } = await paketKur(k);
  await assert.rejects(k.ders.uzatmaIste(A, id), { tur: 'degistirilemez' });
  k.saat.simdi += 91 * 86_400_000;
  const gun = '2027-03-27';
  assert.deepEqual(await saatler(gun), []);
  assert.equal((await sayim()).kalan, 5);
  await k.ders.uzatmaIste(A, id);
  await k.dersPanel.uzat('cinaralti', id, 30);
  const p = (await k.ders.paket(A, id))!.paket;
  assert.deepEqual([p.sonGun, p.uzatma], ['2027-04-25', undefined]);
  assert.ok((await saatler(gun)).length > 0);
});

test('paket talebi: tek talep, başkası göremez, paketi olan antrenör çıkarılamaz', async () => {
  const k = kur();
  const t = await k.ders.talepEt(kisi(A), { tesisId: 'cinaralti', ders: 10, antrenorId: 'a2' });
  await assert.rejects(k.ders.talepEt(kisi(A), { tesisId: 'cinaralti', ders: 5, antrenorId: 'a1' }), { tur: 'sinir' });
  assert.equal(await k.ders.paket(B, t.id), null);
  assert.equal(await k.dersPanel.paket('koru', t.id), null);
  await assert.rejects(k.ders.dersAyir(A, t.id, GUN, 10), { tur: 'degistirilemez' });
  const tesis = (await k.tesis.tesis('cinaralti'))!;
  await assert.rejects(k.panel.antrenorCikar('cinaralti', 'a2'), { tur: 'gecersiz' });
  await k.ders.talebiGeriCek(A, t.id);
  await assert.rejects(k.dersPanel.tanimla('cinaralti', t.id, 'a2', null), { tur: 'degistirilemez' });
});

test('yağmurda yeri kalmayan ders pakete döner', async () => {
  const k = kur();
  const { id, sayim, saatler } = await paketKur(k);
  const r = await k.ders.dersAyir(A, id, GUN, (await saatler()).find((x) => x.kortId === 'c1')!.saat);
  const istek = { tesisId: 'cinaralti', gun: GUN, bas: 8, bit: 24, kortIdler: ['c1', 'c2', 'c3'], neden: 'yagmur' as const };
  await k.panel.kapat(istek, await k.panel.kapatmaPlani(istek));
  assert.equal((await k.rez.getir(A, r.id))!.kayit, 'iptal');
  assert.deepEqual(await sayim(), { kullanilan: 0, ayrilan: 0, kalan: 5, bos: 5 });
});

test('her kortun zemini ve ücreti ayrıdır; eklenen kort ayırılır, dolu kort kaldırılamaz', async () => {
  const { rez, panel, bos, tesis } = kur();
  const t = (await tesis.tesis('sahil'))!;
  const yeni = { id: 'y1', ad: 'Çim Kort', zemin: 'cim' as const, kapali: true, gunduzFiyat: 1000, aksamFiyat: 1300 };
  await panel.ayarKaydet('sahil', { kortlar: [...t.kortlar, yeni] });
  const s = (await bos('sahil', 'y1'))[0];
  const r = await rez.olustur(kisi(A), secim('sahil', 'y1', s));
  assert.deepEqual([r.tutar, r.zemin, r.kapali], [1000, 'cim', true]);
  assert.equal((await rez.olustur(kisi(A), secim('sahil', 's1', (await bos('sahil', 's1'))[0]))).tutar, 450);
  await assert.rejects(panel.ayarKaydet('sahil', { kortlar: t.kortlar }), { tur: 'gecersiz' });
  await rez.iptal(A, r.id);
  await panel.ayarKaydet('sahil', { kortlar: t.kortlar });
  assert.equal((await tesis.tesis('sahil'))!.kortlar.length, 2);
});

const YONETICI = '5550000099';
const yeniTesis = {
  ad: 'Yeşil Vadi Tenis', semt: 'Çankaya', sehir: 'Ankara', adres: 'Vadi Caddesi No: 12', acilis: 9, kapanis: 22, aksam: 18, onay: 'otomatik' as const,
  kortlar: [
    { id: 'k1', ad: 'Kort 1', zemin: 'toprak' as const, kapali: false, gunduzFiyat: 400, aksamFiyat: 600 },
    { id: 'k2', ad: 'Kort 2', zemin: 'sert' as const, kapali: true, gunduzFiyat: 300, aksamFiyat: 500 },
  ],
  antrenorler: [{ ad: 'Kerem Aslan', telefon: '5550000011' }],
};

test('eklenen tesis listeye girer, boş başlar, rezervasyon alır ve ekleyen kişi yetkilisi olur', async () => {
  const { rez, panel, bos, tesis, roller, yonetim } = kur();
  const id = await panel.tesisEkle(kisi(A), yeniTesis);
  await yonetim.onayla(YONETICI, id);
  assert.deepEqual(await roller(A), { ad: 'Ayşe Yılmaz', tesisId: id });
  assert.equal((await tesis.tesisler())[0].tesis.ad, 'Yeşil Vadi Tenis');
  assert.equal((await bos(id, 'k1')).length, 13);
  assert.equal((await rez.olustur(kisi(B), secim(id, 'k2', 19))).tutar, 500);
  await assert.rejects(panel.tesisEkle(kisi(A), yeniTesis), { tur: 'gecersiz' });
  await panel.bilgiKaydet(id, { ad: 'Vadi Tenis', semt: 'Çankaya', sehir: 'Ankara', adres: yeniTesis.adres });
  assert.equal((await tesis.tesis(id))!.ad, 'Vadi Tenis');
  const bilgi = { ad: 'Vadi Tenis', semt: 'Çankaya', sehir: 'Ankara', adres: yeniTesis.adres };
  await panel.bilgiKaydet(id, { ...bilgi, iletisimAd: ' Ayşe Yılmaz ', iletisimTelefon: '3120000001' });
  const acik = (await tesis.tesis(id))!;
  assert.deepEqual([acik.iletisimAd, acik.iletisimTelefon], ['Ayşe Yılmaz', '3120000001']);
  // Kurallar kaydedilince iletişim bilgisi kurallara karışmaz; silinen bilgi geri gelmez.
  await panel.ayarKaydet(id, { acikSinir: 3 });
  await panel.bilgiKaydet(id, { ...bilgi, iletisimAd: '', iletisimTelefon: '' });
  assert.ok(!(await tesis.tesis(id))!.iletisimTelefon);
  await assert.rejects(panel.bilgiKaydet(id, { ...bilgi, iletisimTelefon: '312' }), { tur: 'gecersiz' });
});

test('eksik bilgili tesis eklenmez', async () => {
  const { panel, tesis } = kur();
  for (const kotu of [{ ad: '' }, { adres: 'kısa' }, { kortlar: [] }, { kapanis: 9 }, { antrenorler: [{ ad: 'Kerem', telefon: '5550000011' }] }, { antrenorler: [{ ad: 'Kerem Aslan', telefon: '123' }] }]) {
    await assert.rejects(panel.tesisEkle(kisi(A), { ...yeniTesis, ...kotu }), { tur: 'gecersiz' });
  }
  assert.equal((await tesis.tesisler()).length, 4);
});

test('yetkili ve antrenör numaraları oyuncuya giden tesis bilgisinde bulunmaz', async () => {
  const { panel, tesis } = kur();
  await panel.tesisEkle(kisi(A), yeniTesis);
  await panel.antrenorKaydet('sahil', { ad: 'Mina Kara', telefon: '5550000031' });
  assert.doesNotMatch(JSON.stringify(await tesis.tesisler()), /555000|532123/);
});

test('antrenör eklenince yetki alır, numara yinelenemez, çıkarılınca yetki kalkar', async () => {
  const { panel, roller, tesis } = kur();
  assert.deepEqual(await roller(B), {});
  await panel.antrenorKaydet('sahil', { ad: 'Mina Kara', telefon: B });
  assert.deepEqual(await roller(B), { ad: 'Mina Kara', antrenor: true });
  await assert.rejects(panel.antrenorKaydet('sahil', { ad: 'Efe Can', telefon: B }), { tur: 'gecersiz' });
  const [hoca] = await panel.antrenorler('sahil');
  await panel.antrenorCikar('sahil', hoca.id);
  assert.deepEqual(await roller(B), {});
  assert.deepEqual((await tesis.tesis('sahil'))!.antrenorler, []);
  for (const id of ['a2', 'a3']) await panel.antrenorCikar('cinaralti', id);
  await assert.rejects(panel.antrenorCikar('cinaralti', 'a1'), { tur: 'gecersiz' }, 'paket varken son antrenör çıkarılamaz');
});

const KEREM = '5550000011';
const NAZ = '5550000012';
async function dersKur(k: ReturnType<typeof kur>) {
  const p = await k.dersPanel.dogrudanTanimla(kisi(A), { tesisId: 'cinaralti', ders: 5, antrenorId: 'a1' }, null);
  const [s1, s2] = await k.ders.uygunSaatler(A, p.id, GUN);
  return { p, d1: await k.ders.dersAyir(A, p.id, GUN, s1.saat), d2: await k.ders.dersAyir(A, p.id, GUN, s2.saat), s1 };
}

test('antrenör yalnızca kendi derslerini, müşteri bilgisi olmadan görür ve katılımı işler', async () => {
  const k = kur();
  const { p, d1, d2, s1 } = await dersKur(k);
  const program = await k.antrenor.program(KEREM);
  assert.deepEqual(program.map((d) => d.id), [d1.id, d2.id]);
  assert.ok(!('telefon' in program[0]) && !('kod' in program[0]));
  assert.deepEqual(await k.antrenor.program(NAZ), []);
  assert.equal(await k.antrenor.ders(NAZ, d1.id), null);
  await assert.rejects(k.antrenor.katilim(KEREM, d1.id, 'geldi'), { tur: 'degistirilemez' });
  k.saat.simdi = tr(GUN, `${String(s1.saat).padStart(2, '0')}:05`);
  await assert.rejects(k.antrenor.katilim(NAZ, d1.id, 'geldi'), { tur: 'degistirilemez' });
  await k.antrenor.katilim(KEREM, d1.id, 'geldi');
  await assert.rejects(k.dersPanel.katilim('cinaralti', d1.id, 'gelmedi'), { tur: 'degistirilemez' });
  assert.equal((await k.ders.paket(A, p.id))!.sayim.kalan, 4);
  assert.deepEqual((await k.antrenor.ders(KEREM, d2.id))!.onceki.map((d) => d.id), [d1.id]);
});

test('ders notu paylaşılmadan öğrenciye görünmez; başkası yazamaz, boş metin siler', async () => {
  const k = kur();
  const { d1 } = await dersKur(k);
  await k.antrenor.notKaydet(KEREM, d1.id, { metin: ' Servis çalışıldı ', paylasildi: false });
  assert.equal((await k.antrenor.ders(KEREM, d1.id))!.ders.not?.metin, 'Servis çalışıldı');
  assert.equal(await k.ders.antrenorNotu(A, d1.id), null);
  await k.antrenor.notKaydet(KEREM, d1.id, { metin: 'Servis çalışıldı', paylasildi: true });
  assert.equal(await k.ders.antrenorNotu(A, d1.id), 'Servis çalışıldı');
  assert.equal(await k.ders.antrenorNotu(B, d1.id), null);
  await assert.rejects(k.antrenor.notKaydet(NAZ, d1.id, { metin: 'x', paylasildi: false }), { tur: 'degistirilemez' });
  await assert.rejects(k.antrenor.notKaydet(KEREM, d1.id, { metin: 'a'.repeat(501), paylasildi: false }), { tur: 'gecersiz' });
  await k.antrenor.notKaydet(KEREM, d1.id, { metin: '  ', paylasildi: true });
  assert.equal((await k.antrenor.ders(KEREM, d1.id))!.ders.not, null);
});

test('iki tesiste çalışan antrenöre aynı saatte ikinci ders yazılmaz', async () => {
  const k = kur();
  const id = await k.panel.tesisEkle(kisi(B), yeniTesis);
  await k.panel.ayarKaydet(id, { paketler: [{ ders: 5, fiyat: 5000 }] });
  const { d1 } = await dersKur(k);
  const p2 = await k.dersPanel.dogrudanTanimla(kisi(B), { tesisId: id, ders: 5, antrenorId: 'a1' }, null);
  assert.ok(!(await k.ders.uygunSaatler(B, p2.id, GUN)).some((x) => x.saat === d1.saat));
  assert.equal((await k.antrenor.tesisler(KEREM)).length, 2);
});

test('kullanımda paketi olan antrenör çıkarılamaz, süresi dolunca çıkarılır ve paketinden ders ayrılamaz', async () => {
  const k = kur();
  const { p } = await dersKur(k);
  await assert.rejects(k.panel.antrenorCikar('cinaralti', 'a1'), { tur: 'gecersiz' });
  k.saat.simdi = tr('2027-12-01', '10:00');
  await k.panel.antrenorCikar('cinaralti', 'a1');
  assert.deepEqual(await k.ders.uygunSaatler(A, p.id, '2027-12-02'), []);
});

test('yeni tesis onaylanana kadar listelenmez ve oyuncudan rezervasyon almaz', async () => {
  const { panel, tesis, yonetim, rez, roller } = kur();
  const id = await panel.tesisEkle(kisi(A), yeniTesis);
  const listede = async () => (await tesis.tesisler()).some((x) => x.tesis.id === id);
  assert.equal(await listede(), false);
  await assert.rejects(rez.olustur(kisi(B), secim(id, 'k1', 12)), { tur: 'gecersiz' });
  assert.equal((await panel.kaydet(kisi(B), secim(id, 'k1', 12))).kayit, 'onayli', 'tesis kendi kaydını açabilir');
  // Onay beklerken ayar kaydetmek, onay sonrasında tesisi gizli bırakmamalı.
  await panel.ayarKaydet(id, { acikSinir: 3 });

  await assert.rejects(yonetim.onayla(A, id), { tur: 'degistirilemez' });
  await assert.rejects(yonetim.basvurular(A), { tur: 'degistirilemez' });
  await assert.rejects(yonetim.duzeltmeIste(YONETICI, id, ' '), { tur: 'gecersiz' });
  await yonetim.duzeltmeIste(YONETICI, id, 'Adres eksik');
  assert.deepEqual(await panel.dogrulama(id), { durum: 'duzeltme', neden: 'Adres eksik' });
  await panel.incelemeyeGonder(id);
  await assert.rejects(panel.incelemeyeGonder(id), { tur: 'degistirilemez' });
  assert.deepEqual((await yonetim.basvurular(YONETICI)).map((b) => [b.tesis.ad, b.dogrulama.durum]), [['Yeşil Vadi Tenis', 'bekliyor']]);

  await yonetim.onayla(YONETICI, id);
  assert.equal(await listede(), true);
  assert.equal((await rez.olustur(kisi(B), secim(id, 'k1', 13))).kayit, 'onayli');
  await yonetim.duzeltmeIste(YONETICI, id, 'Şikâyet incelemesi');
  assert.equal(await listede(), false);
  assert.deepEqual(await roller(YONETICI), { ad: 'Ece Duman', yonetici: true });
});

test('ders yalnızca antrenörün çalışma saatlerine ayrılır, mevcut ders korunur', async () => {
  const k = kur();
  const { p, d1 } = await dersKur(k); // 26 Aralık 2026 cumartesidir.
  const hafta = (cumartesi: { bas: number; bit: number } | null) => [null, null, null, null, null, null, cumartesi];
  await k.antrenor.saatKaydet(KEREM, 'cinaralti', hafta({ bas: 14, bit: 18 }));
  const saatler = (await k.ders.uygunSaatler(A, p.id, GUN)).map((x) => x.saat);
  assert.ok(saatler.length > 0 && saatler.every((x) => x >= 14 && x < 18));
  assert.deepEqual(await k.ders.uygunSaatler(A, p.id, '2026-12-28'), []);
  assert.equal((await k.rez.getir(A, d1.id))!.kayit, 'onayli');
  await k.antrenor.saatKaydet(KEREM, 'cinaralti', hafta(null));
  await assert.rejects(k.ders.dersAyir(A, p.id, GUN, saatler[0]), { tur: 'dolu' });
  await assert.rejects(k.antrenor.saatKaydet(KEREM, 'cinaralti', hafta({ bas: 18, bit: 14 })), { tur: 'gecersiz' });
  await assert.rejects(k.antrenor.saatKaydet(KEREM, 'koru', hafta(null)), { tur: 'degistirilemez' });
});

async function macKur() {
  const k = kur();
  const [s] = await k.bos('sahil', 's1');
  const r = await k.rez.olustur(kisi(A), secim('sahil', 's1', s));
  const ayar = { rakip: 'Mert Can', format: 'dokuz' as const, ilkServis: 0 as const };
  await assert.rejects(k.mac.baslat(kisi(A), r.id, ayar), { tur: 'degistirilemez' }, 'saati gelmeden başlamaz');
  k.saat.simdi = tr(GUN, `${String(s).padStart(2, '0')}:05`);
  await assert.rejects(k.mac.baslat(kisi(B), r.id, ayar), { tur: 'degistirilemez' });
  const id = await k.mac.baslat(kisi(A), r.id, ayar);
  await assert.rejects(k.mac.baslat(kisi(A), r.id, ayar), { tur: 'degistirilemez' }, 'aynı anda tek maç');
  return { ...k, id, r, ayar };
}

test('skoru aynı anda tek kişi girer, yetki verilir ve geri alınır', async () => {
  const { mac, id } = await macKur();
  assert.equal(await mac.mac(B, id), null, 'koda sahip olmayan göremez');
  await assert.rejects(mac.katil({ telefon: B, ad: 'Kaan Er' }, '000000'), { tur: 'gecersiz' });
  const { kod } = (await mac.mac(A, id))!.yonetim!;
  assert.equal(await mac.katil({ telefon: B, ad: 'Kaan Er' }, kod), id);
  await mac.skorYaz(A, id, '', '0');
  await assert.rejects(mac.skorYaz(B, id, '0', '01'), { tur: 'degistirilemez' });
  await assert.rejects(mac.yetkiVer(B, id, 0), { tur: 'degistirilemez' });
  await mac.yetkiVer(A, id, 0);
  await assert.rejects(mac.skorYaz(A, id, '0', '01'), { tur: 'degistirilemez' });
  await mac.skorYaz(B, id, '0', '01');
  await assert.rejects(mac.skorYaz(B, id, '0', '00'), { tur: 'degistirilemez' }, 'eski skorun üstüne yazılamaz');
  await assert.rejects(mac.skorYaz(B, id, '01', '0111'), { tur: 'degistirilemez' });
  const gorunen = (await mac.mac(B, id))!;
  assert.deepEqual([gorunen.sayilar, gorunen.giriyor, gorunen.yonetim, gorunen.girenAd], ['01', true, null, 'Kaan Er']);
  assert.doesNotMatch(JSON.stringify(gorunen), /532123|533765/);
  await mac.yetkiVer(A, id, null);
  await assert.rejects(mac.skorYaz(B, id, '01', '0'), { tur: 'degistirilemez' });
  await mac.skorYaz(A, id, '01', '0');
});

test('biten maçın son sayısı geri alınır; elle bitirilen maç kapanır ve yenisi başlar', async () => {
  const { mac, id, r, ayar } = await macKur();
  let s = '';
  for (let i = 0; i < 36; i++) await mac.skorYaz(A, id, s, (s += '0'));
  await assert.rejects(mac.skorYaz(A, id, s, s + '0'), { tur: 'degistirilemez' });
  await mac.skorYaz(A, id, s, s.slice(0, -1));
  await mac.bitir(A, id);
  await assert.rejects(mac.skorYaz(A, id, s.slice(0, -1), s), { tur: 'degistirilemez' });
  await assert.rejects(mac.bitir(A, id), { tur: 'degistirilemez' });
  const yeni = await mac.baslat(kisi(A), r.id, ayar);
  assert.equal((await mac.rezervasyonMaci(A, r.id))!.id, yeni);
  assert.deepEqual((await mac.maclar(A)).map((m) => m.id), [yeni, id]);
});

test('yanıt süresi yalnızca tesis açıkken işler', async () => {
  const t = { acilis: 8, kapanis: 23, yanitDakika: 30 };
  const son = (gun: string, an: string, saat: number, rezGun = GUN) => sonYanitMs(t, rezGun, saat, tr(gun, an));
  assert.equal(son(GUN, '02:00', 18), tr(GUN, '08:30'), 'gece gelen talep açılıştan sonra işler');
  assert.equal(son('2026-12-25', '22:50', 18), tr(GUN, '08:20'), 'kapanışta kalan süre ertesi güne geçer');
  assert.equal(son('2026-12-25', '22:30', 18), tr('2026-12-25', '23:00'));
  assert.equal(son('2026-12-25', '23:30', 18), tr(GUN, '08:30'));
  assert.equal(son(GUN, '12:00', 18), tr(GUN, '12:30'));
  assert.equal(son(GUN, '02:00', 8), tr(GUN, '08:00'), 'rezervasyonun başlangıcını geçemez');
  assert.equal(son(GUN, '17:45', 18), tr(GUN, '18:00'));
  const geceYarisi = { acilis: 0, kapanis: 24, yanitDakika: 30 };
  assert.equal(sonYanitMs(geceYarisi, GUN, 18, tr('2026-12-25', '23:50')), tr(GUN, '00:20'));
  assert.equal(kalanSure(6.5 * 3_600_000), '6 sa 30 dk');
  assert.equal(kalanSure(1_799_000), '29:59');

  const { rez, panel, saat, tesis, bos } = kur();
  saat.simdi = tr(GUN, '02:00');
  const koru = (await tesis.tesis('koru'))!; // 09:00'da açılır.
  const s = (await bos('koru', 'k1')).find((x) => x > 9)!;
  assert.equal(yanitBilgisi(koru, GUN, s, saat.simdi), 'Tesis şu anda kapalıdır. Yanıt için son zaman: Bugün 09:30.');
  const r = await rez.olustur(kisi(A), secim('koru', 'k1', s));
  saat.simdi = tr(GUN, '09:29');
  await panel.yanitla('koru', r.id, 'onayli');
  assert.equal((await rez.getir(A, r.id))!.kayit, 'onayli');
});

test('kapalıyken gelen ve yetişmeyen talep, tesisin seçimine göre bekler ya da onaylanır', async () => {
  const t = { acilis: 9, kapanis: 22, yanitDakika: 60 };
  const yetismez = (gun: string, an: string, saat: number) => yanitYetismez(t, GUN, saat, tr(gun, an));
  assert.deepEqual([yetismez(GUN, '02:00', 9), yetismez(GUN, '02:00', 10), yetismez('2026-12-25', '21:50', 9)], [true, false, true]);
  assert.equal(yetismez('2026-12-25', '20:00', 9), false, 'önceki akşam yeterli süre varsa onay beklenir');
  assert.equal(yetismez(GUN, '17:45', 18), false, 'tesis açıkken gelen talep her zaman onay bekler');

  const { rez, panel, saat, bos } = kur();
  saat.simdi = tr(GUN, '02:00');
  const kort = (await Promise.all(['k1', 'k2', 'k3'].map(async (k) => ({ k, s: await bos('koru', k) })))).filter((x) => x.s.includes(9));
  assert.ok(kort.length >= 2);
  const r1 = await rez.olustur(kisi(A), secim('koru', kort[0].k, 9));
  assert.deepEqual([r1.kayit, r1.sonYanit], ['bekliyor', tr(GUN, '09:00')]);
  await panel.ayarKaydet('koru', { yetismeyen: 'onayla' });
  const r2 = await rez.olustur(kisi(B), secim('koru', kort[1].k, 9));
  assert.deepEqual([r2.kayit, r2.sonYanit], ['onayli', null]);
  const oglen = kort[1].s.find((x) => x > 9)!;
  assert.equal((await rez.olustur(kisi(B), secim('koru', kort[1].k, oglen))).kayit, 'bekliyor', 'yetişen talep yine onay bekler');
  assert.equal((await rez.getir(A, r1.id))!.kayit, 'bekliyor', 'ayar önceki talebi değiştirmez');
});

test('maç sonucunu yalnızca belirlenen rakip onaylar; onaylanan sonuç değişmez', async () => {
  const { mac, id, saat } = await macKur();
  const C = '5359998877';
  const { kod } = (await mac.mac(A, id))!.yonetim!;
  await mac.katil({ telefon: B, ad: 'Mert Can' }, kod);
  let s = '';
  for (let i = 0; i < 36; i++) await mac.skorYaz(A, id, s, (s += '0'));
  await assert.rejects(mac.sonucYanitla(B, id, s, 'onaylandi'), { tur: 'degistirilemez' }, 'rakip belirtilmeden onaylanamaz');
  await mac.katil({ telefon: C, ad: 'Kaan Er' }, kod); // Maç bittikten sonra da katılınabilir.
  await assert.rejects(mac.rakipBelirle(B, id, 0), { tur: 'degistirilemez' });
  await mac.rakipBelirle(A, id, 0);
  await assert.rejects(mac.sonucYanitla(C, id, s, 'onaylandi'), { tur: 'degistirilemez' });
  await assert.rejects(mac.sonucYanitla(A, id, s, 'onaylandi'), { tur: 'degistirilemez' });
  await mac.sonucYanitla(B, id, s, 'itiraz');
  await assert.rejects(mac.rakipBelirle(A, id, 1), { tur: 'degistirilemez' }, 'yanıttan sonra rakip değişmez');
  // Skor düzeltilince önceki yanıt geçersizleşir, eski sonuç onaylanamaz.
  const eski = s;
  await mac.skorYaz(A, id, s, (s = s.slice(0, -1)));
  assert.equal((await mac.mac(A, id))!.sonuc, undefined);
  await assert.rejects(mac.sonucYanitla(B, id, eski, 'onaylandi'), { tur: 'degistirilemez' });
  await assert.rejects(mac.sonucYanitla(B, id, s, 'onaylandi'), { tur: 'degistirilemez' }, 'devam eden maç onaylanamaz');
  await mac.bitir(A, id);
  await mac.sonucYanitla(B, id, s, 'itiraz');
  await mac.sonucYanitla(B, id, s, 'onaylandi');
  const m = (await mac.mac(A, id))!;
  assert.equal(sonucDurumu(m, saat.simdi), 'onaylandi');
  await assert.rejects(mac.sonucYanitla(B, id, s, 'itiraz'), { tur: 'degistirilemez' });
  assert.equal(sonucDurumu({ ...m, sonuc: undefined }, m.sureSonu + 48 * 3_600_000), 'onaysiz');
  assert.equal(sonucDurumu({ ...m, sayilar: '', sonuc: undefined }, saat.simdi), null);
});

test('48 saat içinde yanıtlanmayan sonuç onaysız kalır, koda artık katılınamaz', async () => {
  const { mac, id, saat } = await macKur();
  const { kod } = (await mac.mac(A, id))!.yonetim!;
  await mac.katil({ telefon: B, ad: 'Mert Can' }, kod);
  await mac.rakipBelirle(A, id, 0);
  await mac.skorYaz(A, id, '', '0');
  await mac.bitir(A, id);
  saat.simdi = (await mac.mac(A, id))!.sureSonu + 48 * 3_600_000;
  await assert.rejects(mac.sonucYanitla(B, id, '0', 'onaylandi'), { tur: 'degistirilemez' });
  await assert.rejects(mac.katil({ telefon: '5359998877', ad: 'Kaan Er' }, kod), { tur: 'gecersiz' });
});

test('izinli günde hiçbir tesiste ders ayrılamaz, mevcut ders korunur', async () => {
  const k = kur();
  const { p, d1 } = await dersKur(k);
  await k.antrenor.izinEkle(KEREM, { bas: GUN, bit: '2026-12-28' });
  for (const g of [GUN, '2026-12-28']) assert.deepEqual(await k.ders.uygunSaatler(A, p.id, g), []);
  assert.ok((await k.ders.uygunSaatler(A, p.id, '2026-12-29')).length > 0);
  await assert.rejects(k.ders.dersAyir(A, p.id, GUN, 15), { tur: 'dolu' });
  assert.equal((await k.rez.getir(A, d1.id))!.kayit, 'onayli');
  assert.deepEqual((await k.panel.antrenorler('cinaralti')).map((a) => a.izinler.length), [1, 0, 0]);
  await assert.rejects(k.antrenor.izinEkle(KEREM, { bas: '2026-12-28', bit: '2026-12-30' }), { tur: 'gecersiz' }, 'çakışan izin');
  await assert.rejects(k.antrenor.izinEkle(KEREM, { bas: '2026-12-24', bit: '2026-12-24' }), { tur: 'gecersiz' }, 'geçmiş tarih');
  await assert.rejects(k.antrenor.izinEkle(A, { bas: '2027-01-05', bit: '2027-01-05' }), { tur: 'degistirilemez' });
  await k.antrenor.izinKaldir(KEREM, GUN);
  assert.ok((await k.ders.uygunSaatler(A, p.id, GUN)).length > 0);
  await k.antrenor.izinEkle(KEREM, { bas: GUN, bit: GUN });
  k.saat.simdi = tr('2026-12-27', '09:00');
  assert.deepEqual(await k.antrenor.izinler(KEREM), [], 'geçen izin listelenmez');
});

/** Verilen kortta ilk n saatlik boş aralığın başı. */
const aralik = (bos: number[], n: number, uygun: (x: number) => boolean = () => true) => bos.find((x) => uygun(x) && Array.from({ length: n }, (_, i) => x + i).every((y) => bos.includes(y)))!;

test('tek istekte art arda 3 saate kadar kiralanır, tüm saatler dolar ve birlikte açılır', async () => {
  const { rez, panel, bos, tesis } = kur();
  const t = (await tesis.tesis('sahil'))!;
  const kort = t.kortlar.find((k) => k.id === 's1')!;
  await panel.ayarKaydet('sahil', { acilis: 6, kapanis: 24 });
  const once = await bos('sahil', kort.id);
  const x = aralik(once, 3);
  assert.ok(x !== undefined);
  for (const sure of [0, 4, 1.5]) await assert.rejects(rez.olustur(kisi(A), { ...secim('sahil', kort.id, x), sure }), { tur: 'dolu' });
  const r = await rez.olustur(kisi(A), { ...secim('sahil', kort.id, x), sure: 3 });
  assert.equal(r.tutar, [x, x + 1, x + 2].reduce((n, y) => n + (y >= t.aksam ? kort.aksamFiyat : kort.gunduzFiyat), 0));
  const sonra = await bos('sahil', kort.id);
  assert.deepEqual(once.filter((y) => !sonra.includes(y)), [x, x + 1, x + 2]);
  assert.equal((await panel.takvim('sahil', GUN)).filter((k) => k.id === r.id).length, 3);
  await assert.rejects(rez.olustur(kisi(B), secim('sahil', kort.id, x + 2)), { tur: 'dolu' });
  assert.equal(durumu(r, basi(x + 3) - 1), 'onayli');
  assert.equal(durumu(r, basi(x + 3)), 'tamamlandi');
  await rez.iptal(A, r.id);
  assert.deepEqual(await bos('sahil', kort.id), once);
});

test('saatlerden biri onay gerektiriyorsa istek tek talep olarak onaya gider', async () => {
  const { rez, panel, bos, tesis } = kur();
  await panel.ayarKaydet('sahil', { onay: 'karisik', acilis: 6, kapanis: 24 });
  const x = aralik(await bos('sahil', 's1'), 2);
  await panel.ayarKaydet('sahil', { aksam: x + 1 });
  const t = (await tesis.tesis('sahil'))!;
  const k = t.kortlar.find((y) => y.id === 's1')!;
  const r = await rez.olustur(kisi(A), { ...secim('sahil', 's1', x), sure: 2 });
  assert.deepEqual([r.kayit, r.tutar], ['bekliyor', k.gunduzFiyat + k.aksamFiyat]);
  assert.equal((await panel.talepler('sahil')).length, 1);
  await panel.yanitla('sahil', r.id, 'onayli');
  assert.equal((await panel.takvim('sahil', GUN)).filter((y) => y.id === r.id && y.durum === 'onayli').length, 2);
});

test('kapatma çok saatli rezervasyonu bütün olarak taşır; başlamışsa yalnızca kısaltır', async () => {
  const { rez, panel, bos, saat } = kur();
  const [c1, c2] = [await bos('cinaralti', 'c1'), await bos('cinaralti', 'c2')];
  const x = aralik(c1, 2);
  const r = await panel.kaydet(kisi(A), { ...secim('cinaralti', 'c1', x), sure: 2 });
  const istek = { tesisId: 'cinaralti', gun: GUN, bas: x + 1, bit: x + 2, kortIdler: ['c1', 'c3', 'c4', 'c5'], neden: 'bakim' as const };
  const [p] = await panel.kapatmaPlani(istek);
  assert.deepEqual([p.id, p.kisalir, p.yeniKort?.id ?? null], [r.id, false, c2.includes(x) && c2.includes(x + 1) ? 'c2' : null]);
  saat.simdi = basi(x) + 60_000;
  const plan = await panel.kapatmaPlani(istek);
  assert.deepEqual([plan[0].kisalir, plan[0].yeniKort], [true, null]);
  await panel.kapat(istek, plan);
  const son = (await rez.getir(A, r.id))!;
  assert.deepEqual([son.kayit, son.sure, son.tutar, son.kisaltma?.eskiBitis], ['onayli', 1, r.ucretler![0], x + 2]);
});

test('maç süresi kiralanan son saatin bitişine kadar sürer', async () => {
  const { panel, bos, mac, saat } = kur();
  const x = aralik(await bos('cinaralti', 'c1'), 2);
  const r = await panel.kaydet(kisi(A), { ...secim('cinaralti', 'c1', x), sure: 2 });
  saat.simdi = basi(x + 1) + 60_000;
  const id = await mac.baslat(kisi(A), r.id, { rakip: 'Mert Can', format: 'dokuz', ilkServis: 0 });
  assert.equal((await mac.mac(A, id))!.sureSonu, basi(x + 2));
});

test('saat seçimi uzar, uçtan kısalır, 3 saati aşınca yeniden başlar', () => {
  const adim = (...l: number[]) => l.reduce<ReturnType<typeof saatSec>>((s, x) => saatSec(s, x), null);
  assert.deepEqual(adim(19, 20, 21), { saat: 19, sure: 3 });
  assert.deepEqual(adim(20, 19), { saat: 19, sure: 2 });
  assert.deepEqual(adim(19, 20, 21, 22), { saat: 22, sure: 1 });
  assert.deepEqual(adim(19, 20, 21, 19), { saat: 20, sure: 2 });
  assert.deepEqual(adim(19, 20, 21, 21), { saat: 19, sure: 2 });
  assert.deepEqual(adim(19, 20, 21, 20), { saat: 20, sure: 1 });
  assert.deepEqual(adim(19, 21), { saat: 21, sure: 1 });
  assert.equal(adim(19, 19), null);
});

test('günlük sınırı tesis belirler; iptal edilen saatler ve başka gün sayılmaz', async () => {
  const { rez, panel, bos } = kur();
  await panel.ayarKaydet('sahil', { acikSinir: 10, acilis: 6, kapanis: 24 });
  const x = aralik(await bos('sahil', 's1'), 2);
  const r = await rez.olustur(kisi(A), { ...secim('sahil', 's1', x), sure: 2 });
  const y = aralik(await bos('sahil', 's2'), 2);
  await assert.rejects(rez.olustur(kisi(A), { ...secim('sahil', 's2', y), sure: 2 }), { tur: 'sinir' }, '3 saat varsayılan sınırdır');
  await rez.olustur(kisi(B), { ...secim('sahil', 's2', y), sure: 2 });
  await rez.iptal(A, r.id);
  await panel.ayarKaydet('sahil', { gunlukSinir: 2 });
  await rez.olustur(kisi(A), { ...secim('sahil', 's1', x), sure: 2 });
  const [z] = await bos('sahil', 's1');
  await assert.rejects(rez.olustur(kisi(A), secim('sahil', 's1', z)), { tur: 'sinir' });
  await panel.kaydet(kisi(A), secim('sahil', 's1', z)); // Tesisin kendi kaydı sınıra takılmaz.
  await panel.ayarKaydet('sahil', { gunlukSinir: 24 });
  await rez.olustur(kisi(A), secim('sahil', 's1', (await bos('sahil', 's1'))[0]));
});

test('en az süreyi tesis belirler; kısa boşluklar kiralanabilir görünmez', async () => {
  const { rez, panel, bos } = kur();
  await panel.ayarKaydet('sahil', { enAzSure: 2, acilis: 6, kapanis: 24 });
  const x = aralik(await bos('sahil', 's1'), 2);
  await assert.rejects(rez.olustur(kisi(A), secim('sahil', 's1', x)), { tur: 'gecersiz' });
  await rez.olustur(kisi(A), { ...secim('sahil', 's1', x), sure: 2 });
  await panel.kaydet(kisi(B), secim('sahil', 's1', (await bos('sahil', 's1'))[0]));
  await assert.rejects(panel.ayarKaydet('sahil', { enAzSure: 3, gunlukSinir: 2 }), { tur: 'gecersiz' });
  await assert.rejects(panel.ayarKaydet('sahil', { enAzSure: 4, gunlukSinir: 6 }), { tur: 'gecersiz' });
  assert.deepEqual(kiralanabilir([9, 11, 12, 14, 15, 16], 2), [11, 12, 14, 15, 16]);
  assert.deepEqual(kiralanabilir([9, 11, 12, 14, 15, 16], 3), [14, 15, 16]);
});

test('davetli kodla katılır, yalnızca gerekli bilgiyi görür ve rezervasyonu iptal edemez', async () => {
  const { rez, panel, bos, davet } = kur();
  const r = await rez.olustur(kisi(A), secim('koru', 'k1', (await bos('koru', 'k1'))[0]));
  assert.deepEqual(await davet.durum(A, r.id), { kod: null, oyuncular: [] });
  assert.equal(await davet.durum(B, r.id), null);
  await assert.rejects(davet.olustur(B, r.id), { tur: 'degistirilemez' });
  const kod = await davet.olustur(A, r.id);
  assert.equal(await davet.olustur(A, r.id), kod);
  const on = await davet.bul(kod);
  assert.deepEqual([on.ad, on.girisKodu], ['Ayşe Yılmaz', null]);
  await assert.rejects(davet.bul('999999'), { tur: 'gecersiz' });
  await assert.rejects(davet.kabulEt(kisi(A), kod), { tur: 'degistirilemez' });
  assert.equal(await davet.getir(B, r.id), null);
  for (let i = 0; i < 2; i++) assert.equal(await davet.kabulEt({ telefon: B, ad: 'Mert Can' }, kod), r.id);
  assert.deepEqual((await davet.durum(A, r.id))!.oyuncular, [{ no: 1, ad: 'Mert Can' }]);
  assert.equal((await davet.getir(B, r.id))!.girisKodu, null, 'onaylanmadan giriş kodu görünmez');
  await panel.yanitla('koru', r.id, 'onayli');
  const g = (await davet.listele(B))[0];
  assert.equal(g.girisKodu, r.kod);
  for (const gizli of ['telefon', 'tutar', 'ucretler', 'kod']) assert.ok(!(gizli in g), gizli);
  assert.ok(!JSON.stringify(g).includes(A));
  assert.deepEqual(await rez.listele(B), []);
  await assert.rejects(rez.iptal(B, r.id), { tur: 'degistirilemez' });
  await rez.iptal(A, r.id);
  assert.deepEqual([(await davet.getir(B, r.id))!.kayit, (await davet.getir(B, r.id))!.girisKodu], ['iptal', null]);
  await assert.rejects(davet.bul(kod), { tur: 'gecersiz' });
  await assert.rejects(davet.ayril(B, r.id), { tur: 'degistirilemez' });
});

test('en fazla üç oyuncu davet edilir; çıkarılan oyuncu eski kodla dönemez, ayrılan dönebilir', async () => {
  const { rez, bos, davet } = kur();
  const r = await rez.olustur(kisi(A), secim('sahil', 's1', (await bos('sahil', 's1'))[0]));
  const kod = await davet.olustur(A, r.id);
  const [c, e, f] = ['5350000001', '5350000002', '5350000003'].map((telefon, i) => ({ telefon, ad: `Oyuncu ${i}` }));
  await davet.kabulEt({ telefon: B, ad: 'Mert Can' }, kod);
  await davet.kabulEt(c, kod);
  await davet.kabulEt(e, kod);
  await assert.rejects(davet.kabulEt(f, kod), { tur: 'sinir' });
  await davet.ayril(c.telefon, r.id);
  await davet.kabulEt(c, kod);
  await assert.rejects(davet.cikar(B, r.id, 1), { tur: 'degistirilemez' });
  await davet.cikar(A, r.id, 1);
  await assert.rejects(davet.kabulEt({ telefon: B, ad: 'Mert Can' }, kod), { tur: 'gecersiz' });
  assert.equal(await davet.getir(B, r.id), null);
  assert.deepEqual((await davet.durum(A, r.id))!.oyuncular.map((o) => o.ad).sort(), ['Oyuncu 0', 'Oyuncu 1']);
  assert.notEqual((await davet.durum(A, r.id))!.kod, kod);
});

test('özel derse oyuncu davet edilemez', async () => {
  const k = kur();
  const { d1 } = await dersKur(k);
  assert.equal(await k.davet.durum(A, d1.id), null);
  await assert.rejects(k.davet.olustur(A, d1.id), { tur: 'degistirilemez' });
});

const KE = { telefon: '5550000011', ad: 'Kerem Aslan' };
const EC = { telefon: '5550000099', ad: 'Ece Duman' };
async function siraliKur() {
  const k = kur();
  const [s] = await k.bos('sahil', 's1');
  const r = await k.rez.olustur(kisi(A), secim('sahil', 's1', s));
  const kod = await k.davet.olustur(A, r.id);
  await k.davet.kabulEt(KE, kod);
  const ayar = { yontem: 'herkes' as const, format: 'kisa' as const, oyuncular: [1, 2] };
  await assert.rejects(k.mac.siraliKaydet(A, r.id, ayar), { tur: 'gecersiz' }, 'iki kişiyle sıralama olmaz');
  await k.davet.kabulEt(EC, kod);
  await assert.rejects(k.mac.siraliKaydet(KE.telefon, r.id, ayar), { tur: 'degistirilemez' });
  await k.mac.siraliKaydet(A, r.id, ayar);
  assert.deepEqual((await k.mac.sirali(A, r.id))!.siradaki, { taraflar: ['Ayşe Yılmaz', 'Kerem Aslan'], bekleyenler: ['Ece Duman'], girenAd: 'Ece Duman' });
  await assert.rejects(k.mac.siradakiniBaslat(A, r.id, ['Ayşe Yılmaz', 'Kerem Aslan'], 0), { tur: 'degistirilemez' }, 'saati gelmeden başlamaz');
  k.saat.simdi = tr(GUN, `${String(s).padStart(2, '0')}:05`);
  /** Sıradaki maçı başlatır ve skoru giren kişiyle oynatır. */
  const oyna = async (baslatan: string, giren: string, taraf: '0' | '1', oyun = 4) => {
    const x = (await k.mac.sirali(baslatan, r.id))!;
    const id = await k.mac.siradakiniBaslat(baslatan, r.id, x.siradaki!.taraflar, 0);
    let p = '';
    for (let i = 0; i < oyun * 4; i++) await k.mac.skorYaz(giren, id, p, (p += taraf));
    return { id, p };
  };
  return { ...k, r, ayar, oyna };
}

test('sıralı maçta bekleyen skoru girer, kaybeden onaylar, davetliler kod girmeden izler', async () => {
  const { mac, r, oyna } = await siraliKur();
  const { id, p } = await oyna(KE.telefon, EC.telefon, '0');
  const m = (await mac.mac(KE.telefon, id))!;
  assert.deepEqual([m.oyuncular, m.rakibi, m.giriyor, m.sirali, m.onaylayanAd], [['Ayşe Yılmaz', 'Kerem Aslan'], true, false, r.id, 'Kerem Aslan']);
  await assert.rejects(mac.sonucYanitla(A, id, p, 'onaylandi'), { tur: 'degistirilemez' });
  assert.deepEqual((await mac.sirali(A, r.id))!.tablo.map((x) => [x.ad, x.galibiyet]), [['Ayşe Yılmaz', 1], ['Ece Duman', 0], ['Kerem Aslan', 0]]);
  await mac.sonucYanitla(KE.telefon, id, p, 'itiraz');
  assert.ok((await mac.sirali(A, r.id))!.tablo.every((x) => x.oynanan === 0), 'itiraz edilen sonuç tabloya girmez');
  await mac.sonucYanitla(KE.telefon, id, p, 'onaylandi');
  const x = (await mac.sirali(EC.telefon, r.id))!;
  assert.deepEqual([x.siradaki!.taraflar, x.siradaki!.girenAd, x.tablo[0].oynanan], [['Kerem Aslan', 'Ece Duman'], 'Ayşe Yılmaz', 1]);
  assert.doesNotMatch(JSON.stringify(x), /532123|55500000/);
  assert.equal(await mac.sirali(B, r.id), null);
});

test('rezervasyon sahibinin oynamadığı maç da kaydedilir; sonraki maç başlayınca önceki sonuç değişmez', async () => {
  const { mac, r, oyna } = await siraliKur();
  const ilk = await oyna(A, EC.telefon, '0');
  await assert.rejects(mac.siradakiniBaslat(A, r.id, ['Ayşe Yılmaz', 'Kerem Aslan'], 0), { tur: 'degistirilemez' }, 'eski eşleşme başlatılamaz');
  const ikinci = await oyna(EC.telefon, A, '1');
  await assert.rejects(mac.skorYaz(EC.telefon, ilk.id, ilk.p, ilk.p.slice(0, -1)), { tur: 'degistirilemez' });
  const m = (await mac.mac(KE.telefon, ikinci.id))!;
  assert.deepEqual([m.oyuncular, m.rakibi], [['Kerem Aslan', 'Ece Duman'], true]);
  assert.deepEqual((await mac.sirali(A, r.id))!.siradaki!.taraflar, ['Ece Duman', 'Ayşe Yılmaz']);
});

test('sıralı maçı skoru giren de bitirebilir; ayrılan oyuncu sıraya girmez, tabloda kalır', async () => {
  const { mac, davet, r, oyna, ayar } = await siraliKur();
  const { id } = await oyna(A, EC.telefon, '1', 2);
  await assert.rejects(mac.bitir(KE.telefon, id), { tur: 'degistirilemez' });
  await mac.bitir(EC.telefon, id);
  assert.equal((await mac.mac(A, id))!.rakibi, true, 'geride kalan onaylar');
  await davet.ayril(KE.telefon, r.id);
  const x = (await mac.sirali(A, r.id))!;
  assert.deepEqual([x.siradaki!.taraflar, x.tablo[0]], [['Ayşe Yılmaz', 'Ece Duman'], { ad: 'Kerem Aslan', oynanan: 1, galibiyet: 1, oyunFarki: 2 }]);
  assert.equal(await mac.sirali(KE.telefon, r.id), null);
  await assert.rejects(mac.siraliKaydet(A, r.id, ayar), { tur: 'gecersiz' });
  const bos = await mac.siradakiniBaslat(A, r.id, x.siradaki!.taraflar, 0);
  await mac.bitir(A, bos);
  assert.equal((await mac.sirali(A, r.id))!.maclar.length, 1, 'sayı girilmeyen maç oynanmamış sayılır');
});
