import { randomUUID } from 'node:crypto';

import { biri, gun, kimlikNo, kismi, metin, sayi } from './girdi.js';
import { haberIslemleri } from './haber.js';
import { Hata } from './hata.js';
import { bitisi, durumu, gunListesi, suresi, trSimdi } from './ortak.js';

const GUN_MS = 86_400_000;
const SAYFA = 50;
const EN_UZUN_RAPOR = 366;
const DURUMLAR = ['bekliyor', 'onayli', 'tamamlandi', 'iptal', 'reddedildi', 'suresi-doldu'];

const gunMs = (g) => Date.parse(`${g}T00:00:00Z`);
const gunEkle = (g, n) => new Date(gunMs(g) + n * GUN_MS).toISOString().slice(0, 10);
const gunSayisi = (bas, bit) => Math.round((gunMs(bit) - gunMs(bas)) / GUN_MS) + 1;
const kacis = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const ESLER = ['iıİI', 'sşSŞ', 'cçCÇ', 'gğGĞ', 'oöOÖ', 'uüUÜ'];
/** Büyük ve küçük harf ile Türkçe harf ayırmadan arar: "isik" yazan "Işık" kaydını bulur. */
export const aramaKalibi = (yazi) => new RegExp([...yazi.trim()].map((c) => { const es = ESLER.find((e) => e.includes(c)) ?? c.toLowerCase() + c.toUpperCase(); return es[0] === es[1] ? kacis(c) : `[${es}]`; }).join(''));
/** Listelerde numaranın yalnızca son iki hanesi görünür; tamamı kişinin sayfasında açılır ve bu işlem kaydedilir. */
const gizle = (t) => (t ? `${t.slice(0, 3)} ••• •• ${t.slice(-2)}` : '');

/** Verilen günlerin rezervasyonlarını tesislere, günlere ve saatlere göre toplar. */
export function raporla({ rezervasyonlar, tesisler, bas, bit, ms }) {
  const bos = () => ({ toplam: 0, gerceklesen: 0, bekleyen: 0, oyuncuIptal: 0, tesisIptal: 0, reddedilen: 0, yanitsiz: 0, saat: 0, tutar: 0, telefonla: 0 });
  const toplam = bos();
  const gunler = Array.from({ length: gunSayisi(bas, bit) }, (_, i) => ({ gun: gunEkle(bas, i), adet: 0 }));
  const saatler = Array.from({ length: 24 }, (_, saat) => ({ saat, adet: 0 }));
  const satirlar = new Map(tesisler.map((t) => [t._id, { id: t._id, ad: t.ad, yer: `${t.semt}, ${t.sehir}`, ...bos() }]));
  for (const r of rezervasyonlar) {
    if (r.gun < bas || r.gun > bit || !satirlar.has(r.tesisId)) continue;
    const d = durumu(r, ms);
    const gecerli = d === 'onayli' || d === 'tamamlandi';
    for (const x of [toplam, satirlar.get(r.tesisId)]) {
      x.toplam++;
      if (r.kaynak === 'telefon') x.telefonla++;
      if (gecerli) { x.gerceklesen++; x.saat += suresi(r); x.tutar += r.tutar ?? 0; }
      if (d === 'bekliyor') x.bekleyen++;
      if (d === 'iptal') x[r.iptalEden === 'tesis' ? 'tesisIptal' : 'oyuncuIptal']++;
      if (d === 'reddedildi') x.reddedilen++;
      if (d === 'suresi-doldu') x.yanitsiz++;
    }
    if (!gecerli) continue;
    gunler[gunSayisi(bas, r.gun) - 1].adet++;
    for (let s = r.saat; s < bitisi(r); s++) saatler[s].adet++;
  }
  for (const t of tesisler) {
    const satir = satirlar.get(t._id);
    // Tesis dönem içinde eklendiyse doluluk, eklendiği günden itibaren hesaplanır.
    const ilk = t.kayit ? trSimdi(t.kayit.getTime()).gun : bas;
    const acikGun = Math.max(0, gunSayisi(ilk > bas ? ilk : bas, bit));
    const kapasite = acikGun * t.kortlar.length * (t.kapanis - t.acilis);
    satir.doluluk = kapasite > 0 ? Math.min(100, Math.round((satir.saat / kapasite) * 100)) : null;
  }
  return { bas, bit, toplam, gunler, saatler, tesisler: [...satirlar.values()].sort((a, b) => b.gerceklesen - a.gerceklesen || a.ad.localeCompare(b.ad, 'tr')) };
}

export const yonetimDizinleri = ({ kayitlar }) => kayitlar.createIndex({ zaman: -1 });

/** Platform yönetiminin web paneli. Oturumun yöneticiye ait olduğu çağrılmadan önce denetlenir. */
export function yonetim({ kisiler, oturumlar, tesisler, rezervasyonlar, kayitlar, haberler, turnuvalar, tesisIslem, oturumMs, simdi = Date.now }) {
  const bugun = () => trSimdi(simdi()).gun;
  const kaydet = (kisi, islem, hedef = '', ayrinti = '') => kayitlar.insertOne({ _id: randomUUID(), zaman: new Date(simdi()), yonetici: kisi.ad, islem, hedef, ayrinti });
  const tesisOku = async (id) => {
    const d = await tesisler.findOne({ _id: kimlikNo(id) });
    if (!d) throw new Hata(404, 'yok');
    return d;
  };
  const kisiOku = async (id) => {
    const k = await kisiler.findOne({ _id: kimlikNo(id) });
    if (!k) throw new Hata(404, 'yok');
    return k;
  };
  const tesisSatiri = (d) => ({ id: d._id, ad: d.ad, semt: d.semt, sehir: d.sehir, durum: d.dogrulama.durum, yetkili: d.yetkili.ad, kort: d.kortlar.length, kayit: d.kayit });
  const rezSatiri = (r) => ({ id: r._id, ad: r.ad, tesisId: r.tesisId, tesisAd: r.tesisAd, kortAd: r.kortAd, gun: r.gun, saat: r.saat, bit: bitisi(r), tutar: r.tutar, kod: r.kod, kaynak: r.kaynak, durum: durumu(r, simdi()), iptalEden: r.iptalEden });
  const sayfaNo = sayi(1, 10_000);
  const donem = (bas, bit) => {
    gun(bas); gun(bit);
    if (bas > bit || gunSayisi(bas, bit) > EN_UZUN_RAPOR) throw new Hata(400, 'gecersiz');
    return { gun: { $gte: bas, $lte: bit } };
  };

  const islemler = {
    ...haberIslemleri({ haberler, turnuvalar, kaydet, simdi }),
    async ozet() {
      const g = bugun();
      const bas = gunEkle(g, -29);
      const [kisi, yeniKisi, hepsi, rez] = await Promise.all([
        kisiler.countDocuments({}), kisiler.countDocuments({ kayit: { $gte: new Date(simdi() - 7 * GUN_MS) } }),
        tesisler.find({}).sort({ kayit: -1 }).toArray(), rezervasyonlar.find(donem(bas, gunEkle(g, 13))).toArray(),
      ]);
      const r = raporla({ rezervasyonlar: rez, tesisler: hepsi, bas, bit: g, ms: simdi() });
      const sayim = (durum) => hepsi.filter((t) => t.dogrulama.durum === durum).length;
      return {
        kisi, yeniKisi, yayinda: sayim('onayli'), bekleyen: sayim('bekliyor'), duzeltme: sayim('duzeltme'),
        bugun: r.gunler.at(-1).adet, yaklasan: rez.filter((x) => x.gun > g && durumu(x, simdi()) === 'onayli').length,
        gunler: r.gunler, bekleyenler: hepsi.filter((t) => t.dogrulama.durum === 'bekliyor').map(tesisSatiri),
      };
    },
    bekleyen: async (kisi) => ({ tesisler: await tesisler.countDocuments({ 'dogrulama.durum': 'bekliyor' }), sikayetler: (await tesisIslem(kisi, 'yonetim.sikayetler', [])).filter((s) => !s.karar).length }),

    sikayetler: (kisi) => tesisIslem(kisi, 'yonetim.sikayetler', []),
    async sikayet(kisi, id) {
      const s = await tesisIslem(kisi, 'yonetim.sikayet', [id]);
      if (!s) throw new Hata(404, 'yok');
      await kaydet(kisi, 'Şikâyet görüntülendi', id);
      return s;
    },
    async sikayetSonuclandir(kisi, id, karar, aciklama) {
      await tesisIslem(kisi, 'yonetim.sikayetSonuclandir', [id, karar, aciklama]);
      await kaydet(kisi, { gecersiz: 'Şikâyette ihlal bulunmadı', uyari: 'Oyuncu uyarıldı', kapat: 'Oyuncu profili kapatıldı' }[karar], id, (aciklama ?? '').trim());
    },
    async profilAc(kisi, id) {
      await tesisIslem(kisi, 'yonetim.profilAc', [id]);
      await kaydet(kisi, 'Oyuncu profili yeniden açıldı', id);
    },

    tesisler: async () => (await tesisler.find({}).sort({ kayit: -1 }).toArray()).map(tesisSatiri),
    async tesis(_, id) {
      const d = await tesisOku(id);
      const rez = await rezervasyonlar.find({ tesisId: d._id }).toArray();
      const yetkili = await kisiler.findOne({ telefon: d.yetkili.telefon });
      const { ad, semt, sehir, adres, nokta, iletisimAd, iletisimTelefon, acilis, kapanis, aksam, onay, kortlar, dogrulama, kayit } = d;
      return {
        id: d._id, ad, semt, sehir, adres, nokta, iletisimAd, iletisimTelefon, acilis, kapanis, aksam, onay, kortlar, dogrulama, kayit,
        yetkili: { ...d.yetkili, id: yetkili?._id ?? null },
        toplam: rez.length, yaklasan: rez.filter((r) => r.gun >= bugun() && ['bekliyor', 'onayli'].includes(durumu(r, simdi()))).length,
      };
    },
    async tesisOnayla(kisi, id) {
      const d = await tesisOku(id);
      if (d.dogrulama.durum === 'onayli') return;
      await tesisIslem(kisi, 'yonetim.onayla', [id]);
      await kaydet(kisi, 'Tesis yayımlandı', d.ad);
    },
    /** Yayındaki tesiste kullanılırsa tesis yayından kalkar; alınmış rezervasyonlar geçerli kalır. */
    async duzeltmeIste(kisi, id, neden) {
      const d = await tesisOku(id);
      await tesisIslem(kisi, 'yonetim.duzeltmeIste', [id, neden]);
      await kaydet(kisi, d.dogrulama.durum === 'onayli' ? 'Tesis yayından kaldırıldı' : 'Düzeltme istendi', d.ad, neden.trim());
    },

    async kullanicilar(_, ara, sayfa) {
      const yazi = metin(60)(ara).trim();
      const rakam = yazi.replace(/\D/g, '').replace(/^90(?=5)|^0/, '');
      const sorgu = !yazi ? {} : /\p{L}/u.test(yazi) ? { ad: { $regex: aramaKalibi(yazi) } } : { telefon: { $regex: new RegExp(rakam || '^$') } };
      const [toplam, satirlar] = await Promise.all([
        kisiler.countDocuments(sorgu),
        kisiler.find(sorgu).sort({ kayit: -1 }).skip((sayfaNo(sayfa) - 1) * SAYFA).limit(SAYFA).toArray(),
      ]);
      const telefonlar = satirlar.map((k) => k.telefon);
      const [rez, tes] = await Promise.all([rezervasyonlar.find({ telefon: { $in: telefonlar } }).toArray(), tesisler.find({ 'yetkili.telefon': { $in: telefonlar } }).toArray()]);
      return {
        toplam, sayfaBoyu: SAYFA,
        satirlar: satirlar.map((k) => ({
          id: k._id, ad: k.ad, telefon: gizle(k.telefon), kayit: k.kayit,
          rezervasyon: rez.filter((r) => r.telefon === k.telefon).length, tesis: tes.find((t) => t.yetkili.telefon === k.telefon)?.ad ?? null,
        })),
      };
    },
    async kullanici(kisi, id) {
      const k = await kisiOku(id);
      const [oturum, rez, tes] = await Promise.all([
        oturumlar.find({ telefon: k.telefon, tur: 'oturum', bitis: { $gt: new Date(simdi()) } }).toArray(),
        rezervasyonlar.find({ telefon: k.telefon }).toArray(), tesisler.findOne({ 'yetkili.telefon': k.telefon }),
      ]);
      await kaydet(kisi, 'Kullanıcı bilgileri görüntülendi', k._id);
      return {
        id: k._id, ad: k.ad, telefon: k.telefon, kayit: k.kayit, tesis: tes && { id: tes._id, ad: tes.ad }, oturum: oturum.length,
        sonKullanim: oturum.length ? new Date(Math.max(...oturum.map((o) => o.bitis.getTime())) - oturumMs) : null,
        toplam: rez.length, rezervasyonlar: rez.sort((a, b) => b.gun.localeCompare(a.gun) || b.saat - a.saat).slice(0, SAYFA).map(rezSatiri),
      };
    },
    async oturumlariKapat(kisi, id) {
      const k = await kisiOku(id);
      await oturumlar.deleteMany({ telefon: k.telefon, tur: 'oturum' });
      await kaydet(kisi, 'Kullanıcının oturumları kapatıldı', k._id);
    },

    async rezervasyonlar(_, filtre, sayfa) {
      const f = kismi({ bas: gun, bit: gun, tesisId: kimlikNo, durum: biri(...DURUMLAR) })(filtre);
      const sorgu = { ...donem(f.bas ?? bugun(), f.bit ?? gunListesi(simdi()).at(-1)), ...(f.tesisId ? { tesisId: f.tesisId } : {}) };
      const hepsi = (await rezervasyonlar.find(sorgu).toArray()).map(rezSatiri).filter((r) => !f.durum || r.durum === f.durum)
        .sort((a, b) => a.gun.localeCompare(b.gun) || a.saat - b.saat);
      const i = (sayfaNo(sayfa) - 1) * SAYFA;
      return { toplam: hepsi.length, sayfaBoyu: SAYFA, satirlar: hepsi.slice(i, i + SAYFA) };
    },
    async rapor(_, bas, bit) {
      const [rez, tes] = await Promise.all([rezervasyonlar.find(donem(bas, bit)).toArray(), tesisler.find({}).toArray()]);
      return raporla({ rezervasyonlar: rez, tesisler: tes, bas, bit, ms: simdi() });
    },
    async kayitlar(_, sayfa) {
      const [toplam, satirlar] = await Promise.all([kayitlar.countDocuments({}), kayitlar.find({}).sort({ zaman: -1 }).skip((sayfaNo(sayfa) - 1) * SAYFA).limit(SAYFA).toArray()]);
      return { toplam, sayfaBoyu: SAYFA, satirlar: satirlar.map(({ _id, ...k }) => ({ id: _id, ...k })) };
    },
  };

  return {
    giris: (kisi) => kaydet(kisi, 'Panele giriş yapıldı'),
    async islem(kisi, ad, args) {
      if (typeof ad !== 'string' || !Object.hasOwn(islemler, ad) || !Array.isArray(args) || args.length > 5) throw new Hata(400, 'gecersiz');
      return (await islemler[ad](kisi, ...args)) ?? null;
    },
  };
}
