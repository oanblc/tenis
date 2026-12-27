import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { ProfilBilgisi } from '../src/rakip/kurallar';
import { baslangicMs } from '../src/rezervasyon/kurallar';
import { ornekRezervasyon, type OrnekRezervasyonlar } from '../src/rezervasyon/ornekServis';
import { sikayetHatasi, type SikayetIstegi } from '../src/sikayet/kurallar';
import { ornekServis } from '../src/tesis/ornekServis';
import { bosSaatler, saatUcretleri, topla } from '../src/tesis/saat';
import type { TesisServisi } from '../src/tesis/tipler';
import { YONETICI } from '../src/yonetim/ornekServis';

const [AYSE, MERT, DENIZ] = ['5321234567', '5337654321', '5441112233'].map((telefon, i) => ({ telefon, ad: ['Ayşe Yılmaz', 'Mert Can', 'Deniz Korkmaz'][i] }));
const GUN = '2026-12-28';
const BILGI: ProfilBilgisi = { seviye: 3, semtler: ['Ataşehir'], vakitler: ['ici-aksam'], tanitim: 'Merhaba', gorunur: true };
const ISTEK: SikayetIstegi = { neden: 'davranis', aciklama: 'Hakaret içeren sözler söyledi.', engelle: false };
const Y = YONETICI.telefon;

async function kur() {
  const kayit = new Map<string, string>();
  const saat = { simdi: Date.parse('2026-12-26T13:00:00+03:00') };
  const depo = { oku: async (a: string) => kayit.get(a) ?? null, yaz: async (a: string, d: string) => void kayit.set(a, d) };
  const s: OrnekRezervasyonlar = ornekRezervasyon(depo, () => tesis, () => saat.simdi, () => 0.0719);
  const tesis: TesisServisi = ornekServis(() => saat.simdi, 0, (t, g) => s.doluSaatler(t, g), (t) => s.ayar(t), s.eklenenTesisler);
  for (const k of [AYSE, MERT, DENIZ]) await s.rakip.profilKaydet(k, BILGI);
  const no = async (k: typeof AYSE) => (await s.rakip.profil(k.telefon))!.no;
  const kodlar = async (k: typeof AYSE) => (await s.bildirim.liste(`o_${k.telefon}`)).map((b) => b.kod);
  const teklif = async (g: typeof AYSE, a: typeof AYSE, mesaj = '') => {
    const t = (await tesis.tesis('sahil'))!;
    const kort = t.kortlar[0];
    const x = bosSaatler(t, kort.id, GUN, await tesis.doluSaatler('sahil', GUN), saat.simdi)[0];
    return s.rakip.teklifEt(g, { rakipNo: await no(a), secim: { tesisId: 'sahil', kortId: kort.id, gun: GUN, saat: x, sure: 1, tutar: topla(saatUcretleri(t, kort, x, 1)) }, paylasim: 'ortak', mesaj });
  };
  const sikayetEt = async (k: typeof AYSE, edilen: typeof AYSE, istek: Partial<SikayetIstegi> = {}) => {
    await s.sikayet.oyuncu.gonder(k.telefon, await no(edilen), { ...ISTEK, ...istek });
    return (await s.sikayet.panel.listele(Y)).reduce((a, b) => (Number(a.id) > Number(b.id) ? a : b)).id;
  };
  return { s, saat, no, kodlar, teklif, sikayetEt };
}

test('şikâyet yalnızca yönetime bildirilir; aynı oyuncu için ikinci açık şikâyet gönderilemez', async () => {
  const { s, no, kodlar, sikayetEt } = await kur();
  const id = await sikayetEt(AYSE, MERT);
  assert.deepEqual((await s.bildirim.liste('y')).map((b) => [b.kod, b.yol]), [['sikayetGeldi', `/yonetim/sikayet/${id}`]]);
  assert.deepEqual(await kodlar(MERT), []);
  const hedef = (await s.sikayet.oyuncu.hedef(AYSE.telefon, await no(MERT)))!;
  assert.deepEqual(hedef, { ad: 'Mert C.', bekleyen: true, macVar: false, engelli: false });
  await assert.rejects(sikayetEt(AYSE, MERT), { tur: 'degistirilemez' });
  assert.equal(await s.sikayet.oyuncu.hedef(AYSE.telefon, await no(AYSE)), null, 'kişi kendisini şikâyet edemez');
  const d = (await s.sikayet.panel.getir(Y, id))!;
  assert.deepEqual([d.sikayetci, d.edilen, d.tanitim, d.profil, d.sonMac], ['Ayşe Yılmaz', 'Mert Can', 'Merhaba', 'acik', null]);
  assert.doesNotMatch(JSON.stringify(d), /532123|533765/);
});

test('inceleme ekranı yalnızca platform yöneticisine açıktır', async () => {
  const { s, sikayetEt } = await kur();
  const id = await sikayetEt(AYSE, MERT);
  for (const k of [AYSE, MERT]) {
    await assert.rejects(s.sikayet.panel.listele(k.telefon), { tur: 'degistirilemez' });
    await assert.rejects(s.sikayet.panel.getir(k.telefon, id), { tur: 'degistirilemez' });
    await assert.rejects(s.sikayet.panel.sonuclandir(k.telefon, id, 'gecersiz', ''), { tur: 'degistirilemez' });
    await assert.rejects(s.sikayet.panel.profilAc(k.telefon, id), { tur: 'degistirilemez' });
  }
});

test('"Maça gelmedi" nedeni, saati geçmiş kesinleşmiş bir maç gerektirir', async () => {
  const { s, saat, no, teklif, sikayetEt } = await kur();
  await assert.rejects(sikayetEt(AYSE, MERT, { neden: 'gelmedi' }), { tur: 'gecersiz' });
  const t = await teklif(MERT, AYSE, 'Kısa bir not');
  await s.rakip.yanitla(AYSE.telefon, t, 'kabul');
  await assert.rejects(sikayetEt(AYSE, MERT, { neden: 'gelmedi' }), { tur: 'gecersiz' });
  const [r] = await s.oyuncu.listele(MERT.telefon);
  saat.simdi = baslangicMs(r.gun, r.saat);
  assert.ok((await s.sikayet.oyuncu.hedef(AYSE.telefon, await no(MERT)))!.macVar);
  const id = await sikayetEt(AYSE, MERT, { neden: 'gelmedi', aciklama: '' });
  const d = (await s.sikayet.panel.getir(Y, id))!;
  assert.deepEqual([d.sonMac, d.notlar], [{ tesisAd: r.tesisAd, gun: r.gun, saat: r.saat }, ['Kısa bir not']]);
  assert.match(sikayetHatasi({ neden: 'diger', aciklama: 'kısa' })!, /en az/);
});

test('davet koduyla katılan ve gelmeyen oyuncu da şikâyet edilebilir', async () => {
  const { s, saat, no, teklif, sikayetEt } = await kur();
  const { gun, saat: ilk } = (await s.rakip.teklif(DENIZ.telefon, await teklif(DENIZ, MERT)))!;
  const r = await s.panel.kaydet(AYSE, { tesisId: 'sahil', kortId: 's1', gun, saat: ilk });
  await s.davet.kabulEt(MERT, await s.davet.olustur(AYSE.telefon, r.id));
  saat.simdi = baslangicMs(r.gun, r.saat) + 1;
  assert.equal((await s.sikayet.oyuncu.hedef(AYSE.telefon, await no(MERT)))!.macVar, true);
  assert.equal((await s.sikayet.oyuncu.hedef(AYSE.telefon, await no(DENIZ)))!.macVar, false);
  const d = (await s.sikayet.panel.getir(Y, await sikayetEt(AYSE, MERT, { neden: 'gelmedi', aciklama: '' })))!;
  assert.deepEqual(d.sonMac, { tesisAd: r.tesisAd, gun: r.gun, saat: r.saat });
});

test('engellenen veya profilini gizleyen oyuncu, aralarında teklif varsa şikâyet edilebilir', async () => {
  const { s, no, teklif, sikayetEt } = await kur();
  await s.rakip.yanitla(AYSE.telefon, await teklif(MERT, AYSE), 'ret');
  await s.rakip.profilKaydet(MERT, { ...BILGI, gorunur: false });
  await s.rakip.profilKaydet(DENIZ, { ...BILGI, gorunur: false });
  assert.ok(await s.sikayet.oyuncu.hedef(AYSE.telefon, await no(MERT)));
  assert.equal(await s.sikayet.oyuncu.hedef(AYSE.telefon, await no(DENIZ)), null);
  await sikayetEt(AYSE, MERT, { engelle: true });
  assert.deepEqual((await s.rakip.engelliler(AYSE.telefon)).map((o) => o.ad), ['Mert C.']);
});

test('ihlal bulunmazsa yalnızca şikâyet eden bilgilendirilir; uyarı açıklaması profilde görünür', async () => {
  const { s, kodlar, sikayetEt } = await kur();
  const ilk = await sikayetEt(AYSE, MERT);
  await s.sikayet.panel.sonuclandir(Y, ilk, 'gecersiz', '');
  await assert.rejects(s.sikayet.panel.sonuclandir(Y, ilk, 'uyari', 'Kurallara uyunuz lütfen.'), { tur: 'degistirilemez' });
  assert.deepEqual([await kodlar(AYSE), await kodlar(MERT)], [['sikayetSonuc'], []]);
  const iki = await sikayetEt(AYSE, MERT);
  await assert.rejects(s.sikayet.panel.sonuclandir(Y, iki, 'uyari', ' '), { tur: 'gecersiz' });
  await s.sikayet.panel.sonuclandir(Y, iki, 'uyari', 'Kurallara uyunuz lütfen.');
  assert.deepEqual(await kodlar(MERT), ['oyuncuUyari']);
  assert.deepEqual(((await s.rakip.profil(MERT.telefon))!.yonetim)?.aciklama, 'Kurallara uyunuz lütfen.');
  assert.doesNotMatch(JSON.stringify([await s.bildirim.liste(`o_${MERT.telefon}`), await s.rakip.profil(MERT.telefon)]), /Ayşe/);
  assert.doesNotMatch(JSON.stringify(await s.rakip.oyuncular(AYSE.telefon)), /yonetim|Kurallara/);
  const uc = await sikayetEt(DENIZ, MERT);
  assert.deepEqual((await s.sikayet.panel.getir(Y, uc))!.gecmis, { sikayet: 2, uyari: 1 });
});

test('kapatılan profil listeden kalkar, teklif gönderip alamaz ve yalnızca yönetim yeniden açar', async () => {
  const { s, no, kodlar, teklif, sikayetEt } = await kur();
  const [giden, gelen] = [await teklif(MERT, DENIZ), await teklif(AYSE, MERT)];
  const id = await sikayetEt(AYSE, MERT);
  await s.sikayet.panel.sonuclandir(Y, id, 'kapat', 'Kurallar birden çok kez ihlal edildi.');
  assert.deepEqual([(await s.rakip.teklif(MERT.telefon, giden))!.durum, (await s.rakip.teklif(AYSE.telefon, gelen))!.durum], ['geri', 'ret']);
  assert.deepEqual((await s.rakip.oyuncular(AYSE.telefon)).map((o) => o.ad), ['Deniz K.']);
  assert.deepEqual(await s.rakip.oyuncular(MERT.telefon), []);
  await assert.rejects(teklif(AYSE, MERT), { tur: 'degistirilemez' });
  await s.rakip.profilKaydet(MERT, BILGI);
  await assert.rejects(teklif(MERT, AYSE), { message: /yönetimi tarafından kapatıldığı/ }, 'profilini yeniden kaydetmek kararı kaldırmaz');
  assert.equal((await s.sikayet.panel.getir(Y, id))!.profil, 'kapali');
  await s.sikayet.panel.profilAc(Y, id);
  await assert.rejects(s.sikayet.panel.profilAc(Y, id), { tur: 'degistirilemez' });
  assert.ok((await kodlar(MERT)).includes('profilKapandi') && (await kodlar(MERT)).includes('profilAcildi'));
  assert.ok(await s.rakip.oyuncu(AYSE.telefon, await no(MERT)));
});

test('hesabını silip yeniden kaydolan oyuncunun kapatma kararı sürer; şikâyetlerdeki kişisel bilgiler kaldırılır', async () => {
  const { s, sikayetEt } = await kur();
  const id = await sikayetEt(AYSE, MERT);
  await s.sikayet.panel.sonuclandir(Y, id, 'kapat', 'Kurallar birden çok kez ihlal edildi.');
  await s.hesap.sil(MERT.telefon);
  await s.hesap.sil(AYSE.telefon);
  const d = (await s.sikayet.panel.getir(Y, id))!;
  assert.deepEqual([d.edilen, d.sikayetci, d.tanitim, d.profil], ['Silinmiş hesap', 'Silinmiş hesap', '', 'kapali']);
  await s.rakip.profilKaydet(MERT, BILGI);
  assert.equal((await s.rakip.profil(MERT.telefon))!.yonetim?.tur, 'kapali');
  assert.deepEqual((await s.rakip.oyuncular(DENIZ.telefon)).map((o) => o.ad), []);
  await s.sikayet.panel.profilAc(Y, id);
  assert.deepEqual((await s.rakip.oyuncular(DENIZ.telefon)).map((o) => o.ad), ['Mert C.']);
});
