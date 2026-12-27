import assert from 'node:assert/strict';
import { test } from 'node:test';

import { HAFTA } from '../src/ders/saatler';
import { gecmisOzeti, gunOzeti, gunlereAyir, setYazisi } from '../src/rakip/paylasim';
import { baslangicMs } from '../src/rezervasyon/kurallar';
import { ornekRezervasyon, type OrnekRezervasyonlar } from '../src/rezervasyon/ornekServis';
import { ornekServis } from '../src/tesis/ornekServis';
import type { TesisServisi } from '../src/tesis/tipler';
import { VARSAYILAN, musait, turnuvaDurumu, type Musaitlik, type TurnuvaAyari } from '../src/turnuva/kurallar';
import { elemeMaclari, elemeYerleri, grupSayisi, grupTablosu, grupTurlari, kuraCek, macBasi, macSaatleri, setSkorlari, skorKazanani, type TurnuvaMaci } from '../src/turnuva/maclar';

const T = 'cinaralti';
const tr = (gun: string, saat = '12:00') => Date.parse(`${gun}T${saat}:00+03:00`);
const TAM: Musaitlik = { hafta: HAFTA.map(() => ({ bas: 9, bit: 24 })), kapaliGunler: [] };
const AYAR: TurnuvaAyari = { ...VARSAYILAN, ad: 'Kış Turnuvası', sonKayit: '2027-01-08', bas: '2027-01-10', bit: '2027-01-24', kategoriler: [{ id: '1', ad: 'Master', grup: 4 }, { id: '2', ad: 'A', grup: 1 }] };
const AD = ['Can', 'Elif', 'Onur', 'Seda', 'Umut', 'Pınar', 'Hakan', 'Zeynep', 'Emre', 'Burak', 'Derya', 'Kaan', 'Lale', 'Mine', 'Oya', 'Tan'];
const tel = (i: number) => `53200000${String(i).padStart(2, '0')}`;

async function kur(kisi = 8, ayar: Partial<TurnuvaAyari> = {}, m: (i: number) => Musaitlik = () => TAM) {
  const kayit = new Map<string, string>();
  const saat = { simdi: tr('2027-01-02') };
  let r = 7;
  const depo = { oku: async (a: string) => kayit.get(a) ?? null, yaz: async (a: string, d: string) => void kayit.set(a, d) };
  const ornek: OrnekRezervasyonlar = ornekRezervasyon(depo, () => tesis, () => saat.simdi, () => ((r = (r * 16807) % 2147483647) % 1000) / 1000);
  const tesis: TesisServisi = ornekServis(() => saat.simdi, 0, (t, g) => ornek.doluSaatler(t, g), (t) => ornek.ayar(t), ornek.eklenenTesisler);
  const { panel, oyuncu } = ornek.turnuva;
  const id = await panel.kaydet(T, null, { ...AYAR, ...ayar });
  for (let i = 0; i < kisi; i++) await panel.oyuncuEkle(T, id, { ad: `${AD[i]} Aydın`, telefon: tel(i) }, { kategoriId: '1', musaitlik: m(i) });
  const maclar = async () => (await panel.getir(T, id))!.maclar;
  const bitir = async (x: TurnuvaMaci, kazanan: 0 | 1 = 0) => {
    const son = (await maclar()).find((y) => y.id === x.id)!;
    saat.simdi = Math.max(saat.simdi, macBasi(son)! + 3_600_000);
    const s: [number, number] = kazanan === 0 ? [1, 0] : [0, 1];
    const set = (k: number): [number, number] => (s[0] ? [k, 2] : [2, k]);
    await panel.skorKaydet(T, id, x.id, x.tur === 0 ? [set(9)] : [set(6), set(6)]);
  };
  const oyna = async (kosul: (x: TurnuvaMaci) => boolean) => {
    for (;;) {
      const [x] = (await maclar()).filter((y) => kosul(y) && !y.sonuc && y.yer).sort((a, b) => macBasi(a)! - macBasi(b)!);
      if (!x) return;
      // Kayıt sırası önde olan kazanır.
      await bitir(x, Number(x.oyuncular[0]) < Number(x.oyuncular[1]) ? 0 : 1);
    }
  };
  return { ornek, panel, oyuncu, tesis, id, saat, maclar, bitir, oyna, kayit };
}

test('kura seri başlarını ayrı gruplara dağıtır, gruplar dengeli kurulur', () => {
  const l = Array.from({ length: 11 }, (_, i) => String(i + 1));
  assert.deepEqual([3, 5, 8, 11, 16].map((n) => grupSayisi({ grup: 4 }, n)), [1, 1, 2, 3, 4]);
  const g = kuraCek(l, ['5', '9', '2'], 3, Math.random);
  assert.deepEqual(g.map((x) => x[0]), ['5', '9', '2']);
  assert.deepEqual(g.map((x) => x.length).sort(), [3, 4, 4]);
  assert.equal(new Set(g.flat()).size, 11);
});

test('grupta herkes herkesle bir kez oynar ve turda iki maçı olmaz', () => {
  for (const n of [3, 4, 5, 6]) {
    const turlar = grupTurlari(Array.from({ length: n }, (_, i) => String(i)));
    assert.equal(new Set(turlar.flat().map((m) => [...m].sort().join())).size, (n * (n - 1)) / 2);
    for (const t of turlar) assert.equal(new Set(t.flat()).size, t.length * 2);
  }
});

test('set skorları maç biçimine göre denetlenir', () => {
  assert.deepEqual(setSkorlari('dokuz').map((x) => x.join('-')), ['9-0', '9-1', '9-2', '9-3', '9-4', '9-5', '9-6', '9-7', '9-8']);
  assert.deepEqual(setSkorlari('uc-set').map((x) => x.join('-')), ['6-0', '6-1', '6-2', '6-3', '6-4', '7-5', '7-6']);
  assert.deepEqual(setSkorlari('kisa').map((x) => x.join('-')), ['4-0', '4-1', '4-2', '5-3', '5-4']);
  assert.equal(skorKazanani('uc-set', [[6, 4], [5, 7], [7, 6]]), 0);
  assert.equal(skorKazanani('uc-set', [[6, 4]]), null);
  assert.equal(skorKazanani('uc-set', [[6, 4], [6, 4], [6, 4]]), null);
  assert.equal(skorKazanani('dokuz', [[10, 8]]), null);
  assert.equal(skorKazanani('dokuz', [[8, 9]]), 1);
});

const gm = (a: string, b: string, x: number, y: number): TurnuvaMaci => ({ id: '', turnuvaId: '', kategoriId: '', tur: 0, grup: 0, sira: 0, oyuncular: [a, b], yer: null, sonuc: { setler: [[x, y]], kazanan: x > y ? 0 : 1 } });
test('eşitlikte önce aradaki maç, sonra oyun farkı belirler', () => {
  // 1 ve 2 ikişer galibiyetli; 2 aradaki maçı kazandı ama farkı daha düşük.
  const l = [gm('1', '2', 8, 9), gm('1', '3', 9, 0), gm('1', '4', 9, 0), gm('2', '3', 9, 7), gm('2', '4', 5, 9), gm('3', '4', 9, 1)];
  assert.deepEqual(grupTablosu(l).map((x) => x.id), ['2', '1', '3', '4']);
  assert.deepEqual(grupTablosu(l, ['2']).map((x) => x.id).at(-1), '2');
  assert.deepEqual(grupTablosu([gm('1', '2', 9, 0), gm('2', '3', 9, 0), gm('3', '1', 9, 7)]).map((x) => x.id), ['1', '2', '3']);
});

test('eleme tablosunda aynı gruptan çıkanlar ayrı yarıda, baylar grup birincilerindedir', () => {
  for (let g = 1; g <= 8; g++) {
    const y = elemeYerleri(Array.from({ length: g }, (_, i) => [`${i}a`, `${i}b`]));
    assert.equal(y.filter(Boolean).length, g * 2);
    for (let i = 0; i < g; i++) assert.notEqual(y.indexOf(`${i}a`) < y.length / 2, y.indexOf(`${i}b`) < y.length / 2, `${g} grup`);
    const m = elemeMaclari(y);
    assert.equal(m.length, g * 2 - 1);
    // Bay sayısı birincilerden çoksa kalan baylar ikincilere düşer.
    if (y.length - g * 2 <= g) for (let i = 0; i < y.length; i += 2) if (!y[i] || !y[i + 1]) assert.match((y[i] ?? y[i + 1])!, /a$/);
  }
});

test('program müsaitliğe, dinlenmeye ve kort doluluğuna uyar; taslağı oyuncu görmez', async () => {
  const aksam = (i: number): Musaitlik => ({ hafta: HAFTA.map((_, g) => (i % 2 === 0 || g === 0 || g === 6 ? { bas: i % 3 === 0 ? 9 : 18, bit: 24 } : null)), kapaliGunler: i === 1 ? ['2027-01-16'] : [] });
  const { panel, oyuncu, id, maclar, ornek, kayit, tesis } = await kur(16, {}, aksam);
  const once = await Promise.all(['2027-01-10', '2027-01-16'].map((g) => tesis.doluSaatler(T, g)));
  await oyuncu.kaydol({ ad: 'Bekleyen Kişi', telefon: '5559998877' }, id, { kategoriId: '2', musaitlik: TAM });
  await assert.rejects(panel.kuraCek(T, id, []), /onay bekleyen/);
  await panel.reddet(T, (await panel.getir(T, id))!.basvurular.at(-1)!.id, '');
  await panel.kuraCek(T, id, ['1', '2', '3', '4']);
  const l = await maclar();
  assert.equal(l.length, 24);
  const yerli = l.filter((m) => m.yer);
  assert.ok(yerli.length >= 22, `yerleşen ${yerli.length}`);
  const kayitlar = (await panel.getir(T, id))!.basvurular;
  const kortSaat = yerli.flatMap((m) => macSaatleri(AYAR, m).map((s) => `${m.yer!.kortId}|${m.yer!.gun}|${s}`));
  assert.equal(new Set(kortSaat).size, kortSaat.length);
  for (const m of yerli) {
    for (const o of m.oyuncular) assert.ok(musait(kayitlar.find((b) => b.id === o)!.musaitlik, m.yer!.gun, m.yer!.saat));
    const i = ['2027-01-10', '2027-01-16'].indexOf(m.yer!.gun);
    if (i >= 0) assert.ok(!once[i][m.yer!.kortId]?.includes(m.yer!.saat));
    assert.ok((await tesis.doluSaatler(T, m.yer!.gun))[m.yer!.kortId].includes(m.yer!.saat));
  }
  for (const b of kayitlar) for (const g of new Set(yerli.map((m) => m.yer!.gun))) assert.ok(yerli.filter((m) => m.yer!.gun === g && m.oyuncular.includes(b.id)).length <= 2);
  assert.ok((await ornek.panel.takvim(T, yerli[0].yer!.gun)).some((k) => k.turnuvaMac === yerli[0].id));
  // Seri başları ayrı gruplarda.
  assert.equal(new Set(['1', '2', '3', '4'].map((s) => l.find((m) => m.oyuncular.includes(s))!.grup)).size, 4);
  assert.deepEqual((await oyuncu.getir(tel(0), id))!.maclar, []);
  await assert.rejects(panel.oyuncuEkle(T, id, { ad: 'Yeni Kişi', telefon: '' }, { kategoriId: '2', musaitlik: TAM }), /Gruplar oluşturulduğu/);
  await assert.rejects(panel.kaydet(T, id, { ...AYAR, bit: '2027-01-25' }), /tarihleri değiştirilemez/);
  await panel.taslakSil(T, id);
  assert.deepEqual(await tesis.doluSaatler(T, '2027-01-10'), once[0]);
  await panel.kuraCek(T, id, []);
  await panel.yayimla(T, id);
  await assert.rejects(panel.kuraCek(T, id, []), /yeniden oluşturulamaz/);
  const x = (await oyuncu.getir(tel(0), id))!;
  assert.equal(x.maclar.length, 24);
  assert.doesNotMatch(JSON.stringify([x.maclar, x.adlar]), /53200000/);
  assert.ok(Math.max(...[...kayit.values()].map((v) => Buffer.byteLength(v))) <= 2048);
});

test('turnuva baştan sona oynanır: gruplar, eleme tablosu, final', async () => {
  const { panel, id, maclar, oyna, bitir } = await kur(16);
  await panel.kuraCek(T, id, ['1', '2', '3', '4']);
  await panel.yayimla(T, id);
  const [ilk] = await maclar();
  await assert.rejects(panel.skorKaydet(T, id, ilk.id, [[9, 1]]), /Maç saati gelmeden/);
  await assert.rejects(panel.elemeKur(T, id, '1'), /bütün grup maçları/);
  await oyna((m) => m.tur === 0);
  await assert.rejects(panel.skorKaydet(T, id, ilk.id, [[9, 9]]), /uygun değildir/);
  await panel.elemeKur(T, id, '1');
  await assert.rejects(panel.skorKaydet(T, id, ilk.id, [[9, 1]]), /Eleme tablosu oluşturulduğu/);
  let l = await maclar();
  assert.deepEqual([8, 4, 2].map((t) => l.filter((m) => m.tur === t).length), [4, 2, 1]);
  assert.ok(l.filter((m) => m.tur === 8).every((m) => m.yer));
  await oyna((m) => m.tur === 8);
  // Skor düzeltilince sonraki turun oyuncusu da değişir.
  const ceyrek = (await maclar()).find((m) => m.tur === 8 && m.sira === 0)!;
  const yari = () => maclar().then((x) => x.find((m) => m.tur === 4 && m.sira === 0)!);
  assert.equal((await yari()).oyuncular[0], ceyrek.oyuncular[ceyrek.sonuc!.kazanan!]);
  await bitir(ceyrek, (1 - ceyrek.sonuc!.kazanan!) as 0 | 1);
  assert.equal((await yari()).oyuncular[0], ceyrek.oyuncular[1 - ceyrek.sonuc!.kazanan!]);
  await bitir(ceyrek, ceyrek.sonuc!.kazanan!);
  await oyna((m) => m.tur > 0);
  l = await maclar();
  const final = l.find((m) => m.tur === 2)!;
  assert.equal(final.oyuncular[final.sonuc!.kazanan!], '1');
  assert.ok(final.yer!.gun <= AYAR.bit);
  await assert.rejects(bitir(ceyrek, (1 - ceyrek.sonuc!.kazanan!) as 0 | 1), /sonraki turun maçı/);
  // Turlar sırayla oynanmıştır.
  for (const m of l.filter((x) => x.tur > 0 && x.tur < 8)) for (const o of l.filter((x) => x.tur === m.tur * 2 && x.sira >> 1 === m.sira)) assert.ok(macBasi(o)! < macBasi(m)!);
});

test('erteleme: ortak uygun saat, hak sınırı, 24 saat kuralı ve gizli mazeret', async () => {
  const { panel, oyuncu, id, maclar, saat } = await kur(4);
  await panel.kuraCek(T, id, []);
  await panel.yayimla(T, id);
  const benim = (await maclar()).filter((m) => m.oyuncular.includes('1')).sort((a, b) => macBasi(a)! - macBasi(b)!);
  const [ilk, iki] = benim;
  const rakip = ilk.oyuncular.find((o) => o !== '1')!;
  await assert.rejects(oyuncu.ertelemeSaatleri(tel(Number(iki.oyuncular.find((o) => o !== '1')) - 1), id, ilk.id), /Maç bulunamadı/);
  const [{ gun, saatler }] = await oyuncu.ertelemeSaatleri(tel(0), id, ilk.id);
  await assert.rejects(oyuncu.ertele(tel(0), id, ilk.id, { gun, saat: saatler[0] }, ' '), { tur: 'gecersiz' });
  await assert.rejects(oyuncu.ertele(tel(0), id, ilk.id, { gun: ilk.yer!.gun, saat: 3 }, 'İş seyahati'), { tur: 'dolu' });
  await oyuncu.ertele(tel(0), id, ilk.id, { gun, saat: saatler[0] }, 'İş seyahati');
  const yeni = (await maclar()).find((m) => m.id === ilk.id)!;
  assert.deepEqual([yeni.yer!.gun, yeni.yer!.saat, yeni.degisiklik!.eski, yeni.degisiklik!.aciklama], [gun, saatler[0], ilk.yer, 'İş seyahati']);
  assert.doesNotMatch(JSON.stringify((await oyuncu.getir(tel(Number(rakip) - 1), id))!.maclar), /seyahat/);
  assert.match(JSON.stringify((await oyuncu.getir(tel(0), id))!.maclar), /seyahat/);
  await assert.rejects(oyuncu.ertelemeSaatleri(tel(0), id, iki.id), /hakkınız bulunmamaktadır/);
  await assert.rejects(panel.macTasi(T, id, iki.id, { kortId: '1', gun: '2027-01-20', saat: 10 }, '1', ''), /hakkı kalmamıştır/);
  // Rakibin hakkı duruyor, ama süre geçti.
  saat.simdi = macBasi(yeni)! - 23 * 3_600_000;
  await assert.rejects(oyuncu.ertelemeSaatleri(tel(Number(rakip) - 1), id, ilk.id), /en az 24 saat/);
});

test('hükmen: bekleme süresi, geliş kaydı ve çift gelmeme', async () => {
  const { panel, id, maclar, saat } = await kur(4);
  await panel.kuraCek(T, id, []);
  await panel.yayimla(T, id);
  const [m, n] = (await maclar()).sort((a, b) => macBasi(a)! - macBasi(b)!);
  await assert.rejects(panel.gelisKaydet(T, id, m.id, 0, true), /maç günü/);
  saat.simdi = macBasi(m)! - 600_000;
  await panel.gelisKaydet(T, id, m.id, 0, true);
  saat.simdi = macBasi(m)! + 14 * 60_000;
  await assert.rejects(panel.hukmenKaydet(T, id, m.id, 1, 'gelmedi'), /15 dakika sonra/);
  saat.simdi += 60_000;
  await assert.rejects(panel.hukmenKaydet(T, id, m.id, 0, 'gelmedi'), /Geldiği kaydedilen/);
  await assert.rejects(panel.hukmenKaydet(T, id, m.id, 'ikisi', 'gelmedi'), /Geldiği kaydedilen/);
  await panel.hukmenKaydet(T, id, m.id, 1, 'gelmedi');
  const x = (await maclar()).find((y) => y.id === m.id)!;
  assert.deepEqual(x.sonuc, { setler: [[9, 0]], kazanan: 0, hukmen: 'gelmedi' });
  saat.simdi = macBasi(n)! + 16 * 60_000;
  await assert.rejects(panel.hukmenKaydet(T, id, n.id, 1, 'gelmedi'), /tesiste bulunan/);
  await panel.hukmenKaydet(T, id, n.id, 'ikisi', 'gelmedi');
  assert.ok(grupTablosu([(await maclar()).find((y) => y.id === n.id)!]).every((s) => s.oynanan === 1 && s.galibiyet === 0));
});

test('çekilenin maçları hükmen biter; hiç oynamadıysa yerine yedek geçer', async () => {
  const { panel, oyuncu, id, maclar, bitir, tesis } = await kur(5, { kategoriler: [{ id: '1', ad: 'Master', grup: 1 }] });
  assert.equal((await panel.getir(T, id))!.basvurular[4].durum, 'yedek');
  await panel.kuraCek(T, id, []);
  await assert.rejects(oyuncu.cekil(tel(0), id), /hazırlanmaktadır/);
  await panel.yayimla(T, id);
  const once = (await maclar()).filter((m) => m.oyuncular.includes('1'));
  await oyuncu.cekil(tel(0), id);
  const l = (await maclar()).filter((m) => m.oyuncular.includes('1'));
  assert.ok(l.length === 3 && l.every((m) => m.sonuc?.hukmen === 'cekildi' && m.oyuncular[m.sonuc.kazanan!] !== '1'));
  assert.ok(!(await tesis.doluSaatler(T, l[0].yer!.gun))[l[0].yer!.kortId]?.includes(l[0].yer!.saat));
  await panel.yedekAl(T, id, '1', '5');
  const son = await maclar();
  assert.ok(!son.some((m) => m.oyuncular.includes('1') || m.sonuc));
  assert.deepEqual(son.filter((m) => m.oyuncular.includes('5')).map((m) => m.yer), once.map((m) => m.yer));
  assert.ok((await oyuncu.getir(tel(4), id))!.kendi!.durum === 'onayli');
  const [ilk] = son.filter((m) => m.oyuncular.includes('5')).sort((a, b) => macBasi(a)! - macBasi(b)!);
  await bitir(ilk);
  await panel.cikar(T, '5');
  await assert.rejects(panel.yedekAl(T, id, '5', '5'), { tur: 'degistirilemez' });
});

test('elemede çekilen oyuncunun rakibi tur atlar', async () => {
  const { panel, id, maclar, oyna } = await kur(8);
  await panel.kuraCek(T, id, []);
  await panel.yayimla(T, id);
  await oyna((m) => m.tur === 0);
  await panel.elemeKur(T, id, '1');
  const [x, y] = (await maclar()).filter((m) => m.tur === 4);
  await panel.cikar(T, x.oyuncular[0]!);
  const final = async () => (await maclar()).find((m) => m.tur === 2)!;
  assert.equal((await final()).oyuncular[0], x.oyuncular[1]);
  // Finalist rakibi belli olmadan çekilirse diğer yarının galibi şampiyon olur.
  await panel.cikar(T, x.oyuncular[1]!);
  assert.equal((await final()).sonuc, undefined);
  await oyna((m) => m.id === y.id);
  const f = await final();
  assert.deepEqual([f.sonuc?.hukmen, f.sonuc?.kazanan], ['cekildi', 1]);
});

test('kort kapanınca maç taşınır veya yeni saat bekler, haktan düşmez; dolu korta maç yazılamaz', async () => {
  const { panel, id, maclar, ornek, tesis, saat } = await kur(4);
  await panel.kuraCek(T, id, []);
  await panel.yayimla(T, id);
  const [m] = (await maclar()).sort((a, b) => macBasi(a)! - macBasi(b)!);
  const { gun, saat: s } = m.yer!;
  const kortlar = (await tesis.tesis(T))!.kortlar.map((k) => k.id);
  const istek = { tesisId: T, gun, bas: s, bit: s + 1, kortIdler: kortlar, neden: 'yagmur' as const };
  const plan = await ornek.panel.kapatmaPlani(istek);
  assert.deepEqual(plan.filter((p) => p.turnuva).map((p) => [p.id, p.yeniKort]), (await maclar()).filter((x) => x.yer!.gun === gun && x.yer!.saat === s).map((x) => [x.id, null]));
  await ornek.panel.kapat(istek, plan);
  const y = (await maclar()).find((x) => x.id === m.id)!;
  assert.deepEqual([y.yer, y.degisiklik!.aciklama, y.erteleyen], [null, 'Kort yağmur nedeniyle kapatılmıştır.', undefined]);
  await assert.rejects(panel.macTasi(T, id, m.id, { kortId: kortlar[0], gun, saat: s }, null, ''), { tur: 'dolu' });
  assert.ok((await panel.otomatikYerlestir(T, id)) >= 1);
  const z = (await maclar()).find((x) => x.id === m.id)!;
  assert.ok(z.yer && z.degisiklik!.eski.saat === s);
  const sec = await panel.macSaatleri(T, id, m.id, '2027-01-26');
  await panel.macTasi(T, id, m.id, { kortId: sec[0].kortlar[0].id, gun: '2027-01-26', saat: sec[0].saat }, null, 'Antrenman');
  assert.equal((await maclar()).find((x) => x.id === m.id)!.yer!.gun, '2027-01-26');
  assert.ok(baslangicMs('2027-01-26', sec[0].saat) > saat.simdi);
  await panel.iptal(T, id);
  assert.ok(!(await ornek.panel.takvim(T, '2027-01-26')).some((k) => k.turnuvaMac));
});

test('bildirim: erteleme rakibe ve tesise, saatsiz kalan maç iki oyuncuya gider', async () => {
  const { panel, oyuncu, id, maclar, ornek, tesis, saat } = await kur(4);
  const kod = async (hedef: string) => (await ornek.bildirim.liste(hedef)).map((b) => b.kod);
  await panel.kuraCek(T, id, []);
  await panel.yayimla(T, id);
  const [ilk] = (await maclar()).filter((m) => m.oyuncular.includes('1')).sort((a, b) => macBasi(a)! - macBasi(b)!);
  const rakip = Number(ilk.oyuncular.find((o) => o !== '1')) - 1;
  saat.simdi += 1000;
  const [{ gun, saatler }] = await oyuncu.ertelemeSaatleri(tel(0), id, ilk.id);
  await oyuncu.ertele(tel(0), id, ilk.id, { gun, saat: saatler[0] }, 'İş seyahati');
  assert.equal((await kod(`o_${tel(0)}`))[0], 'programYayin');
  assert.equal((await kod(`o_${tel(rakip)}`))[0], 'macSaati');
  const [t] = await ornek.bildirim.liste(`t_${T}`);
  assert.equal(t.kod, 'macErtelendi');
  assert.doesNotMatch(t.metin, /seyahat/);
  const istek = { tesisId: T, gun, bas: saatler[0], bit: saatler[0] + 1, kortIdler: (await tesis.tesis(T))!.kortlar.map((k) => k.id), neden: 'yagmur' as const };
  saat.simdi += 1000;
  await ornek.panel.kapat(istek, await ornek.panel.kapatmaPlani(istek));
  for (const i of [0, rakip]) {
    const [b] = await ornek.bildirim.liste(`o_${tel(i)}`);
    assert.equal(b.kod, 'macSaatsiz');
    assert.match(b.metin, /yağmur nedeniyle/);
  }
  saat.simdi += 1000;
  await panel.otomatikYerlestir(T, id);
  assert.equal((await kod(`o_${tel(0)}`))[0], 'macBelirlendi');
});

test('bildirim: yedek, elemeler ve tur atlama', async () => {
  const { panel, oyuncu, id, maclar, ornek, saat, oyna } = await kur(5, { kategoriler: [{ id: '1', ad: 'Master', grup: 1 }] });
  const liste = (i: number) => ornek.bildirim.liste(`o_${tel(i)}`);
  assert.equal((await liste(4))[0].kod, 'kayitYedek');
  await panel.kuraCek(T, id, []);
  await panel.yayimla(T, id);
  saat.simdi += 1000;
  await oyuncu.cekil(tel(0), id);
  assert.equal((await ornek.bildirim.liste(`t_${T}`))[0].kod, 'turnuvaCekildi');
  assert.equal((await liste(1))[0].kod, 'macSonuc');
  saat.simdi += 1000;
  await panel.yedekAl(T, id, '1', '5');
  assert.deepEqual((await liste(4)).map((b) => b.kod), ['kayitOnay', 'kayitYedek']);
  assert.equal((await liste(1))[0].kod, 'rakipDegisti');
  await oyna((m) => m.tur === 0);
  saat.simdi += 1000;
  await panel.elemeKur(T, id, '1');
  const [final] = (await maclar()).filter((m) => m.tur === 2);
  const elemede = (await Promise.all([1, 2, 3, 4].map(liste))).filter((l) => l.some((b) => b.kod === 'eleme'));
  assert.equal(elemede.length, final.oyuncular.filter(Boolean).length);
});

test('bildirim: bir üst tura çıkan oyuncuya yeni maçının saati bildirilir', async () => {
  const { panel, id, maclar, ornek, oyna } = await kur(8);
  await panel.kuraCek(T, id, []);
  await panel.yayimla(T, id);
  await oyna((m) => m.tur === 0);
  await panel.elemeKur(T, id, '1');
  await oyna((m) => m.tur === 4);
  const final = (await maclar()).find((m) => m.tur === 2)!;
  for (const o of final.oyuncular) assert.ok((await ornek.bildirim.liste(`o_${tel(Number(o) - 1)}`)).some((b) => b.kod === 'macBelirlendi' && b.yol === `/turnuva-maci/${final.id}`));
});

test('örnek turnuvalardan birinin kaydı açıktır, diğerinin maçları sürer; ikinci kez eklenmez', async () => {
  for (const gun of ['2026-12-26', '2027-03-29', '2027-07-14']) {
    const kayit = new Map<string, string>();
    const ms = tr(gun, '09:30');
    const ornek: OrnekRezervasyonlar = ornekRezervasyon({ oku: async (a) => kayit.get(a) ?? null, yaz: async (a, d) => void kayit.set(a, d) }, () => tesis, () => ms);
    const tesis: TesisServisi = ornekServis(() => ms, 0, (t, g) => ornek.doluSaatler(t, g), (t) => ornek.ayar(t), ornek.eklenenTesisler);
    // İlk sürümün örnekleri bulunan cihazda yenileri onların yerine geçer.
    await ornek.turnuva.ornekleriEkle();
    kayit.delete('turnuvaornek_2');
    kayit.set('turnuvaornek_1', '1');
    void ornek.turnuva.ornekleriEkle();
    const [suren, acik] = await ornek.turnuva.oyuncu.listele('5321234567');
    assert.deepEqual([suren, acik].map((x) => turnuvaDurumu(x.turnuva, ms)), ['devam', 'kayit']);
    assert.equal(suren.maclar.length, 24);
    assert.ok(suren.maclar.every((m) => m.yer));
    const sonuclu = suren.maclar.filter((m) => m.sonuc);
    assert.ok(sonuclu.length >= 8 && sonuclu.length < 24, `sonuçlanan ${sonuclu.length}`);
    // Bir saatlik maçlar: biten her maçın sonucu vardır, bitmeyenin yoktur.
    assert.ok(suren.maclar.every((m) => Boolean(m.sonuc) === macBasi(m)! + 3_600_000 <= ms));
    assert.ok(suren.maclar.some((m) => !m.sonuc && m.oyuncular.includes(suren.kendi!.id)));
    assert.equal(acik.kendi, null);
    assert.equal((await ornek.turnuva.panel.getir(T, acik.turnuva.id))!.basvurular.filter((b) => b.durum === 'bekliyor').length, 1);
    await ornek.turnuva.oyuncu.kaydol({ ad: 'Ayşe Yılmaz', telefon: '5321234567' }, acik.turnuva.id, { kategoriId: '1', musaitlik: TAM });
    await ornek.turnuva.ornekleriEkle();
    const yakin = suren.maclar.filter((m) => !m.sonuc && macBasi(m)! < ms + 3 * 86_400_000).length;
    assert.ok(yakin >= 2, `yakın ${yakin}`);
    assert.equal((await ornek.turnuva.oyuncu.listele('5321234567')).length, 2);
    for (const [a, d] of kayit) assert.ok(d.length < 2000, a);
  }
});

test('oyuncu turnuva maçlarını profilinde paylaşır; hükmen sonuçlanan maç paylaşılamaz', async () => {
  const { ornek, panel, id, maclar, bitir, saat } = await kur(4);
  saat.simdi = tr('2027-01-09');
  await panel.kuraCek(T, id, []);
  await panel.yayimla(T, id);
  const kisi = (i: number) => ({ telefon: tel(i), ad: `${AD[i]} Aydın` });
  const BILGI = { seviye: 3 as const, sehir: 'İstanbul', semtler: ['Ataşehir'], vakitler: ['ici-aksam' as const], tanitim: '', gorunur: true };
  await ornek.rakip.profilKaydet(kisi(0), BILGI);
  await ornek.rakip.profilKaydet(kisi(1), BILGI);
  const kayit = (await panel.getir(T, id))!.basvurular.find((b) => b.telefon === tel(0))!.id;
  const benim = (await maclar()).filter((m) => m.oyuncular.includes(kayit)).sort((a, b) => macBasi(a)! - macBasi(b)!);
  assert.equal(benim.length, 3);
  assert.deepEqual(await ornek.rakip.paylasilabilirMaclar(tel(0)), []);
  await bitir(benim[0], benim[0].oyuncular[0] === kayit ? 0 : 1);
  await bitir(benim[1], benim[1].oyuncular[0] === kayit ? 1 : 0);
  saat.simdi = Math.max(saat.simdi, macBasi(benim[2])! + 3_600_000);
  await panel.hukmenKaydet(T, id, benim[2].id, benim[2].oyuncular[0] === kayit ? 1 : 0, 'birakti');

  const liste = await ornek.rakip.paylasilabilirMaclar(tel(0));
  assert.deepEqual(liste.map((m) => [m.sonuc, setYazisi(m), m.turnuva?.asama]), [['galibiyet', '9-2', 'A grubu'], ['maglubiyet', '2-9', 'A grubu']], 'skor oyuncunun kendi tarafından yazılır');
  await assert.rejects(ornek.rakip.paylasimDegistir(tel(0), { ekle: [benim[2].id] }), { tur: 'degistirilemez' });
  await ornek.rakip.paylasimDegistir(tel(0), { ekle: liste.map((m) => m.id) });
  const no = (await ornek.rakip.profil(tel(0)))!.no;
  const gorulen = await ornek.rakip.paylasilanMaclar(tel(1), no);
  assert.deepEqual(gunlereAyir(gorulen).map((g) => [g.turnuva, gunOzeti(g.maclar)]), [['Kış Turnuvası', '2 maç, 1 galibiyet']], 'farklı günlerdeki turnuva maçları tek grupta');
  assert.ok(gorulen.every((m) => m.rakip === null || m.rakip === 'Elif A.'), 'profili olmayan rakibin adı gizlenir');
  assert.ok(!JSON.stringify(gorulen).includes('532000'));
  assert.equal((await ornek.rakip.oyuncu(tel(1), no))!.mac, 2);
  const oynamayan = (await maclar()).find((m) => !m.oyuncular.includes(kayit))!;
  await assert.rejects(ornek.rakip.paylasimDegistir(tel(0), { ekle: [oynamayan.id] }), { tur: 'degistirilemez' });
});

test('turnuva dereceleri seçilince profilde görünür; aradaki maçlar yalnızca iki oyuncuya açıktır', async () => {
  const { ornek, panel, id, maclar, oyna, saat } = await kur(4);
  saat.simdi = tr('2027-01-09');
  await panel.kuraCek(T, id, []);
  await panel.yayimla(T, id);
  const BILGI = { seviye: 3 as const, sehir: 'İstanbul', semtler: ['Ataşehir'], vakitler: ['ici-aksam' as const], tanitim: '', gorunur: true };
  for (const i of [0, 1, 2]) await ornek.rakip.profilKaydet({ telefon: tel(i), ad: `${AD[i]} Aydın` }, BILGI);
  await oyna((m) => m.tur === 0);
  await panel.elemeKur(T, id, '1');
  await panel.otomatikYerlestir(T, id);
  await oyna(() => true);
  const final = (await maclar()).find((m) => m.tur === 2)!;
  assert.ok(final.sonuc);
  const kayitlar = (await panel.getir(T, id))!.basvurular;
  const telefonu = (yan: 0 | 1) => kayitlar.find((b) => b.id === final.oyuncular[yan])!.telefon;
  const [sampiyon, finalist] = [telefonu(final.sonuc!.kazanan!), telefonu(final.sonuc!.kazanan === 0 ? 1 : 0)];
  const s = ornek.rakip;
  const [d] = await s.paylasilabilirDereceler(sampiyon);
  assert.deepEqual([d.id, d.derece, d.turnuva, d.kategori, d.paylasildi], [`d${final.id}`, 'sampiyon', 'Kış Turnuvası', 'Master', false]);
  assert.equal((await s.paylasilabilirDereceler(finalist))[0].derece, 'finalist');
  const no = (await s.profil(sampiyon))!.no;
  const diger = [0, 1, 2].map(tel).find((t) => t !== sampiyon && t !== finalist)!;
  assert.deepEqual(await s.dereceler(diger, no), [], 'seçilmeden gösterilmez');
  await s.paylasimDegistir(sampiyon, { ekle: [d.id] });
  assert.deepEqual((await s.dereceler(diger, no)).map((x) => x.derece), ['sampiyon']);
  await assert.rejects(s.paylasimDegistir(diger, { ekle: [d.id] }), { tur: 'degistirilemez' });

  const gecmis = gecmisOzeti(await s.aradakiMaclar(finalist, no));
  assert.deepEqual(gecmis, { mac: 2, galibiyet: 0, maglubiyet: 2, berabere: 0 }, 'grup maçı ve final, bakanın gözünden');
  assert.deepEqual(await s.aradakiMaclar(sampiyon, no), [], 'kendi profilinde geçmiş yoktur');
  assert.equal((await s.sonucOzetleri(sampiyon, [final.id])).length, 1);
  assert.deepEqual(await s.sonucOzetleri(diger, [final.id]), [], 'oynamadığı maçın görselini oluşturamaz');
  await s.profilKaydet({ telefon: sampiyon, ad: 'Can Aydın' }, { ...BILGI, gorunur: false });
  assert.deepEqual([await s.dereceler(diger, no), await s.aradakiMaclar(finalist, no)], [[], []]);
});
