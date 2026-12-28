import assert from 'node:assert/strict';
import { test } from 'node:test';

import { EN_COK_ANI, aniSayisi, sureYazisi } from '../src/ani/kurallar';
import { SERBEST_MS, UNUTULAN_MS, macDurumu, macSaati, sonucDurumu } from '../src/mac/kurallar';
import { ornekRezervasyon, type OrnekRezervasyonlar } from '../src/rezervasyon/ornekServis';
import { ornekServis } from '../src/tesis/ornekServis';
import type { TesisServisi } from '../src/tesis/tipler';

const AYSE = { telefon: '5321234567', ad: 'Ayşe Yılmaz' };
const MERT = { telefon: '5337654321', ad: 'Mert Can' };
const DENIZ = { telefon: '5441112233', ad: 'Deniz Korkmaz' };
const SAAT = 3_600_000;
const FOTO = (dosya: string) => ({ tur: 'foto' as const, dosya });

function kur() {
  const kayit = new Map<string, string>();
  const saat = { simdi: Date.parse('2026-12-25T13:40:00+03:00') };
  const silinen: string[] = [];
  const depo = { oku: async (a: string) => kayit.get(a) ?? null, yaz: async (a: string, d: string) => void kayit.set(a, d) };
  const s: OrnekRezervasyonlar = ornekRezervasyon(depo, () => tesis, () => saat.simdi, () => 0.0719, undefined, (d) => silinen.push(d));
  const tesis: TesisServisi = ornekServis(() => saat.simdi, 0, (t, g) => s.doluSaatler(t, g), (t) => s.ayar(t), s.eklenenTesisler);
  return { saat, s, silinen, kayit };
}
const ayar = { rakip: 'mert  can ', format: 'kisa' as const, ilkServis: 0 as const, yer: '' };
const kodu = async (s: OrnekRezervasyonlar, id: string) => (await s.mac.mac(AYSE.telefon, id))!.yonetim!.kod;

test('rezervasyonsuz maç başlar, kodla katılan rakip kendiliğinden belirlenir ve sonucu onaylar', async () => {
  const { s, saat } = kur();
  await assert.rejects(s.mac.serbestBaslat(AYSE, { ...ayar, rakip: ' ' }), { tur: 'gecersiz' });
  await assert.rejects(s.mac.serbestBaslat(AYSE, { ...ayar, yer: 'x'.repeat(41) }), { tur: 'gecersiz' });
  const id = await s.mac.serbestBaslat(AYSE, { ...ayar, yer: ' Mahalle  kortu ' });
  await assert.rejects(s.mac.serbestBaslat(AYSE, ayar), { tur: 'degistirilemez' }, 'aynı anda tek maç');
  const m = (await s.mac.mac(AYSE.telefon, id))!;
  assert.deepEqual(m.yer, { tesisAd: 'Mahalle kortu', kortAd: '', gun: '2026-12-25', saat: 13 });
  assert.equal(m.basladi, saat.simdi);
  assert.equal(macSaati(m), '13:40', 'başlatıldığı an gösterilir');
  assert.equal(macSaati({ yer: m.yer }), '13:00', 'rezervasyonda kortun saati gösterilir');
  await s.mac.yayinla(AYSE.telefon, id, true);
  assert.equal((await s.yayin.liste()).maclar.find((x) => x.id === id)?.saat, '13:40');
  assert.equal(m.rakipBelirli, false);
  assert.equal(await s.mac.mac(MERT.telefon, id), null);
  await s.mac.katil(DENIZ, m.yonetim!.kod);
  assert.equal((await s.mac.mac(AYSE.telefon, id))!.rakipBelirli, false, 'adı farklı olan rakip sayılmaz');
  await s.mac.katil(MERT, m.yonetim!.kod);
  assert.equal((await s.mac.mac(MERT.telefon, id))!.rakibi, true);
  let sayilar = '';
  for (const c of '0'.repeat(16)) { await s.mac.skorYaz(AYSE.telefon, id, sayilar, sayilar + c); sayilar += c; }
  assert.equal(sonucDurumu((await s.mac.mac(AYSE.telefon, id))!, saat.simdi), 'bekliyor');
  await s.mac.sonucYanitla(MERT.telefon, id, sayilar, 'onaylandi');
  assert.equal(sonucDurumu((await s.mac.mac(AYSE.telefon, id))!, saat.simdi), 'onaylandi');
  assert.equal((await s.rakip.paylasilabilirMaclar(AYSE.telefon)).find((x) => x.id === id)?.tesisAd, 'Mahalle kortu');
  const ikinci = await s.mac.serbestBaslat(AYSE, ayar);
  assert.equal((await s.mac.mac(AYSE.telefon, ikinci))!.yer.tesisAd, 'Yer belirtilmedi');
});

test('unutulan rezervasyonsuz maç kapanır; süren maç varken eski maç yeniden açılmaz', async () => {
  const { s, saat } = kur();
  const id = await s.mac.serbestBaslat(AYSE, ayar);
  await s.mac.skorYaz(AYSE.telefon, id, '', '0');
  await s.mac.bitir(AYSE.telefon, id);
  const ikinci = await s.mac.serbestBaslat(AYSE, ayar);
  await assert.rejects(s.mac.yenidenAc(AYSE.telefon, id), { tur: 'degistirilemez' });
  const m = (await s.mac.mac(AYSE.telefon, ikinci))!;
  assert.equal(macDurumu(m, saat.simdi + SERBEST_MS + UNUTULAN_MS - 1), 'devam');
  assert.equal(macDurumu(m, saat.simdi + SERBEST_MS + UNUTULAN_MS), 'bitirildi');
});

test('anıları oyuncular birlikte, katılan izleyici yalnızca kendi çektiklerini görür', async () => {
  const { s, saat, silinen } = kur();
  const id = await s.mac.serbestBaslat(AYSE, ayar);
  await assert.rejects(s.ani.ekle(DENIZ, id, FOTO('d.jpg')), { tur: 'degistirilemez' }, 'katılmadan çekim eklenmez');
  assert.equal(await s.ani.mac(DENIZ.telefon, id), null);
  await s.mac.katil(MERT, await kodu(s, id));
  await s.mac.katil(DENIZ, await kodu(s, id));
  const a = await s.ani.ekle(AYSE, id, FOTO('a.jpg'));
  saat.simdi += 1000;
  const d = await s.ani.ekle(DENIZ, id, { tur: 'video', dosya: 'd.mp4', sure: 31.4 });
  assert.deepEqual((await s.ani.mac(MERT.telefon, id))!.anilar.map((x) => [x.dosya, x.sure, x.cekenAd]), [['a.jpg', undefined, 'Ayşe Yılmaz'], ['d.mp4', 30, 'Deniz Korkmaz']]);
  const izleyici = (await s.ani.mac(DENIZ.telefon, id))!;
  assert.deepEqual([izleyici.oyuncu, izleyici.kalan, izleyici.anilar.map((x) => x.id)], [false, EN_COK_ANI - 2, [d]]);
  assert.ok(!JSON.stringify(await s.ani.liste(MERT.telefon)).includes('53'), 'numara gösterilmez');
  await assert.rejects(s.ani.sil(DENIZ.telefon, a), { tur: 'degistirilemez' });
  await s.ani.sil(MERT.telefon, d);
  assert.deepEqual(silinen, ['d.mp4']);
  assert.equal((await s.ani.liste(DENIZ.telefon)).length, 0);
  assert.equal((await s.ani.liste(MERT.telefon))[0].macId, id);
});

test('çekim sayısı ve süresi sınırlıdır; hesap silinince kişinin çekimleri de silinir', async () => {
  const { s, saat, silinen } = kur();
  const id = await s.mac.serbestBaslat(AYSE, ayar);
  await s.mac.katil(MERT, await kodu(s, id));
  await s.ani.ekle(AYSE, id, FOTO('ayse.jpg'));
  for (let i = 1; i < EN_COK_ANI; i++) await s.ani.ekle(MERT, id, FOTO(`${i}.jpg`));
  await assert.rejects(s.ani.ekle(MERT, id, FOTO('fazla.jpg')), { tur: 'sinir' });
  await s.mac.bitir(AYSE.telefon, id);
  const ilk = (await s.ani.mac(MERT.telefon, id))!.anilar[1].id;
  await s.ani.sil(MERT.telefon, ilk);
  await s.ani.ekle(MERT, id, FOTO('sonra.jpg'));
  saat.simdi += 6 * SAAT;
  await s.ani.sil(MERT.telefon, (await s.ani.mac(MERT.telefon, id))!.anilar[1].id);
  assert.equal((await s.ani.mac(MERT.telefon, id))!.kalan, 0);
  await assert.rejects(s.ani.ekle(MERT, id, FOTO('gec.jpg')), { tur: 'degistirilemez' });
  await s.hesap.sil(AYSE.telefon);
  assert.ok(silinen.includes('ayse.jpg'));
  assert.ok((await s.ani.mac(MERT.telefon, id))!.anilar.every((x) => x.dosya !== 'ayse.jpg'));
});

test('kort rezervasyonundaki davetli, maça katılınca bütün anıları görür', async () => {
  const { s, saat } = kur();
  const secim = { tesisId: 'sahil', kortId: 's1', gun: '2026-12-26', saat: 12 };
  const kort = (await s.doluSaatler('sahil', '2026-12-26')).s1 ?? [];
  assert.ok(!kort.includes(12));
  const r = await s.oyuncu.olustur(AYSE, secim).catch(() => null) ?? await s.oyuncu.olustur(AYSE, { ...secim, saat: 13 });
  await s.davet.kabulEt(DENIZ, await s.davet.olustur(AYSE.telefon, r.id));
  saat.simdi = Date.parse(`2026-12-26T${r.saat}:10:00+03:00`);
  const id = await s.mac.baslat(AYSE, r.id, { rakip: 'Mert Can', format: 'kisa', ilkServis: 0 });
  await s.ani.ekle(AYSE, id, FOTO('a.jpg'));
  assert.equal(await s.ani.mac(DENIZ.telefon, id), null);
  await s.mac.katil(DENIZ, await kodu(s, id));
  assert.equal((await s.ani.mac(DENIZ.telefon, id))!.anilar.length, 1);
});

test('çekim sayısı ve video süresi yazılır', () => {
  assert.equal(aniSayisi([{ tur: 'foto' }, { tur: 'foto' }, { tur: 'video' }]), '2 fotoğraf, 1 video');
  assert.equal(aniSayisi([{ tur: 'video' }]), '1 video');
  assert.deepEqual([sureYazisi(0), sureYazisi(7.6), sureYazisi(75)], ['0:00', '0:08', '1:15']);
});

test('katılan kişi rakip seçilince kayıtlı adıyla, yalnızca kendi izniyle yayınlanır; seçim kaldırılınca yazılan ad geri gelir', async () => {
  const { s } = kur();
  const id = await s.mac.serbestBaslat(AYSE, { ...ayar, rakip: 'Deniz K' });
  const adlar = async () => (await s.yayin.liste()).maclar.find((x) => x.id === id)?.oyuncular;
  const rakip = async () => (await s.mac.mac(AYSE.telefon, id))!.oyuncular[1];
  await s.mac.yayinla(AYSE.telefon, id, true);
  await s.mac.katil(DENIZ, await kodu(s, id));
  assert.equal(await rakip(), 'Deniz K', 'seçilmeden ad değişmez');
  await s.mac.rakipBelirle(AYSE.telefon, id, 0);
  assert.equal(await rakip(), 'Deniz Korkmaz');
  assert.deepEqual(await adlar(), ['Ayşe Y.', 'Rakip oyuncu'], 'rakip izin vermeden adı yazılmaz');
  await s.mac.yayinla(DENIZ.telefon, id, true);
  assert.deepEqual(await adlar(), ['Ayşe Y.', 'Deniz K.']);
  await s.mac.rakipBelirle(AYSE.telefon, id, null);
  assert.equal(await rakip(), 'Deniz K');
  assert.deepEqual(await adlar(), ['Ayşe Y.', 'Rakip oyuncu']);
  await s.mac.bitir(AYSE.telefon, id);
  const cift = await s.mac.serbestBaslat(AYSE, { ...ayar, rakip: 'Deniz ve Ece' });
  await s.mac.katil(DENIZ, await kodu(s, cift));
  await s.mac.rakipBelirle(AYSE.telefon, cift, 0);
  assert.equal((await s.mac.mac(AYSE.telefon, cift))!.oyuncular[1], 'Deniz ve Ece', 'çift adı korunur');
});
