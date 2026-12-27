import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ILLER, enYakinIl, ilAra, ilBul, kmYaz, uzaklikKm, yakinaGore } from '../src/konum/iller';
import { ilceBul, ilceleri } from '../src/konum/ilceler';
import { ornekRakip, type Profil } from '../src/rakip/ornekServis';
import { profilHatasi } from '../src/rakip/kurallar';
import { bilgiHatasi } from '../src/rezervasyon/kurallar';
import { ornekRezervasyon } from '../src/rezervasyon/ornekServis';
import { haritaBaglantilari, haritaSayfasi } from '../src/tesis/haritaBaglantisi';
import { ornekServis } from '../src/tesis/ornekServis';
import type { TesisServisi } from '../src/tesis/tipler';
import type { TesisKaydi } from '../src/tesis/ornekServis';

const ATASEHIR = { enlem: 40.99, boylam: 29.12 };

test('81 il vardır; telefonun verdiği yazımlar aynı ile çıkar', () => {
  assert.equal(new Set(ILLER).size, 81);
  for (const a of ['İstanbul', 'Istanbul', 'ISTANBUL', 'istanbul', 'Istanbul Province', 'İstanbul İli', ' istanbul ']) assert.equal(ilBul(a), 'İstanbul', a);
  assert.equal(ilBul('sanliurfa'), 'Şanlıurfa');
  for (const a of ['', null, 'Atlantis', 'Ada']) assert.equal(ilBul(a), null);
  assert.deepEqual(ilAra('ada'), ['Adana']);
});

test('adres sorgusu olmadan da ildeki konum doğru ile düşer, yurt dışı düşmez', () => {
  assert.equal(enYakinIl(ATASEHIR), 'İstanbul');
  assert.equal(enYakinIl({ enlem: 37.05, boylam: 35.28 }), 'Adana');
  assert.equal(enYakinIl({ enlem: 37.78, boylam: -122.4 }), null);
});

test('her il yalnızca kendi tesislerini görür', async () => {
  const s = ornekServis(() => Date.parse('2026-12-25T13:00:00+03:00'), 0);
  const adlar = async (il?: string) => (await s.tesisler(0, il)).map((x) => x.tesis.id);
  assert.deepEqual(await adlar('İstanbul'), ['cinaralti', 'sahil', 'koru']);
  assert.deepEqual(await adlar('Adana'), ['seyhan']);
  assert.deepEqual(await adlar('Bursa'), []);
  assert.deepEqual(await s.iller(), [{ il: 'İstanbul', adet: 3 }, { il: 'Adana', adet: 1 }]);
});

test('ili farklı yazılmış kayıt da kendi ilinde listelenir, onaysız tesis sayılmaz', async () => {
  const [ornek] = (await ornekServis(Date.now, 0).tesisler()).map((x) => x.tesis);
  const ek = (id: string, dogrulama?: TesisKaydi['dogrulama']) => ({ ...ornek, id, sehir: 'ADANA', antrenorler: [], dogrulama }) as TesisKaydi;
  const s = ornekServis(Date.now, 0, undefined, undefined, async () => [ek('x1'), ek('x2', { durum: 'bekliyor' })]);
  assert.deepEqual((await s.tesisler(0, 'Adana')).map((x) => x.tesis.id), ['x1', 'seyhan']);
  assert.equal((await s.iller()).find((x) => x.il === 'Adana')?.adet, 2);
});

test('konum varsa yakın tesis önce gelir, konumu bilinmeyen sonda kalır', async () => {
  const liste = [{ id: 'bilinmeyen' }, { id: 'koru', nokta: { enlem: 41.09, boylam: 29.092 } }, { id: 'cinar', nokta: { enlem: 40.992, boylam: 29.124 } }];
  const sira = (n: typeof ATASEHIR | null) => yakinaGore(liste, n, (x) => x.nokta).map((x) => x.id);
  assert.deepEqual(sira(ATASEHIR), ['cinar', 'koru', 'bilinmeyen']);
  assert.deepEqual(sira(null), ['bilinmeyen', 'koru', 'cinar']);
  const km = uzaklikKm({ enlem: 41.01, boylam: 28.98 }, { enlem: 39.93, boylam: 32.86 });
  assert.ok(km > 340 && km < 360, String(km));
  assert.deepEqual([kmYaz(0.4), kmYaz(3), kmYaz(3.24), kmYaz(12.6)], ['1 km’den yakın', '3 km', '3,2 km', '13 km']);
});

test('tesis ve oyuncu kaydında il listeden olmalıdır', () => {
  const b = { ad: 'Deneme Tenis', semt: 'Çukurova', sehir: 'Atlantis', adres: 'Deneme Sokak No: 5' };
  assert.match(bilgiHatasi(b)!, /geçerli bir il/);
  assert.equal(bilgiHatasi({ ...b, sehir: 'adana' }), null);
  const p = { seviye: 3 as const, semtler: ['Çukurova'], vakitler: ['ici-aksam' as const], tanitim: '', gorunur: true };
  assert.match(profilHatasi({ ...p, sehir: 'Ada' })!, /geçerli bir il/);
  assert.equal(profilHatasi({ ...p, sehir: 'Adana' }), null);
});

test('ilçe seçilen ilin listesinden olmalıdır', () => {
  const adet = ILLER.map((il) => ilceleri(il).length);
  assert.ok(adet.every((n) => n > 0));
  assert.equal(adet.reduce((a, b) => a + b, 0), 973);
  assert.equal(new Set(ILLER.flatMap((il) => ilceleri(il).map((x) => `${il}/${x}`))).size, 973);
  assert.equal(ilceBul('istanbul', 'KADIKÖY'), 'Kadıköy');
  const b = { ad: 'Deneme Tenis', semt: 'Kadıköy', sehir: 'Adana', adres: 'Deneme Sokak No: 5' };
  assert.match(bilgiHatasi(b)!, /ilçenizi listeden/);
  assert.equal(bilgiHatasi({ ...b, sehir: 'İstanbul' }), null);
});

test('oyuncular yalnızca kendi ilindeki rakipleri görür; ilsiz eski profil İstanbul sayılır', async () => {
  const depo = new Map<string, string>();
  const yok = async (): Promise<never> => { throw new Error('beklenmiyor'); };
  const { servis } = ornekRakip({ depo: { oku: async (a) => depo.get(a) ?? null, yaz: async (a, d) => void depo.set(a, d) }, simdi: Date.now, sirayla: (is) => is(), kortDenetle: yok, kortAyir: yok, rakipEkle: yok, cakisir: async () => false, turnuvaMaclari: async () => [], turnuvaDereceleri: async () => [] });
  const kaydet = (telefon: string, ad: string, sehir?: string) => servis.profilKaydet({ telefon, ad }, { seviye: 3, sehir, semtler: ['Merkez'], vakitler: ['ici-aksam'], tanitim: '', gorunur: true } as Profil);
  await kaydet('1', 'Ali Ak');
  await kaydet('2', 'Can Er', 'İstanbul');
  await kaydet('3', 'Efe Su', 'ADANA');
  await kaydet('4', 'Nil Oz', 'Adana');
  const gorur = async (t: string) => (await servis.oyuncular(t)).map((o) => o.ad);
  assert.deepEqual(await gorur('1'), ['Can E.']);
  assert.deepEqual(await gorur('3'), ['Nil O.']);
  assert.equal((await servis.profil('3'))?.sehir, 'Adana');
});

test('tesisin haritadaki yeri seçilen ilde olmalıdır', () => {
  const b = { ad: 'Deneme Tenis', semt: 'Çukurova', sehir: 'Adana', adres: 'Deneme Sokak No: 5' };
  assert.equal(bilgiHatasi({ ...b, nokta: { enlem: 37.05, boylam: 35.28 } }), null);
  assert.match(bilgiHatasi({ ...b, nokta: ATASEHIR })!, /seçtiğiniz ilde görünmemektedir/);
  assert.match(bilgiHatasi({ ...b, nokta: { enlem: NaN, boylam: 35 } })!, /seçtiğiniz ilde/);
});

test('yeni tesis kaydındaki yer listeye ulaşır ve değiştirilebilir', async () => {
  const kutu = new Map<string, string>();
  const depo = { oku: async (a: string) => kutu.get(a) ?? null, yaz: async (a: string, d: string) => void kutu.set(a, d) };
  let tesis: TesisServisi;
  const r = ornekRezervasyon(depo, () => tesis, Date.now, Math.random);
  tesis = ornekServis(Date.now, 0, r.doluSaatler, r.ayar, r.eklenenTesisler);
  const nokta = { enlem: 37.05, boylam: 35.28 };
  const bilgi = { ad: 'Deneme Tenis', semt: 'Çukurova', sehir: 'Adana', adres: 'Deneme Sokak No: 5', nokta };
  const id = await r.panel.tesisEkle({ telefon: '5559990001', ad: 'Deneme Kişi' }, { ...bilgi, acilis: 8, kapanis: 22, aksam: 18, onay: 'otomatik', antrenorler: [], kortlar: [{ id: 'k1', ad: 'Kort 1', zemin: 'sert', kapali: false, gunduzFiyat: 400, aksamFiyat: 500 }] });
  assert.deepEqual((await tesis.tesis(id))?.nokta, nokta);
  const yeni = { enlem: 37.01, boylam: 35.3 };
  await r.panel.bilgiKaydet(id, { ...bilgi, nokta: yeni });
  assert.deepEqual((await tesis.tesis(id))?.nokta, yeni);
});

test('iletişim izni hesapta zamanıyla saklanır, bildirim iznini değiştirmez', async () => {
  const kutu = new Map<string, string>();
  const r = ornekRezervasyon({ oku: async (a) => kutu.get(a) ?? null, yaz: async (a, d) => void kutu.set(a, d) }, () => ornekServis(Date.now, 0), () => 1000);
  assert.deepEqual(await r.bildirim.ayar('5321234567'), { izin: null, kapali: [] });
  await r.bildirim.iletisimYaz('5321234567', true);
  assert.deepEqual(await r.bildirim.ayar('5321234567'), { izin: null, kapali: [], iletisim: { onay: true, zaman: 1000 } });
  await r.bildirim.iletisimYaz('5321234567', false);
  assert.equal((await r.bildirim.ayar('5321234567')).iletisim?.onay, false);
});

test('yeri belirlenen tesiste harita adres yerine o noktayı açar', () => {
  const n = { enlem: 40.992, boylam: 29.124 };
  for (const s of ['ios', 'android', 'web']) for (const url of haritaBaglantilari('Çınar Sokak', s, n)) assert.ok(url.includes('40.992,29.124'), url);
  assert.ok(haritaSayfasi('Çınar Sokak', n).includes(encodeURIComponent('40.992,29.124')));
});
