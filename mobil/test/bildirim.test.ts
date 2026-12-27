import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { BILDIRIM, birGunOnce, gunlereAyir, hatirlatmaZamani, type BildirimKodu } from '../src/bildirim/kurallar';
import { HAFTA } from '../src/ders/saatler';
import { yanitYarisi } from '../src/rezervasyon/kurallar';
import { ornekRezervasyon, type OrnekRezervasyonlar } from '../src/rezervasyon/ornekServis';
import { bosSaatler, gunListesi } from '../src/tesis/saat';
import { ornekServis } from '../src/tesis/ornekServis';
import type { TesisServisi } from '../src/tesis/tipler';
import { VARSAYILAN } from '../src/turnuva/kurallar';

const [AYSE, MERT, DENIZ] = ['5321234567', '5337654321', '5441112233'].map((telefon, i) => ({ telefon, ad: ['Ayşe Yılmaz', 'Mert Can', 'Deniz Korkmaz'][i] }));
const HOCA = '5550000011';
const GUN = '2026-12-26';
const tr = (gun: string, saat: string) => Date.parse(`${gun}T${saat}:00+03:00`);

function kur(baslangic = tr('2026-12-25', '13:00')) {
  const smsler: [string, string][] = [];
  const kayit = new Map<string, string>();
  const saat = { simdi: baslangic };
  const depo = { oku: async (a: string) => kayit.get(a) ?? null, yaz: async (a: string, d: string) => void kayit.set(a, d) };
  const s: OrnekRezervasyonlar = ornekRezervasyon(depo, () => tesis, () => saat.simdi, () => 0.0719, async (t, m) => { smsler.push([t, m]); throw new Error('ağ yok'); });
  const tesis: TesisServisi = ornekServis(() => saat.simdi, 0, (t, g) => s.doluSaatler(t, g), (t) => s.ayar(t), s.eklenenTesisler);
  const kodlar = async (hedef: string) => (await s.bildirim.liste(hedef)).map((b) => b.kod);
  const o = (k: { telefon: string }) => `o_${k.telefon}`;
  /** Tesiste boş bir saate, verilen güne rezervasyon. */
  const ayir = async (kisi: typeof AYSE, tesisId: string, gun = GUN) => {
    const t = (await tesis.tesis(tesisId))!;
    const dolu = await tesis.doluSaatler(tesisId, gun);
    for (const k of t.kortlar) {
      const x = bosSaatler(t, k.id, gun, dolu, saat.simdi)[0];
      if (x !== undefined) return s.oyuncu.olustur(kisi, { tesisId, kortId: k.id, gun, saat: x });
    }
    throw new Error('boş saat yok');
  };
  return { s, saat, tesis, kodlar, o, ayir, smsler };
}

test('uygulamadaki metinler BILDIRIMLER.md ile aynıdır', () => {
  const an = '27 Aralık Pazar 19:00';
  const p = {
    tesis: 'Çınaraltı Tenis', kort: 'Kort 2', an, gun: '27 Aralık Pazar', saat: '19:00', aralik: '19:00 - 20:00', nedeniyle: 'yağmur nedeniyle', ad: 'Mert Can', rakip: 'Deniz Korkmaz', oyuncular: 'Ayşe Yılmaz - Mert Can', skor: '6-4, 7-6', neden: 'Seçilen saat bu sırada dolmuştur.',
    antrenor: 'Kerem Aslan', ders: 5, kalan: 3, tarih: '27 Mart', son: '27 Aralık 14:30', turnuva: 'Yeni Yıl Turnuvası', kategori: 'Master', gelis: '18:50', tur: 'Çeyrek final', sayi: 3, semt: 'Ataşehir', mac: { an, rakip: 'Deniz Korkmaz' },
  };
  const ozel: Partial<Record<BildirimKodu, object>> = { rezKort: { kort: 'Kort 4', ders: false }, hocaKort: { kort: 'Kort 4' } };
  const kod = (Object.keys(BILDIRIM) as BildirimKodu[]).map((k) => (BILDIRIM[k].yaz as (x: object) => [string, string])({ ...p, ...ozel[k] }).join('|')).sort();
  const belge = [...readFileSync('BILDIRIMLER.md', 'utf8').matchAll(/\| \*\*(.+?)\*\*<br>(.+?) \|/g)].map((m) => `${m[1]}|${m[2]}`).sort();
  assert.deepEqual(kod, belge);
});

test('talep, onay ve iptal karşı tarafa bildirilir; işlemi yapana bildirim gitmez', async () => {
  const { s, kodlar, o, ayir } = kur();
  const r = await ayir(AYSE, 'koru');
  assert.deepEqual(await kodlar('t_koru'), ['talep']);
  assert.deepEqual(await kodlar(o(AYSE)), []);
  await s.panel.yanitla('koru', r.id, 'onayli');
  assert.deepEqual(await kodlar(o(AYSE)), ['rezOnay']);
  await s.oyuncu.iptal(AYSE.telefon, r.id);
  assert.deepEqual(await kodlar('t_koru'), ['oyuncuIptal', 'talep']);
  assert.deepEqual(await kodlar(o(AYSE)), ['rezOnay']);
  const [b] = await s.bildirim.liste(o(AYSE));
  assert.equal(b.yol, `/rezervasyon/${r.id}`);
  assert.ok(!`${b.baslik} ${b.metin}`.includes(r.kod));
});

test('onaylanmamış talebin geri çekilmesi tesise bildirilmez; ret oyuncuya bildirilir', async () => {
  const { s, kodlar, o, ayir } = kur();
  const r = await ayir(AYSE, 'koru');
  await s.oyuncu.iptal(AYSE.telefon, r.id);
  assert.deepEqual(await kodlar('t_koru'), ['talep']);
  const r2 = await ayir(AYSE, 'koru');
  await s.panel.yanitla('koru', r2.id, 'reddedildi');
  assert.deepEqual(await kodlar(o(AYSE)), ['rezRet']);
});

test('yanıt süresi: tesise sürenin yarısında, oyuncuya süre dolunca bir kez bildirilir', async () => {
  const { saat, tesis, kodlar, o, ayir } = kur();
  const r = await ayir(AYSE, 'koru');
  const yarisi = r.sonYanit! - (await tesis.tesis('koru'))!.yanitDakika * 30_000;
  saat.simdi = yarisi - 60_000;
  assert.deepEqual(await kodlar('t_koru'), ['talep']);
  saat.simdi = yarisi;
  assert.deepEqual(await kodlar('t_koru'), ['talepSure', 'talep']);
  assert.deepEqual(await kodlar('t_koru'), ['talepSure', 'talep']);
  assert.deepEqual(await kodlar(o(AYSE)), []);
  saat.simdi = r.sonYanit! + 60_000;
  assert.deepEqual(await kodlar(o(AYSE)), ['rezSure']);
});

test('davetliler: kabul, ayrılma, çıkarılma ve iptal; kort kapanınca herkes bilgilendirilir', async () => {
  const { s, kodlar, o, ayir } = kur();
  const r = await ayir(AYSE, 'sahil');
  const kod = await s.davet.olustur(AYSE.telefon, r.id);
  await s.davet.kabulEt(MERT, kod);
  await s.davet.kabulEt(DENIZ, kod);
  await s.davet.ayril(DENIZ.telefon, r.id);
  assert.deepEqual(await kodlar(o(AYSE)), ['davetAyrildi', 'davetKabul', 'davetKabul']);
  await s.davet.kabulEt(DENIZ, kod);
  await s.davet.cikar(AYSE.telefon, r.id, (await s.davet.durum(AYSE.telefon, r.id))!.oyuncular.find((x) => x.ad === DENIZ.ad)!.no);
  assert.deepEqual(await kodlar(o(DENIZ)), ['davetCikarildi']);
  await s.panel.iptal('sahil', r.id);
  assert.equal((await kodlar(o(AYSE)))[0], 'rezIptal');
  const [m] = await s.bildirim.liste(o(MERT));
  assert.deepEqual([m.kod, m.yol], ['rezIptal', `/davet/${r.id}`]);
  assert.deepEqual(await kodlar(o(DENIZ)), ['davetCikarildi']);
});

test('yağmurda kort kapatma: taşınan ve iptal edilen kendi bildirimini bir kez alır', async () => {
  const { s, tesis, ayir } = kur();
  const r = await ayir(AYSE, 'sahil');
  const t = (await tesis.tesis('sahil'))!;
  const istek = { tesisId: 'sahil', gun: GUN, bas: t.acilis, bit: t.kapanis, kortIdler: [r.kortId], neden: 'bakim' as const };
  const plan = await s.panel.kapatmaPlani(istek);
  await s.panel.kapat(istek, plan);
  const liste = await s.bildirim.liste(`o_${AYSE.telefon}`);
  assert.equal(liste.length, 1);
  assert.equal(liste[0].kod, plan[0].yeniKort ? 'rezKort' : 'rezIptal');
  assert.match(liste[0].metin, /bakım nedeniyle/);
});

test('hatırlatma 2 saat önce; sessiz saatte önceki akşam "Yarın" diye, geç ayrılan için hiç gelmez', async () => {
  assert.equal(hatirlatmaZamani(tr(GUN, '07:00')), tr('2026-12-25', '21:00'));
  assert.equal(hatirlatmaZamani(tr(GUN, '22:00')), tr(GUN, '21:00'));
  assert.equal(hatirlatmaZamani(tr(GUN, '08:00')), tr(GUN, '08:00'));
  assert.equal(birGunOnce(tr(GUN, '07:00')), tr('2026-12-25', '08:00'));
  assert.equal(birGunOnce(tr(GUN, '23:00')), tr('2026-12-25', '21:00'));
  const { s, saat, o } = kur();
  const sec = (kisi: typeof AYSE, x: number) => s.panel.kaydet(kisi, { tesisId: 'cinaralti', kortId: 'c1', gun: '2026-12-28', saat: x });
  const uygun: number[] = [];
  for (let x = 8; x < 23; x++) await sec(AYSE, x).then(() => uygun.push(x), () => {});
  saat.simdi = tr('2026-12-28', '23:59');
  const liste = (await s.bildirim.liste(o(AYSE))).filter((b) => b.kod === 'rezHatirlat');
  assert.equal(liste.length, uygun.length);
  for (const b of liste) assert.equal(b.baslik, b.zaman < tr('2026-12-28', '00:00') ? 'Yarın rezervasyonunuz var' : 'Rezervasyonunuza 2 saat kaldı');
  assert.equal(liste.filter((b) => b.baslik.startsWith('Yarın')).length, uygun.filter((x) => x < 10).length);

  const gec = kur(tr('2026-12-28', '13:30'));
  let acildi = 0;
  for (const k of ['c1', 'c2', 'c3', 'c4']) if (!acildi) await gec.s.panel.kaydet(AYSE, { tesisId: 'cinaralti', kortId: k, gun: '2026-12-28', saat: 15 }).then(() => acildi++, () => {});
  assert.equal(acildi, 1);
  gec.saat.simdi = tr('2026-12-28', '14:55');
  assert.deepEqual(await gec.kodlar(o(AYSE)), ['rezAdiniza']);
});

test('ders: paket, yeni ders, katılım, not, iade ve ek süre doğru kişiye gider', async () => {
  const { s, saat, tesis, kodlar, o } = kur();
  const t = (await tesis.tesis('cinaralti'))!;
  const hocaId = (await s.panel.antrenorler('cinaralti')).find((a) => a.telefon === HOCA)!.id;
  const p = await s.ders.talepEt(AYSE, { tesisId: 'cinaralti', ders: t.paketler[0].ders, antrenorId: hocaId });
  assert.deepEqual(await kodlar('t_cinaralti'), ['paketTalep']);
  await s.dersPanel.tanimla('cinaralti', p.id, hocaId, null);
  assert.deepEqual(await kodlar(o(AYSE)), ['paketOnay']);
  let ders = null;
  for (const gun of gunListesi(saat.simdi).slice(2)) {
    const [x] = await s.ders.uygunSaatler(AYSE.telefon, p.id, gun);
    if (x) { ders = await s.ders.dersAyir(AYSE.telefon, p.id, gun, x.saat); break; }
  }
  assert.ok(ders);
  assert.deepEqual(await kodlar(`a_${HOCA}`), ['hocaDers']);
  saat.simdi = tr(ders.gun, '00:00') + (ders.saat + 1) * 3_600_000 + 60_000;
  assert.deepEqual((await kodlar(`a_${HOCA}`)).sort(), ['hocaDers', 'hocaGun', 'hocaKatilim']);
  const ozet = (await s.bildirim.liste(`a_${HOCA}`)).find((b) => b.kod === 'hocaGun')!;
  assert.deepEqual([ozet.zaman, ozet.baslik], [tr(ders.gun, '21:00') - 86_400_000, 'Yarın 1 dersiniz var']);
  assert.ok((await kodlar(o(AYSE))).includes('dersHatirlat'));
  await s.antrenor.katilim(HOCA, ders.id, 'geldi');
  await s.antrenor.notKaydet(HOCA, ders.id, { metin: 'Servis çalışıldı', paylasildi: false });
  assert.equal((await kodlar(o(AYSE)))[0], 'dersDustu');
  await s.antrenor.notKaydet(HOCA, ders.id, { metin: 'Servis çalışıldı', paylasildi: true });
  const [not] = await s.bildirim.liste(o(AYSE));
  assert.equal(not.kod, 'dersNot');
  assert.ok(!not.metin.includes('Servis'));
  await s.dersPanel.iade('cinaralti', ders.id);
  assert.equal((await kodlar(o(AYSE)))[0], 'dersIade');
  await s.dersPanel.uzat('cinaralti', p.id, 30);
  assert.equal((await kodlar(o(AYSE)))[0], 'paketUzadi');
});

test('turnuva: kayıt, program, sonuç ve tesisin sonlandırdığı kayıt', async () => {
  const { s, saat, tesis, kodlar, o } = kur();
  const t = (await tesis.tesis('cinaralti'))!;
  const { oyuncu, panel } = s.turnuva;
  const musaitlik = { hafta: HAFTA.map(() => ({ bas: t.acilis, bit: t.kapanis })), kapaliGunler: [] };
  const id = await panel.kaydet('cinaralti', null, { ...VARSAYILAN, ad: 'Deneme Turnuvası', bas: '2027-01-04', bit: '2027-01-17', sonKayit: '2027-01-02', kategoriler: [{ id: 'k1', ad: 'Master', grup: 1 }], ucret: 0, ekKural: '' } as Parameters<typeof panel.kaydet>[2]);
  for (const k of [AYSE, MERT, DENIZ]) await oyuncu.kaydol(k, id, { kategoriId: 'k1', musaitlik });
  assert.deepEqual(await kodlar('t_cinaralti'), ['turnuvaKaydi', 'turnuvaKaydi', 'turnuvaKaydi']);
  for (const b of (await panel.getir('cinaralti', id))!.basvurular) await panel.onayla('cinaralti', b.id, 'k1');
  assert.deepEqual(await kodlar(o(AYSE)), ['kayitOnay']);
  await panel.kuraCek('cinaralti', id, []);
  assert.deepEqual(await kodlar(o(AYSE)), ['kayitOnay']);
  await panel.yayimla('cinaralti', id);
  const [yayin] = await s.bildirim.liste(o(AYSE));
  assert.equal(yayin.kod, 'programYayin');
  assert.match(yayin.metin, /İlk maçınız/);
  const g = (await panel.getir('cinaralti', id))!;
  const deniz = g.basvurular.find((b) => b.ad === DENIZ.ad)!.id;
  const m = g.maclar.filter((x) => !x.oyuncular.includes(deniz))[0];
  saat.simdi = tr(m.yer!.gun, '00:00') + m.yer!.saat * 3_600_000 - 60_000;
  assert.ok((await kodlar(o(AYSE))).includes('macYarin'));
  saat.simdi += 7_200_000;
  await panel.hukmenKaydet('cinaralti', id, m.id, 0, 'birakti');
  for (const k of [AYSE, MERT]) assert.equal((await kodlar(o(k)))[0], 'macSonuc');
  await panel.cikar('cinaralti', deniz);
  assert.equal((await kodlar(o(DENIZ)))[0], 'kayitSon');
  assert.ok(!(await kodlar('t_cinaralti')).includes('turnuvaCekildi'));
});

test('yeni tesis yönetime, inceleme sonucu tesise, antrenöre eklenmesi bildirilir', async () => {
  const { s, kodlar } = kur();
  const id = await s.panel.tesisEkle(DENIZ, { ad: 'Kuzey Tenis', semt: 'Sarıyer', sehir: 'İstanbul', adres: 'Örnek Mahallesi, Kort Sokak No 5', acilis: 8, kapanis: 22, aksam: 18, onay: 'otomatik', kortlar: [{ id: 'k1', ad: 'Kort 1', zemin: 'sert', kapali: false, gunduzFiyat: 400, aksamFiyat: 500 }], antrenorler: [{ ad: 'Defne Uçar', telefon: '5550000021' }] });
  const [y] = await s.bildirim.liste('y');
  assert.deepEqual([y.kod, y.metin], ['incele', 'Kuzey Tenis, Sarıyer. Bilgileri inceleyerek onaylayabilirsiniz.']);
  assert.deepEqual(await kodlar('a_5550000021'), ['hocaEklendi']);
  await s.yonetim.duzeltmeIste('5550000099', id, 'Adres eksik');
  const [d] = await s.bildirim.liste(`t_${id}`);
  assert.equal(d.kod, 'tesisDuzeltme');
  assert.ok(!d.metin.includes('Adres eksik'));
  await s.panel.incelemeyeGonder(id);
  assert.equal((await kodlar('y'))[0], 'yenidenIncele');
  await s.yonetim.onayla('5550000099', id);
  assert.equal((await kodlar(`t_${id}`))[0], 'tesisYayin');
});

test('okundu bilgisi, tercihler, 30 günlük liste ve gün başlıkları', async () => {
  const { s, saat, o, ayir } = kur();
  const r = await ayir(AYSE, 'koru');
  await s.panel.yanitla('koru', r.id, 'onayli');
  const r2 = await ayir(AYSE, 'koru');
  await s.panel.yanitla('koru', r2.id, 'reddedildi');
  const [ret] = await s.bildirim.liste(o(AYSE));
  await s.bildirim.okundu(o(AYSE), ret.id);
  assert.deepEqual((await s.bildirim.liste(o(AYSE))).map((b) => b.okundu), [true, false]);
  await s.bildirim.hepsiOkundu(o(AYSE));
  const liste = await s.bildirim.liste(o(AYSE));
  assert.ok(liste.every((b) => b.okundu));
  assert.deepEqual(gunlereAyir(liste, saat.simdi).map((g) => g.ad), ['Bugün']);
  assert.deepEqual(gunlereAyir(liste, saat.simdi + 86_400_000).map((g) => g.ad), ['Dün']);

  assert.deepEqual(await s.bildirim.ayar(AYSE.telefon), { izin: null, kapali: [] });
  await s.bildirim.izinYaz(AYSE.telefon, 'ertelendi');
  await s.bildirim.grupYaz(AYSE.telefon, 'mac', false);
  await s.bildirim.grupYaz(AYSE.telefon, 'davet', false);
  await s.bildirim.grupYaz(AYSE.telefon, 'mac', true);
  assert.deepEqual(await s.bildirim.ayar(AYSE.telefon), { izin: 'ertelendi', kapali: ['davet'] });
  saat.simdi += 40 * 86_400_000;
  assert.deepEqual(await s.bildirim.liste(o(AYSE)), []);
});

test('maç: yetki, onay bekleyen sonuç, itiraz ve son 12 saat', async () => {
  const { s, saat, kodlar, o, ayir } = kur();
  const r = await ayir(AYSE, 'sahil');
  saat.simdi = tr(r.gun, '00:00') + r.saat * 3_600_000 + 60_000;
  const id = await s.mac.baslat(AYSE, r.id, { rakip: 'Mert Can', format: 'serbest', ilkServis: 0 });
  const { kod } = (await s.mac.mac(AYSE.telefon, id))!.yonetim!;
  await s.mac.katil(MERT, kod);
  await s.mac.katil(DENIZ, kod);
  await s.mac.yetkiVer(AYSE.telefon, id, 1);
  assert.equal((await kodlar(o(DENIZ)))[0], 'macYetki');
  await s.mac.rakipBelirle(AYSE.telefon, id, 0);
  await s.mac.skorYaz(DENIZ.telefon, id, '', '0');
  assert.deepEqual(await kodlar(o(MERT)), []);
  await s.mac.bitir(AYSE.telefon, id);
  assert.deepEqual(await kodlar(o(MERT)), ['macOnayBekler']);
  saat.simdi += 40 * 3_600_000;
  assert.deepEqual(await kodlar(o(MERT)), ['macSon12', 'macOnayBekler']);
  await s.mac.sonucYanitla(MERT.telefon, id, '0', 'itiraz');
  assert.equal((await kodlar(o(AYSE)))[0], 'macItiraz');
  await s.mac.sonucYanitla(MERT.telefon, id, '0', 'onaylandi');
  assert.equal((await kodlar(o(AYSE)))[0], 'macOnaylandi');
});

test('sürenin yarısı yalnızca açık saatlere göre hesaplanır', () => {
  const t = { acilis: 8, kapanis: 22, yanitDakika: 60 };
  const yarisi = (gun: string, an: string, son: number) => yanitYarisi(t, son, tr(gun, an));
  const once = '2026-12-25';
  assert.equal(yarisi(once, '13:00', tr(once, '14:00')), tr(once, '13:30'));
  assert.equal(yarisi(once, '02:00', tr(once, '09:00')), tr(once, '08:30'));
  assert.equal(yarisi(once, '21:40', tr(GUN, '08:40')), tr(GUN, '08:10'));
  assert.equal(yarisi(once, '21:20', tr(GUN, '08:20')), tr(once, '21:50'));
  // Rezervasyon süre dolmadan başlıyorsa kalan kısa sürenin yarısı alınır.
  assert.equal(yarisi(once, '13:40', tr(once, '14:00')), tr(once, '13:50'));
});

test('paket süresi 30 ve 7 gün önce hatırlatılır; ek süre verilince yeni tarihe göre yinelenir', async () => {
  const { s, saat, tesis, o } = kur();
  const t = (await tesis.tesis('cinaralti'))!;
  const hocaId = (await s.panel.antrenorler('cinaralti')).find((a) => a.telefon === HOCA)!.id;
  const p = await s.ders.talepEt(AYSE, { tesisId: 'cinaralti', ders: t.paketler[0].ders, antrenorId: hocaId });
  await s.dersPanel.tanimla('cinaralti', p.id, hocaId, null);
  const sonGun = async () => (await s.dersPanel.paketler('cinaralti')).find((x) => x.paket.id === p.id)!.paket.sonGun!;
  const gunOnce = async (gun: number) => tr(await sonGun(), '10:00') - gun * 86_400_000;
  const zamanlar = async () => (await s.bildirim.liste(o(AYSE))).filter((b) => b.kod === 'paketHatirlat').map((b) => b.zaman);
  const [otuz, yedi] = [await gunOnce(30), await gunOnce(7)];
  saat.simdi = otuz - 60_000;
  assert.deepEqual(await zamanlar(), []);
  saat.simdi = otuz;
  assert.deepEqual(await zamanlar(), [otuz]);
  saat.simdi = yedi;
  assert.deepEqual(await zamanlar(), [yedi, otuz]);
  assert.deepEqual(await zamanlar(), [yedi, otuz]);
  await s.dersPanel.uzat('cinaralti', p.id, 15);
  const yeni = await gunOnce(7);
  saat.simdi = yeni;
  // Yeni tarihin 30 gün öncesi geçmişte kaldığı için yalnızca 7 gün kala hatırlatılır.
  assert.deepEqual((await zamanlar()).slice(0, 2), [yeni, yedi]);
});

test('tesisin iptal ve değişikliklerinde yalnızca bildirim izni olmayanlara SMS gider', async () => {
  const { s, o, kodlar, smsler } = kur();
  const gun = '2026-12-28';
  const YENI = { telefon: '5000000003', ad: 'Hesapsız Müşteri' };
  const sec = (kisi: { telefon: string; ad: string }, kortId: string, saat: number, sure = 1) => s.panel.kaydet(kisi, { tesisId: 'cinaralti', kortId, gun, saat, sure });
  const bos = async (kisi: { telefon: string; ad: string }) => {
    for (const k of ['c1', 'c2', 'c3', 'c4', 'c5']) for (let x = 9; x < 21; x++) { const r = await sec(kisi, k, x).catch(() => null); if (r) return r; }
    throw new Error('boş saat yok');
  };
  await s.bildirim.izinYaz(MERT.telefon, 'verildi');
  await s.bildirim.izinYaz(DENIZ.telefon, 'ertelendi');

  // Oyuncunun kendi iptali ve yeni kayıt SMS göndermez.
  const kendi = await bos(AYSE);
  await s.oyuncu.iptal(AYSE.telefon, kendi.id);
  const r = await bos(YENI);
  await kodlar(o(YENI));
  assert.equal(smsler.length, 0);

  // Hesabı olmayan müşteri.
  await s.panel.iptal('cinaralti', r.id);
  await kodlar(o(YENI));
  assert.equal(smsler.length, 1);
  assert.equal(smsler[0][0], YENI.telefon);
  assert.match(smsler[0][1], /^Çınaraltı Tenis: 28 Aralık Pazartesi \d\d:00 rezervasyonunuz tesis tarafından iptal edilmiştir\. Ücret alınmaz\.$/);

  // Sahibi izin vermiş, davetlisi vermemiş.
  const m = await bos(MERT);
  await s.davet.kabulEt(DENIZ, await s.davet.olustur(MERT.telefon, m.id));
  const istek = { tesisId: 'cinaralti', gun, bas: m.saat, bit: m.saat + 1, kortIdler: [m.kortId], neden: 'yagmur' as const };
  await s.panel.kapat(istek, await s.panel.kapatmaPlani(istek));
  assert.ok((await kodlar(o(MERT))).some((k) => k === 'rezKort' || k === 'rezIptal'));
  assert.deepEqual(smsler.slice(1).map(([t]) => t), [DENIZ.telefon]);
  assert.match(smsler[1][1], /yağmur nedeniyle/);

  // Telefonu yazılmamış müşteri.
  await s.panel.iptal('cinaralti', (await bos({ telefon: '', ad: 'Telefonsuz' })).id);
  await kodlar(o(MERT));
  assert.equal(smsler.length, 2);
});

test('paket iptalinde her ders için ayrı değil, tek SMS gider', async () => {
  const { s, o, kodlar, smsler } = kur();
  const p = await s.dersPanel.dogrudanTanimla(AYSE, { tesisId: 'cinaralti', ders: 5, antrenorId: 'a1' }, null);
  const [bir] = await s.ders.uygunSaatler(AYSE.telefon, p.id, '2026-12-28');
  await s.ders.dersAyir(AYSE.telefon, p.id, '2026-12-28', bir.saat);
  await s.dersPanel.iptal('cinaralti', p.id);
  await kodlar(o(AYSE));
  assert.deepEqual(smsler, [[AYSE.telefon, 'Çınaraltı Tenis, 5 derslik paketinizi ve ayrılmış derslerinizi iptal etmiştir.']]);
});
