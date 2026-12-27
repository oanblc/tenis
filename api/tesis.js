import { randomInt } from 'node:crypto';

import { biri, evetHayir, gun, kimlikNo, kismi, liste, metin, nesne, ondalik, sayi, varsa } from './girdi.js';
import { Hata } from './hata.js';
import { kayitDeposu, yeniNo } from './kayitlar.js';
import { kilit } from './kilit.js';
import {
  NEDEN_SINIRI, ORTAK, RezervasyonHatasi, adGecerli, adSade, ayarHatasi, ayniIl, bilgiHatasi, degisiklikMetni, doluluk, enYakinBos, gunListesi, ilBul, rezervasyonCekirdegi, telefonGecerli, trSimdi,
} from './ortak.js';
import { sosyalIslemler } from './sosyal.js';

const kort = nesne({ id: kimlikNo, ad: metin(40), zemin: biri('toprak', 'sert', 'cim'), kapali: evetHayir, gunduzFiyat: sayi(0, 9_999_999), aksamFiyat: sayi(0, 9_999_999) });
const saat = sayi(0, 24);
const BILGI = {
  ad: metin(80), semt: metin(60), sehir: metin(40), adres: metin(300), iletisimAd: varsa(metin(60)), iletisimTelefon: varsa(metin(10)),
  nokta: varsa(nesne({ enlem: ondalik(-90, 90), boylam: ondalik(-180, 180) })),
};
const DUZEN = { acilis: saat, kapanis: saat, aksam: saat, onay: biri('otomatik', 'karisik', 'onayli'), kortlar: liste(kort, 40) };
// Ders paketleri ve antrenörler sunucuya taşınana kadar kabul edilmez.
const AYAR = { ...DUZEN, yanitDakika: sayi(5, 1440), yetismeyen: biri('bekle', 'onayla'), acikSinir: sayi(1, 20), enAzSure: sayi(1, 3), gunlukSinir: sayi(1, 24), iptalSaat: sayi(0, 168), dersIptalSaat: sayi(6, 168), paketGun: sayi(1, 730) };
const SECIM = { tesisId: kimlikNo, kortId: kimlikNo, gun, saat: sayi(0, 23), sure: varsa(sayi(1, 3)), tutar: varsa(sayi(0, 10_000_000)) };
const KAPATMA = nesne({ tesisId: kimlikNo, gun, bas: saat, bit: saat, kortIdler: liste(kimlikNo, 40), neden: biri('yagmur', 'bakim', 'diger') });
const PLAN = liste((x) => nesne({
  id: kimlikNo, ad: metin(80), saat, bit: saat, kortAd: metin(40), ders: evetHayir, kisalir: evetHayir,
  yeniKort: (v) => (v === null ? null : nesne({ id: kimlikNo, ad: metin(40) })(v)),
})(x), 1000);

const bilgiSade = (b) => ({ ...b, ad: b.ad.trim(), semt: b.semt.trim(), sehir: ilBul(b.sehir) ?? b.sehir.trim(), adres: b.adres.trim(), iletisimAd: b.iletisimAd?.trim() ?? '', iletisimTelefon: b.iletisimTelefon ?? '' });
const uyar = (sorun) => { if (sorun) throw new RezervasyonHatasi('gecersiz', sorun); };
const cakisma = (e) => e.code === 11000;
const yukle = (d) => { if (!d) return null; const { _id, ...k } = d; return { id: _id, ...k }; };
const sakla = ({ id, ...k }) => ({ _id: id, ...k });

export async function tesisDizinleri({ tesisler, rezervasyonlar, kapatmalar }) {
  // Bir numara en fazla bir tesisin yetkilisi olabilir.
  await tesisler.createIndex({ 'yetkili.telefon': 1 }, { unique: true });
  await rezervasyonlar.createIndex({ tesisId: 1, gun: 1 });
  await rezervasyonlar.createIndex({ telefon: 1 });
  await kapatmalar.createIndex({ tesisId: 1, gun: 1 });
}

/** yoneticiler: tesisleri inceleyen kişilerin numaraları. numaralar: SMS gönderilebilen numaralar. gonderim: telefon bildirimleri. sosyalKayitlari: maç, teklif, profil ve bildirim koleksiyonları. */
export function tesisIslemleri({ tesisler, rezervasyonlar, kapatmalar, kilitler, yoneticiler = [], numaralar = [], gonder, gonderim, simdi = Date.now, ...sosyalKayitlari }) {
  const bugun = () => trSimdi(simdi()).gun;
  const yayinda = (d) => d.dogrulama.durum === 'onayli';
  /** Yetkilinin numarası ve kayıt bilgileri oyuncuya gönderilmez. */
  const gorunum = ({ _id, yetkili: _y, dogrulama, kayit: _k, ...t }) => ({ id: _id, ...t, antrenorler: [], paketler: [], ...(dogrulama.durum === 'onayli' ? {} : { yayinda: false }) });
  const tesis = async (id) => { const d = await tesisler.findOne({ _id: id }); return d && gorunum(d); };

  const sirayla = kilit(kilitler);
  const depo = kayitDeposu({ ...sosyalKayitlari, rezervasyonlar, simdi, eklendi: (hedef, b) => void gonderim?.gonder(hedef, b).catch((e) => console.error(`Telefon bildirimi gönderilemedi: ${e.message}`)) });
  const rezler = depo.koleksiyon('rez2');
  const gunKapatmalari = async (tesisId, g) => (await kapatmalar.find({ tesisId, gun: g }).toArray()).map(yukle).filter((k) => !k.acildi);
  const cekirdek = rezervasyonCekirdegi({
    simdi, sirayla, tesis,
    doluSaatler: (id, g) => cekirdek.doluSaatler(id, g),
    oku: rezler.oku,
    async yaz(yeni, eski) {
      await rezler.yaz(yeni);
      const mesaj = gonder && numaralar.includes(yeni.telefon) ? degisiklikMetni(eski, yeni) : null;
      // Telefon bildirimi alan oyuncuya aynı bilgi SMS ile yinelenmez.
      if (mesaj && !(await gonderim?.ulasir(yeni.telefon))) void gonder(yeni.telefon, mesaj).catch((e) => console.error(`SMS gönderilemedi: ${e.message}`));
    },
    ekle: rezler.ekle,
    /** Tesisin yaklaşan rezervasyonlarında aynı giriş kodu iki kez kullanılmaz. */
    async kodUret(tesisId) {
      const olan = new Set((await rezervasyonlar.find({ tesisId, gun: { $gte: bugun() } }).toArray()).map((r) => r.kod));
      let kod;
      do kod = `TN ${String(randomInt(10_000)).padStart(4, '0')}`; while (olan.has(kod) && olan.size < 9000);
      return kod;
    },
    kisinin: async (telefon) => (telefon ? (await rezervasyonlar.find({ telefon }).toArray()).map(yukle) : []),
    tesisin: async (tesisId, g) => (await rezervasyonlar.find({ tesisId, gun: g ?? { $gte: bugun() } }).toArray()).map(yukle),
    kapatmalar: {
      gunun: gunKapatmalari,
      oku: async (id) => yukle(await kapatmalar.findOne({ _id: id })),
      yaz: async ({ id, ...k }) => { await kapatmalar.updateOne({ _id: id }, { $set: k }); depo.not(`kapatma_${id}`, {}, k); },
      ekle: async (kur) => { const k = kur(yeniNo()); await kapatmalar.insertOne(sakla(k)); depo.not(`kapatma_${k.id}`, null, k); },
    },
  });
  const { oyuncu, panel } = cekirdek;

  const yonetici = (telefon) => yoneticiler.includes(telefon);
  const yoneticiOlmali = (kisi) => { if (!yonetici(kisi.telefon)) throw new Hata(403, 'yetkisiz'); };
  const yetkilisi = async (kisi, id) => {
    const d = await tesisler.findOne({ _id: kimlikNo(id) });
    if (d?.yetkili.telefon !== kisi.telefon) throw new Hata(403, 'yetkisiz');
    return d;
  };
  /** Yayımlanmamış tesisi yalnızca yetkilisi ve platform yöneticisi görür. */
  const gorulebilir = async (kisi, id) => {
    const d = await tesisler.findOne({ _id: kimlikNo(id) });
    return d && (yayinda(d) || d.yetkili.telefon === kisi.telefon || yonetici(kisi.telefon)) ? d : null;
  };
  const gunuDenetle = (g) => { if (!gunListesi(simdi()).includes(g)) throw new RezervasyonHatasi('gecersiz', 'Yalnızca önümüzdeki 14 gün için rezervasyon oluşturulabilir.'); };
  const tesisSecimi = async (kisi, v) => { const s = nesne(SECIM)(v); await yetkilisi(kisi, s.tesisId); return s; };

  const dogrulamaYaz = async (id, dogrulama) => {
    const eski = await tesisler.findOneAndUpdate({ _id: kimlikNo(id) }, { $set: { dogrulama } });
    if (!eski) uyar('Tesis bulunamadı.');
    depo.not(`tesis_${id}`, { id, dogrulama: eski.dogrulama }, { id, dogrulama });
  };
  const basvuru = (d) => ({ tesis: gorunum(d), yetkili: d.yetkili, dogrulama: d.dogrulama });

  const sosyal = sosyalIslemler({ depo, cekirdek, tesis, doluSaatler: cekirdek.doluSaatler, sirayla, simdi, rezervasyonlar, maclar: sosyalKayitlari.maclar, teklifler: sosyalKayitlari.teklifler, gonderim, yoneticiOlmali, gunuDenetle, tesisAc: yetkilisi });

  /** Uygulamanın çağırabildiği işlemler; kişi her zaman açık oturumdan alınır, istekten okunmaz. */
  const islemler = {
    ...sosyal.islemler,
    async 'tesis.tesisler'(_, enErken = 0, il = null) {
      sayi(0, 168)(enErken);
      if (il !== null) metin(40)(il);
      const liste_ = (await tesisler.find({ 'dogrulama.durum': 'onayli' }).toArray()).filter((d) => !il || ayniIl(d.sehir, il));
      const sorgu = { tesisId: { $in: liste_.map((d) => d._id) }, gun: { $gte: bugun() } };
      const [rezler, kapali] = await Promise.all([rezervasyonlar.find(sorgu).toArray(), kapatmalar.find(sorgu).toArray()]);
      const ms = simdi();
      return Promise.all(liste_.map(async (d) => {
        const t = gorunum(d);
        const bu = (g) => (x) => x.tesisId === t.id && x.gun === g;
        return { tesis: t, enYakin: await enYakinBos(t, (g) => doluluk(rezler.filter(bu(g)), kapali.filter((k) => bu(g)(k) && !k.acildi), ms), ms, enErken) };
      }));
    },
    async 'tesis.iller'() {
      const adet = new Map();
      for (const d of await tesisler.find({ 'dogrulama.durum': 'onayli' }).toArray()) adet.set(d.sehir, (adet.get(d.sehir) ?? 0) + 1);
      return [...adet].map(([il, n]) => ({ il, adet: n }));
    },
    async 'tesis.tesis'(kisi, id) { const d = await gorulebilir(kisi, id); return d && gorunum(d); },
    async 'tesis.doluSaatler'(kisi, id, g) {
      gun(g);
      if (!(await gorulebilir(kisi, id))) uyar('Tesis bulunamadı.');
      return cekirdek.doluSaatler(id, g);
    },

    'rezervasyon.olustur': async (kisi, v) => { const s = nesne(SECIM)(v); gunuDenetle(s.gun); return oyuncu.olustur(kisi, s); },
    'rezervasyon.listele': (kisi) => oyuncu.listele(kisi.telefon),
    'rezervasyon.getir': async (kisi, id) => oyuncu.getir(kisi.telefon, kimlikNo(id)),
    'rezervasyon.iptal': async (kisi, id) => oyuncu.iptal(kisi.telefon, kimlikNo(id)),

    'panel.takvim': async (kisi, id, g) => { await yetkilisi(kisi, id); return panel.takvim(id, gun(g)); },
    'panel.talepler': async (kisi, id) => { await yetkilisi(kisi, id); return panel.talepler(id); },
    'panel.getir': async (kisi, id, no) => { await yetkilisi(kisi, id); return panel.getir(id, kimlikNo(no)); },
    'panel.yanitla': async (kisi, id, no, yanit) => { await yetkilisi(kisi, id); return panel.yanitla(id, kimlikNo(no), biri('onayli', 'reddedildi')(yanit)); },
    async 'panel.kaydet'(kisi, musteri, v) {
      const s = await tesisSecimi(kisi, v);
      gunuDenetle(s.gun);
      const m = nesne({ telefon: metin(10), ad: metin(60, 2) })(musteri);
      if (m.telefon && !telefonGecerli(m.telefon)) throw new Hata(400, 'gecersiz');
      return panel.kaydet({ ...m, ad: adSade(m.ad) }, s);
    },
    'panel.iptal': async (kisi, id, no) => { await yetkilisi(kisi, id); return panel.iptal(id, kimlikNo(no)); },
    async 'panel.ayarKaydet'(kisi, id, v) {
      await yetkilisi(kisi, id);
      const degisen = kismi(AYAR)(v);
      await sirayla(id, async () => {
        await cekirdek.ayarDenetle(id, degisen);
        if (Object.keys(degisen).length) await tesisler.updateOne({ _id: id }, { $set: degisen });
      });
    },
    async 'panel.bilgiKaydet'(kisi, id, v) {
      const onceki = await yetkilisi(kisi, id);
      const b = nesne(BILGI)(v);
      uyar(bilgiHatasi(b) ?? (onceki.nokta && !b.nokta ? 'Lütfen tesisinizin haritadaki yerini doğrulayınız.' : null));
      await tesisler.updateOne({ _id: id }, { $set: bilgiSade(b) });
    },
    async 'panel.tesisEkle'(kisi, v) {
      const bilgi = nesne(BILGI)(v);
      const kurallar = { ...nesne(DUZEN)(v), ...ORTAK };
      uyar(bilgiHatasi(bilgi) ?? ayarHatasi({ ...kurallar, antrenorler: [], paketler: [] }));
      const _id = yeniNo();
      try {
        await tesisler.insertOne({ _id, ...bilgiSade(bilgi), ...kurallar, yetkili: { telefon: kisi.telefon, ad: kisi.ad }, dogrulama: { durum: 'bekliyor' }, kayit: new Date(simdi()) });
      } catch (e) {
        if (cakisma(e)) uyar('Telefon numaranız başka bir tesisin yetkilisi olarak tanımlıdır.');
        throw e;
      }
      return _id;
    },
    'panel.dogrulama': async (kisi, id) => (await yetkilisi(kisi, id)).dogrulama,
    async 'panel.incelemeyeGonder'(kisi, id) {
      if ((await yetkilisi(kisi, id)).dogrulama.durum !== 'duzeltme') throw new RezervasyonHatasi('degistirilemez', 'Tesisiniz için bekleyen bir düzeltme talebi bulunmamaktadır.');
      await dogrulamaYaz(id, { durum: 'bekliyor' });
    },
    'panel.kapatmalar': async (kisi, id, g) => { await yetkilisi(kisi, id); return panel.kapatmalar(id, gun(g)); },
    'panel.kapatmaPlani': async (kisi, v) => { const k = KAPATMA(v); await yetkilisi(kisi, k.tesisId); return panel.kapatmaPlani(k); },
    'panel.saatDisi': async (kisi, id, acilis, kapanis) => { await yetkilisi(kisi, id); return panel.saatDisi(id, saat(acilis), saat(kapanis)); },
    'panel.kapat': async (kisi, v, plan) => { const k = KAPATMA(v); await yetkilisi(kisi, k.tesisId); gunuDenetle(k.gun); return panel.kapat(k, PLAN(plan)); },
    'panel.kortAc': async (kisi, id, no) => { await yetkilisi(kisi, id); return panel.kortAc(id, kimlikNo(no)); },

    'yonetim.basvurular': async (kisi) => { yoneticiOlmali(kisi); return (await tesisler.find({}).sort({ kayit: -1 }).toArray()).map(basvuru); },
    async 'yonetim.basvuru'(kisi, id) { yoneticiOlmali(kisi); const d = await tesisler.findOne({ _id: kimlikNo(id) }); return d && basvuru(d); },
    'yonetim.onayla': async (kisi, id) => { yoneticiOlmali(kisi); await dogrulamaYaz(id, { durum: 'onayli' }); },
    async 'yonetim.duzeltmeIste'(kisi, id, neden) {
      yoneticiOlmali(kisi);
      const m = metin(NEDEN_SINIRI * 2)(neden).trim();
      if (m.length < 5 || m.length > NEDEN_SINIRI) uyar('Tesis yetkilisine iletilecek açıklama belirtilmelidir.');
      await dogrulamaYaz(id, { durum: 'duzeltme', neden: m });
    },
  };

  return {
    hatirlat: sosyal.hatirlat,
    bekle: sosyal.bekle,
    async islem(kisi, ad, args) {
      if (typeof ad !== 'string' || !Object.hasOwn(islemler, ad) || !Array.isArray(args) || args.length > 5) throw new Hata(400, 'gecersiz');
      return sosyal.izle(async () => (await islemler[ad](kisi, ...args.map((a) => a ?? undefined))) ?? null);
    },
    async roller(telefon) {
      const d = await tesisler.findOne({ 'yetkili.telefon': telefon });
      return d ? { tesisId: d._id } : {};
    },
    /** Süren rezervasyonlarda ve tesis kaydında adı günceller. */
    async adDegisti(telefon, ad) {
      if (!adGecerli(ad)) return;
      await sosyal.hesap.adDegistir(telefon, ad);
      await tesisler.updateOne({ 'yetkili.telefon': telefon }, { $set: { 'yetkili.ad': ad } });
    },
    /** Hesap silinmeden önce açık rezervasyon ve teklifler sonlandırılır, geçmiş kayıtlardan ad ve numara kaldırılır. */
    async hesapSiliniyor(telefon) {
      const engel = (m) => new RezervasyonHatasi('degistirilemez', m);
      if (await tesisler.findOne({ 'yetkili.telefon': telefon })) throw engel('Tesis yetkilisi olarak tanımlısınız. Hesabınızın silinebilmesi için tesis yetkisinin platform yönetimi tarafından kaldırılması gerekmektedir.');
      await sosyal.hesap.sil(telefon);
      await sosyalKayitlari.cihazlar.deleteMany({ telefon });
      await sosyalKayitlari.degerler.deleteMany({ tur: 'bilplan', no: { $regex: new RegExp(`_${telefon}$`) } });
    },
  };
}
