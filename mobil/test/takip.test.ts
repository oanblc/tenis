import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ornekRezervasyon, type OrnekRezervasyonlar } from '../src/rezervasyon/ornekServis';
import { EN_COK_TAKIP } from '../src/rezervasyon/takip';
import { bosSaatler } from '../src/tesis/saat';
import { ornekServis } from '../src/tesis/ornekServis';
import type { TesisServisi } from '../src/tesis/tipler';

const [AYSE, MERT, DENIZ] = ['5321234567', '5337654321', '5441112233'].map((telefon, i) => ({ telefon, ad: ['Ayşe Yılmaz', 'Mert Can', 'Deniz Korkmaz'][i] }));
const GUN = '2026-12-27';

function kur() {
  const kayit = new Map<string, string>();
  const saat = { simdi: Date.parse('2026-12-25T13:00:00+03:00') };
  const depo = { oku: async (a: string) => kayit.get(a) ?? null, yaz: async (a: string, d: string) => void kayit.set(a, d) };
  const s: OrnekRezervasyonlar = ornekRezervasyon(depo, () => tesis, () => saat.simdi, () => 0.0719);
  const tesis: TesisServisi = ornekServis(() => saat.simdi, 0, (t, g) => s.doluSaatler(t, g), (t) => s.ayar(t), s.eklenenTesisler);
  const bos = async (tesisId: string, kortId: string) => bosSaatler((await tesis.tesis(tesisId))!, kortId, GUN, await tesis.doluSaatler(tesisId, GUN), saat.simdi);
  const bildirimler = async (k: { telefon: string }) => (await s.bildirim.liste(`o_${k.telefon}`)).filter((b) => b.kod === 'saatBosaldi');
  const ayir = async (kisi: typeof AYSE, tesisId: string, kortId: string) => {
    const secim = { tesisId, kortId, gun: GUN, saat: (await bos(tesisId, kortId))[0] };
    return { secim, r: await s.oyuncu.olustur(kisi, secim) };
  };
  return { s, saat, bos, bildirimler, ayir };
}

test('iptal edilen saat, takip eden herkese bir kez bildirilir; iptal edene gitmez', async () => {
  const { s, bildirimler, ayir } = kur();
  const { secim, r } = await ayir(AYSE, 'sahil', 's1');
  await s.takip.ekle(MERT.telefon, secim);
  await s.takip.ekle(DENIZ.telefon, secim);
  assert.equal((await bildirimler(MERT)).length, 0);
  await s.oyuncu.iptal(AYSE.telefon, r.id);
  const [b, ...fazla] = await bildirimler(MERT);
  assert.equal(b.yol, `/tesis/sahil?kort=s1&gun=${GUN}&saat=${secim.saat}`);
  assert.equal(fazla.length, 0);
  assert.equal((await bildirimler(DENIZ)).length, 1);
  assert.equal((await bildirimler(AYSE)).length, 0);
  assert.deepEqual(await s.takip.listele(MERT.telefon), []);
  // Saat yeniden dolup boşalırsa biten takip ikinci bildirim üretmez.
  const yeni = await s.oyuncu.olustur(DENIZ, secim);
  await s.oyuncu.iptal(DENIZ.telefon, yeni.id);
  assert.equal((await bildirimler(MERT)).length, 1);
});

test('tesis reddettiğinde ve yanıt süresi dolduğunda da bildirilir', async () => {
  const { s, saat, bildirimler, ayir } = kur();
  const ilk = await ayir(AYSE, 'koru', 'k1');
  await s.takip.ekle(MERT.telefon, ilk.secim);
  await s.panel.yanitla('koru', ilk.r.id, 'reddedildi');
  assert.equal((await bildirimler(MERT)).length, 1);
  const ikinci = await ayir(AYSE, 'koru', 'k1');
  await s.takip.ekle(MERT.telefon, ikinci.secim);
  saat.simdi = ikinci.r.sonYanit! + 1;
  assert.equal((await bildirimler(MERT)).length, 2);
});

test('kapatılan kort yeniden açıldığında bildirilir', async () => {
  const { s, bos, bildirimler } = kur();
  const x = (await bos('sahil', 's1'))[0];
  const istek = { tesisId: 'sahil', gun: GUN, bas: x, bit: x + 1, kortIdler: ['s1'], neden: 'bakim' as const };
  await s.panel.kapat(istek, await s.panel.kapatmaPlani(istek));
  await s.takip.ekle(MERT.telefon, { tesisId: 'sahil', kortId: 's1', gun: GUN, saat: x });
  await s.panel.kortAc('sahil', (await s.panel.kapatmalar('sahil', GUN))[0].id);
  assert.equal((await bildirimler(MERT)).length, 1);
});

test('en az kiralama süresinden kısa boşluk bildirilmez', async () => {
  const { s, bos, bildirimler, ayir } = kur();
  const { secim, r } = await ayir(AYSE, 'sahil', 's1');
  for (const saat of [secim.saat - 1, secim.saat + 1]) if ((await bos('sahil', 's1')).includes(saat)) await s.panel.kaydet({ telefon: '', ad: 'Telefon Müşterisi' }, { ...secim, saat });
  await s.panel.ayarKaydet('sahil', { enAzSure: 2 });
  await s.takip.ekle(MERT.telefon, secim);
  await s.oyuncu.iptal(AYSE.telefon, r.id);
  assert.equal((await bildirimler(MERT)).length, 0);
  assert.equal((await s.takip.listele(MERT.telefon)).length, 1);
});

test('boş, kendisine ait ve başlamış saat takip edilemez; bırakılan takip bildirilmez', async () => {
  const { s, saat, bos, bildirimler, ayir } = kur();
  const { secim, r } = await ayir(AYSE, 'sahil', 's1');
  await assert.rejects(s.takip.ekle(AYSE.telefon, secim), { tur: 'gecersiz' });
  await assert.rejects(s.takip.ekle(MERT.telefon, { ...secim, saat: (await bos('sahil', 's1'))[0] }), { tur: 'gecersiz' });
  const t = await s.takip.ekle(MERT.telefon, secim);
  assert.equal((await s.takip.ekle(MERT.telefon, secim)).id, t.id);
  await s.takip.birak(DENIZ.telefon, t.id);
  assert.equal((await s.takip.listele(MERT.telefon)).length, 1);
  await s.takip.birak(MERT.telefon, t.id);
  await s.oyuncu.iptal(AYSE.telefon, r.id);
  assert.equal((await bildirimler(MERT)).length, 0);
  saat.simdi = Date.parse(`${GUN}T${String(secim.saat).padStart(2, '0')}:00:00+03:00`);
  await assert.rejects(s.takip.ekle(MERT.telefon, secim), { tur: 'gecersiz' });
});

test('aynı anda takip edilebilecek saat sayısı sınırlıdır', async () => {
  const { s, bos } = kur();
  const saatler = (await bos('sahil', 's2')).slice(0, EN_COK_TAKIP + 1);
  assert.equal(saatler.length, EN_COK_TAKIP + 1);
  for (const saat of saatler) await s.panel.kaydet({ telefon: '', ad: 'Telefon Müşterisi' }, { tesisId: 'sahil', kortId: 's2', gun: GUN, saat });
  const ekle = (saat: number) => s.takip.ekle(MERT.telefon, { tesisId: 'sahil', kortId: 's2', gun: GUN, saat });
  for (const saat of saatler.slice(0, EN_COK_TAKIP)) await ekle(saat);
  await assert.rejects(ekle(saatler[EN_COK_TAKIP]), { tur: 'sinir' });
});
