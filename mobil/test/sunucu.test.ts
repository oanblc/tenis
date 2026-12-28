import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

import { sahteKoleksiyon, sahteSosyal } from '../../api/sahteKoleksiyon.js';
import { tesisIslemleri } from '../../api/tesis.js';
import { derle } from '../ortak-derle.mjs';
import type { AniGorunumu, MacAnilari } from '../src/ani/kurallar';
import { aniServisiKur } from '../src/ani/sunucuServisi';
import { GirisHatasi } from '../src/giris/servis';
import { ornekRezervasyon } from '../src/rezervasyon/ornekServis';
import { birlesikServisler } from '../src/sunucu/birlesik';
import { sunucuIstemcisi } from '../src/sunucu/istemci';
import { sunucuda } from '../src/sunucu/kimlik';
import { ORNEK_TESISLER, ornekServis } from '../src/tesis/ornekServis';
import type { TesisServisi, YeniTesis } from '../src/tesis/tipler';
import { VARSAYILAN } from '../src/turnuva/kurallar';

const SAHIP = { telefon: '5000000001', ad: 'Selin Ak' };
const OYUNCU = { telefon: '5000000002', ad: 'Ada Ak' };
const GUN = '2026-12-29';
const YENI: YeniTesis = {
  ad: 'Deneme Tenis', semt: 'Kadıköy', sehir: 'İstanbul', adres: 'Deneme Sokak No: 1', nokta: { enlem: 40.99, boylam: 29.03 }, acilis: 8, kapanis: 23, aksam: 18, onay: 'onayli', antrenorler: [],
  kortlar: [{ id: 'k1', ad: 'Kort 1', zemin: 'toprak', kapali: false, gunduzFiyat: 500, aksamFiyat: 700 }],
};

/** Gerçek sunucu kodu, bellekteki veritabanı ve her kişi için ayrı telefon. */
async function kur() {
  const an = { ms: Date.parse('2026-12-28T10:00:00+03:00') };
  const simdi = () => an.ms;
  const api = tesisIslemleri({ tesisler: sahteKoleksiyon([], ['_id', 'yetkili.telefon']), rezervasyonlar: sahteKoleksiyon(), kapatmalar: sahteKoleksiyon(), kilitler: sahteKoleksiyon(), ...sahteSosyal(), yoneticiler: [SAHIP.telefon], simdi } as unknown as Parameters<typeof tesisIslemleri>[0]);
  const sms: string[] = [];
  function telefon(kisi: typeof SAHIP | null, { ornek = true } = {}) {
    const m = new Map<string, string>();
    const durum = { bagli: true };
    let tesis: TesisServisi;
    const yerel = ornek ? ornekRezervasyon({ oku: async (a) => m.get(a) ?? null, yaz: async (a, d) => void m.set(a, d) }, () => tesis, simdi, () => 0.5, async (no) => void sms.push(no)) : null;
    const istemci = {
      acik: async () => kisi !== null,
      async canli<T>(yol: string): Promise<T | null> {
        if (!durum.bagli) throw new GirisHatasi('baglanti', 'bağlantı yok');
        return JSON.parse(JSON.stringify(yol === '/canli' ? await api.canli.liste() : yol.startsWith('/canli/oyuncu/') ? await api.canli.oyuncu(yol.split('/').at(-1)!) : await api.canli.turnuva(yol.split('/').at(-1)!)));
      },
      async islem<T>(ad: string, ...args: unknown[]): Promise<T> {
        if (!durum.bagli) throw new GirisHatasi('baglanti', 'bağlantı yok');
        const sonuc = JSON.parse(JSON.stringify(await api.islem(kisi, ad, JSON.parse(JSON.stringify(args)))));
        await api.bekle();
        return sonuc;
      },
    };
    const s = birlesikServisler(istemci, yerel && { ...yerel, rezervasyon: yerel.oyuncu, tesis: ornekServis(simdi, 0, yerel.doluSaatler, yerel.ayar, yerel.eklenenTesisler) });
    tesis = s.tesis;
    return { ...s, yerel, durum };
  }
  const sahip = telefon(SAHIP);
  const id = await sahip.panel.tesisEkle(SAHIP, YENI);
  await sahip.yonetim.onayla(SAHIP.telefon, id);
  return { an, id, sahip, telefon, sms, secim: (saat: number) => ({ tesisId: id, kortId: 'k1', gun: GUN, saat }) };
}

test('api/ortak.js uygulamadaki kurallarla aynıdır', async () => {
  assert.equal(await readFile(new URL('../../api/ortak.js', import.meta.url), 'utf8'), await derle(), 'Kurallar değişmiş: npm run ortak');
});

test('gerçek ve örnek tesisler birlikte listelenir, sunucu tesisini yalnızca oturumu açık kişi görür', async () => {
  const { id, telefon } = await kur();
  const idler = async (t: ReturnType<typeof telefon>) => (await t.tesis.tesisler(0, 'İstanbul')).map((x) => x.tesis.id);
  const hepsi = await idler(telefon(OYUNCU));
  assert.ok(hepsi.includes(id) && hepsi.some((x) => !sunucuda(x)));
  assert.ok((await idler(telefon(null))).every((x) => !sunucuda(x)));
  assert.deepEqual(await idler(telefon(OYUNCU, { ornek: false })), [id]);
  assert.equal((await telefon(OYUNCU).tesis.iller()).filter((x) => x.il === 'İstanbul').length, 1);
});

test('rezervasyon iki telefon arasında sunucu üzerinden ilerler, bildirimleri üretilir', async () => {
  const { id, sahip, telefon, sms, secim } = await kur();
  const oyuncu = telefon(OYUNCU);
  const r = await oyuncu.rezervasyon.olustur(OYUNCU, secim(10));
  assert.ok(sunucuda(r.id));
  assert.ok((await sahip.bildirim.liste(`t_${id}`)).length > 0, 'tesis talebi bildirim olarak görür');
  assert.deepEqual((await sahip.panel.talepler(id)).map((x) => x.id), [r.id]);
  await sahip.panel.yanitla(id, r.id, 'onayli');
  assert.equal((await oyuncu.bildirim.liste(`o_${OYUNCU.telefon}`)).filter((b) => b.yol === `/rezervasyon/${r.id}`).length, 1);
  assert.equal((await oyuncu.rezervasyon.listele(OYUNCU.telefon)).filter((x) => x.id === r.id).length, 1, 'kopya iki kez listelenmez');
  assert.equal((await oyuncu.rezervasyon.cakisanlar(OYUNCU.telefon, secim(10))).length, 1);
  await sahip.panel.iptal(id, r.id);
  assert.equal((await oyuncu.rezervasyon.getir(OYUNCU.telefon, r.id))?.kayit, 'iptal');
  assert.equal((await oyuncu.bildirim.liste(`o_${OYUNCU.telefon}`)).filter((b) => b.yol === `/rezervasyon/${r.id}`).length, 2);
  assert.deepEqual(sms, [], 'sunucudaki rezervasyonun SMS’ini telefon göndermez');
});

test('ders, turnuva ve yayınlanan skor iki telefon arasında sunucudan ilerler', async () => {
  const { id, sahip, telefon } = await kur();
  const HOCA = { telefon: '5000000003', ad: 'Kerem Usta' };
  const [oyuncu, hoca] = [telefon(OYUNCU), telefon(HOCA)];
  await sahip.panel.antrenorKaydet(id, { ad: HOCA.ad, telefon: HOCA.telefon });
  const [a] = await sahip.panel.antrenorler(id);
  await sahip.panel.ayarKaydet(id, { paketler: [{ ders: 5, fiyat: 4000 }] });
  const p = await oyuncu.ders.talepEt(OYUNCU, { tesisId: id, ders: 5, antrenorId: a.id });
  await sahip.dersPanel.tanimla(id, p.id, a.id, 'Nakit');
  const [ilk] = await oyuncu.ders.uygunSaatler(OYUNCU.telefon, p.id, GUN);
  const ders = await oyuncu.ders.dersAyir(OYUNCU.telefon, p.id, GUN, ilk.saat);
  assert.ok((await hoca.antrenor.program(HOCA.telefon)).some((x) => x.id === ders.id));
  await hoca.antrenor.izinEkle(HOCA.telefon, { bas: '2026-12-31', bit: '2026-12-31' });
  assert.equal((await hoca.antrenor.izinler(HOCA.telefon)).length, 1);
  assert.equal(await oyuncu.ders.antrenorNotu(OYUNCU.telefon, ders.id), null);

  const t = await sahip.turnuva.panel.kaydet(id, null, { ...VARSAYILAN, ad: 'Deneme Kupası', sonKayit: GUN, bas: '2026-12-30', bit: '2027-01-05', kategoriler: [{ id: 'a', ad: 'A', grup: 1 }] });
  assert.ok((await oyuncu.turnuva.oyuncu.listele(OYUNCU.telefon)).some((x) => x.turnuva.id === t));
  assert.equal((await oyuncu.yayin.turnuva(t))?.ad, 'Deneme Kupası');
  const m = await oyuncu.mac.serbestBaslat(OYUNCU, { rakip: 'Can Er', format: 'kisa', ilkServis: 0, yer: '' });
  await oyuncu.mac.yayinla(OYUNCU.telefon, m, true);
  assert.deepEqual((await telefon(null).yayin.liste()).maclar.find((x) => x.id === m)?.oyuncular, ['Ada A.', 'Rakip oyuncu']);
  oyuncu.durum.bagli = false;
  await assert.rejects(oyuncu.yayin.liste(), { tur: 'baglanti' });
});

test('anı sunucuya yüklenir, bağlantı kesilirse telefonda bekler ve sonra gönderilir', async () => {
  const yerelAnilar: AniGorunumu[] = [];
  const uzak: AniGorunumu[] = [];
  const gorunum = (id: string, dosya: string): AniGorunumu => ({ id, tur: 'foto', dosya, zaman: yerelAnilar.length + uzak.length, cekenAd: 'Ada Ak' }) as AniGorunumu;
  const mac = (anilar: AniGorunumu[]) => ({ macId: 's-1', gun: GUN, saat: 10, tesisAd: '', oyuncular: ['Ada', 'Can'], skor: '', oyuncu: true, kalan: 5, anilar: [...anilar] }) as unknown as MacAnilari;
  let bagli = false;
  let bekleyen: string[] = [];
  const silinen: string[] = [];
  const s = aniServisiKur({
    istemci: {
      acik: async () => true, canli: async () => null,
      async islem<T>(ad: string, ...args: unknown[]): Promise<T> {
        if (ad === 'ani.baslat') return { id: 'y1', yukle: 'https://x', basliklar: {} } as T;
        if (ad === 'ani.tamamla') { uzak.push(gorunum(`s-ani${uzak.length}`, 'https://d')); return uzak.at(-1)!.id as T; }
        return (ad === 'ani.liste' ? [mac(uzak)] : ad === 'ani.mac' ? mac(uzak) : null) as T;
      },
    },
    yerel: {
      mac: async () => mac(yerelAnilar), liste: async () => (yerelAnilar.length > 0 ? [mac(yerelAnilar)] : []),
      ekle: async (_k, _m, a) => { yerelAnilar.push(gorunum(`yerel${yerelAnilar.length}`, a.dosya)); return yerelAnilar.at(-1)!.id; },
      sil: async (_t, id) => void yerelAnilar.splice(yerelAnilar.findIndex((x) => x.id === id), 1),
    },
    dosyalar: { bilgi: () => ({ dosyaTuru: 'image/jpeg', boyut: 3 }), gonder: async () => { if (!bagli) throw new GirisHatasi('baglanti', 'yok'); }, sil: (d) => void silinen.push(d) },
    bekleyenler: { oku: async () => bekleyen, yaz: async (x) => void (bekleyen = x) },
  });
  await s.ekle(OYUNCU, 's-1', { tur: 'foto', dosya: 'a.jpg' });
  assert.deepEqual([bekleyen, yerelAnilar.length, uzak.length], [['yerel0'], 1, 0]);
  assert.equal((await s.liste(OYUNCU.telefon))[0].anilar.length, 1);
  bagli = true;
  assert.equal((await s.mac(OYUNCU.telefon, 's-1'))?.anilar.length, 1, 'aynı çekim iki kez görünmez');
  assert.deepEqual([bekleyen, yerelAnilar.length, uzak.length], [[], 0, 1]);
  await s.ekle(OYUNCU, 's-1', { tur: 'foto', dosya: 'b.jpg' });
  assert.deepEqual([uzak.length, silinen], [2, ['b.jpg']]);
});

test('örnek tesisteki işlem telefonda kalır', async () => {
  const { telefon } = await kur();
  const { rezervasyon, tesis } = telefon(OYUNCU);
  const { id, kortlar } = ORNEK_TESISLER[0];
  const dolu = await tesis.doluSaatler(id, GUN);
  const saat = [9, 10, 11, 12, 13, 14, 15].find((x) => !dolu[kortlar[0].id]?.includes(x))!;
  const r = await rezervasyon.olustur(OYUNCU, { tesisId: id, kortId: kortlar[0].id, gun: GUN, saat });
  assert.equal(sunucuda(r.id), false);
  assert.deepEqual((await rezervasyon.listele(OYUNCU.telefon)).map((x) => x.id), [r.id]);
});

test('bağlantı kesilince eldeki bildirimler gösterilir, rezervasyon listesi hata verir', async () => {
  const { telefon, secim } = await kur();
  const t = telefon(OYUNCU);
  await t.rezervasyon.olustur(OYUNCU, secim(10));
  const once = await t.bildirim.liste(`o_${OYUNCU.telefon}`);
  t.durum.bagli = false;
  assert.deepEqual(await t.bildirim.liste(`o_${OYUNCU.telefon}`), once);
  await assert.rejects(t.rezervasyon.listele(OYUNCU.telefon));
});

test('yayın sürümü örnek veri olmadan rezervasyon yapabilir', async () => {
  const { telefon, secim } = await kur();
  const { rezervasyon, panel } = telefon(OYUNCU, { ornek: false });
  const r = await rezervasyon.olustur(OYUNCU, secim(10));
  assert.deepEqual((await rezervasyon.listele(OYUNCU.telefon)).map((x) => x.id), [r.id]);
  assert.equal((await rezervasyon.cakisanlar(OYUNCU.telefon, { gun: GUN, saat: 9, sure: 2 })).length, Date.now() < Date.parse(`${GUN}T11:00:00+03:00`) ? 1 : 0);
  await assert.rejects(panel.talepler('cinaralti'), { tur: 'gecersiz' });
});

test('istemci oturumu gönderir, sunucunun açıklamasını kullanıcıya iletir', async () => {
  const yanit = (durum: number, veri: object) => {
    const giden: { jeton?: string; govde: string }[] = [];
    const getir = (async (_: string, { headers, body }: { headers: Record<string, string>; body: string }) => { giden.push({ jeton: headers.Authorization, govde: body }); return new Response(JSON.stringify(veri), { status: durum }); }) as unknown as typeof fetch;
    return { giden, istemci: sunucuIstemcisi(async () => JSON.stringify({ telefon: OYUNCU.telefon, jeton: 'j1' }), 'http://x', getir) };
  };
  const { giden, istemci } = yanit(200, { sonuc: [1] });
  assert.deepEqual(await istemci.islem('tesis.tesisler', 0, null), [1]);
  assert.deepEqual(giden, [{ jeton: 'Bearer j1', govde: '{"ad":"tesis.tesisler","args":[0,null]}' }]);
  await assert.rejects(yanit(409, { hata: 'dolu', mesaj: 'Bu saat doludur.' }).istemci.islem('x'), { tur: 'dolu', message: 'Bu saat doludur.' });
  await assert.rejects(yanit(401, { hata: 'oturum' }).istemci.islem('x'), { tur: 'oturum' });
  await assert.rejects(yanit(400, { hata: 'gecersiz' }).istemci.islem('x'), { tur: 'baglanti' });
  assert.equal(await sunucuIstemcisi(async () => null).acik(), false);
});
