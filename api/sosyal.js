import { randomInt } from 'node:crypto';

import { biri, evetHayir, gun, kimlikNo, liste, metin, nesne, sayi, varsa } from './girdi.js';
import { Hata } from './hata.js';
import {
  PAKET_HATIRLATMA_GUN, RezervasyonHatasi, acik, baslangicMs, bildirimMotoru, birGunOnce, bitisi, davetIslemleri, davetliler, gunEkle, hatirlatmaZamani, hesapIslemleri, macBasi, macIslemleri, oncekiAksam, rakipIslemleri, sikayetIslemleri, suresi, takipIslemleri, trSimdi,
} from './ortak.js';
import { anahtarGecerli } from './telefonBildirimi.js';

const DAKIKA_MS = 60_000;
const SAAT_MS = 60 * DAKIKA_MS;
/** Sunucu yeniden başlarken kaçan hatırlatmalar bu süre içinde yine gönderilir. */
const PENCERE_MS = 30 * DAKIKA_MS;
/** Kodların denenerek bulunmasını önler. */
const YANLIS_KOD = { sinir: 10, sure: 10 * DAKIKA_MS };

const kod = (v) => { if (typeof v !== 'string' || !/^\d{6}$/.test(v)) throw new RezervasyonHatasi('gecersiz', 'Lütfen 6 haneli kodu kontrol ediniz.'); return v; };
const taraf = sayi(0, 1);
const bicim = biri('kisa', 'dokuz', 'tek-set', 'uc-set', 'serbest');
const sayilar = (v) => { if (typeof v !== 'string' || !/^[01]{0,1001}$/.test(v)) throw new Hata(400, 'gecersiz'); return v; };
const bos = (oge) => (v) => (v === undefined || v === null ? null : oge(v));
const katilanNo = bos(sayi(0, 50));
const MAC_AYARI = { rakip: metin(60), format: bicim, ilkServis: taraf };
const PROFIL = nesne({
  seviye: sayi(1, 5), sehir: metin(40, 2), semtler: liste(metin(60, 1), 60), vakitler: liste(biri('ici-gunduz', 'ici-aksam', 'sonu-gunduz', 'sonu-aksam'), 4), tanitim: metin(500), gorunur: evetHayir,
});
const SECIM = nesne({ tesisId: kimlikNo, kortId: kimlikNo, gun, saat: sayi(0, 23), sure: sayi(1, 3), tutar: sayi(0, 10_000_000) });
const TEKLIF = nesne({ rakipNo: kimlikNo, secim: SECIM, paylasim: biri('ortak', 'gonderen'), mesaj: metin(500) });
const ARALIK = nesne({ gun, saat: sayi(0, 23), sure: varsa(sayi(1, 3)) });
const paylasimNolari = varsa(liste(kimlikNo, 100));

/** Maç, davet, rakip, takip, şikâyet ve bildirimler. Kurallar uygulamayla ortaktır; burada yalnızca istek denetlenir. */
export function sosyalIslemler({ depo, cekirdek, ders, turnuva, tesisler: tesisKayitlari, paketler, turnuvaKayitlari, turnuvaMaclari, dosyaSil, tesis, doluSaatler, sirayla, simdi, rezervasyonlar, maclar, teklifler, gonderim, yoneticiOlmali, gunuDenetle, tesisAc, yaz = console.error }) {
  const ortak = { depo, simdi, sirayla: (is) => sirayla('sosyal', is), rastgele: () => randomInt(1_000_000) / 1_000_000 };
  const rezler = depo.koleksiyon('rez2');
  const tesisler = () => ({ tesis, doluSaatler });
  const cakisanlar = async (telefon, { gun: g, saat, sure = 1 }) => {
    const [kendi, davetli, maclari, dersleri] = await Promise.all([cekirdek.oyuncu.listele(telefon), davet.listele(telefon), turnuva.kort.oyuncuMaclari(telefon, g), ders.hocaDersleri(telefon)]);
    return [
      ...[...kendi, ...davetli].filter((r) => r.gun === g && acik(r, simdi())).map((r) => ({ ad: r.ders ? `${r.ders.antrenorAd} ile ders` : r.kortAd, yer: r.tesisAd, saat: r.saat, sure: suresi(r) })),
      ...dersleri.filter((r) => r.gun === g && acik(r, simdi())).map((r) => ({ ad: `${r.ad} ile ders`, yer: r.tesisAd, saat: r.saat, sure: suresi(r) })),
      ...maclari.map((m) => ({ ad: m.ad, yer: m.yer, saat: m.saatler[0], sure: m.saatler.length })),
    ].filter((x) => x.saat < saat + sure && x.saat + x.sure > saat).sort((a, b) => a.saat - b.saat);
  };

  const davet = davetIslemleri({ ...ortak, rezler });
  const mac = macIslemleri({ ...ortak, rezler });
  const { servis: rakip, teklifleriKapat } = rakipIslemleri({
    ...ortak, kortDenetle: cekirdek.kortDenetle, kortAyir: cekirdek.kortAyir, rakipEkle: davet.rakipEkle,
    cakisir: async (telefon, s) => (await cakisanlar(telefon, s)).length > 0,
    turnuvaMaclari: turnuva.oynananlar, turnuvaDereceleri: turnuva.dereceler,
  });
  const takip = takipIslemleri({ ...ortak, rezler, tesisler });
  const sikayet = sikayetIslemleri({ ...ortak, engelle: rakip.engelle, teklifleriKapat, yetki: () => {} });

  // Süresi dolan taleplerin saati işlem yapılmadan da boşalır; bunun için dakikada bir bakmak yeterlidir.
  let sonBakis = 0;
  const bosalanlar = async (hemen) => {
    if (!hemen && simdi() - sonBakis < DAKIKA_MS) return [];
    sonBakis = simdi();
    return ortak.sirayla(takip.bosalanlar);
  };
  let dolulukDegisti = false;
  const motor = bildirimMotoru({
    depo, simdi, tesisler, sirayla: (is) => is(), hocalar: ders.hocalar, hocaDersleri: ders.hocaDersleri,
    bosalanlar: () => { const hemen = dolulukDegisti; dolulukDegisti = false; return bosalanlar(hemen); },
  });
  let sira = Promise.resolve();
  /** Bildirimler yanıt beklemeden, sırayla üretilir. */
  const uret = (degisenler) => {
    const ms = simdi();
    sira = sira.then(async () => {
      if ([...degisenler.keys()].some((k) => /^(rez2|kapatma|tesis|tmac|turnuva)_/.test(k))) dolulukDegisti = true;
      await motor.uret(degisenler, ms);
    }).catch((e) => yaz(`Bildirim üretilemedi: ${e.message}`));
  };

  const denemeler = new Map();
  async function kodlu(kisi, is) {
    const an = Date.now();
    const eski = (denemeler.get(kisi.telefon) ?? []).filter((z) => an - z < YANLIS_KOD.sure);
    if (eski.length >= YANLIS_KOD.sinir) throw new RezervasyonHatasi('sinir', 'Çok sayıda hatalı kod girilmiştir. Lütfen 10 dakika sonra tekrar deneyiniz.');
    try {
      return await is();
    } catch (e) {
      if (e instanceof RezervasyonHatasi && e.tur === 'gecersiz') denemeler.set(kisi.telefon, [...eski, an]);
      throw e;
    }
  }
  /** Kişi yalnızca kendi oyuncu ve antrenör bildirimlerini, tesis yetkilisi ayrıca tesisininkileri görür. */
  async function hedefi(kisi, hedef) {
    metin(80, 1)(hedef);
    if (hedef === 'y') { yoneticiOlmali(kisi); return hedef; }
    if (hedef === `o_${kisi.telefon}` || hedef === `a_${kisi.telefon}`) return hedef;
    if (hedef.startsWith('t_')) { await tesisAc(kisi, hedef.slice(2)); return hedef; }
    throw new Hata(403, 'yetkisiz');
  }

  const islemler = {
    'rezervasyon.cakisanlar': (kisi, v) => cakisanlar(kisi.telefon, ARALIK(v)),

    'mac.baslat': (kisi, rezId, a) => mac.baslat(kisi, kimlikNo(rezId), nesne(MAC_AYARI)(a)),
    'mac.serbestBaslat': (kisi, a) => mac.serbestBaslat(kisi, nesne({ ...MAC_AYARI, yer: metin(80) })(a)),
    'mac.katil': (kisi, k) => kodlu(kisi, () => mac.katil(kisi, kod(k))),
    'mac.mac': (kisi, id) => mac.mac(kisi.telefon, kimlikNo(id)),
    'mac.maclar': (kisi) => mac.maclar(kisi.telefon),
    'mac.rezervasyonMaci': (kisi, id) => mac.rezervasyonMaci(kisi.telefon, kimlikNo(id)),
    'mac.skorYaz': (kisi, id, onceki, yeni) => mac.skorYaz(kisi.telefon, kimlikNo(id), sayilar(onceki), sayilar(yeni)),
    'mac.yetkiVer': (kisi, id, no) => mac.yetkiVer(kisi.telefon, kimlikNo(id), katilanNo(no)),
    'mac.rakipBelirle': (kisi, id, no) => mac.rakipBelirle(kisi.telefon, kimlikNo(id), katilanNo(no)),
    'mac.sonucYanitla': (kisi, id, gorulen, yanit) => mac.sonucYanitla(kisi.telefon, kimlikNo(id), sayilar(gorulen), biri('onaylandi', 'itiraz')(yanit)),
    'mac.bitir': (kisi, id) => mac.bitir(kisi.telefon, kimlikNo(id)),
    'mac.yayinla': (kisi, id, a) => mac.yayinla(kisi.telefon, kimlikNo(id), evetHayir(a)),
    'mac.yenidenAc': (kisi, id) => mac.yenidenAc(kisi.telefon, kimlikNo(id)),
    'mac.siraliKaydet': (kisi, id, a) => mac.siraliKaydet(kisi.telefon, kimlikNo(id), nesne({ yontem: biri('herkes', 'kalan'), format: bicim, oyuncular: liste(sayi(1, 1000), 10) })(a)),
    'mac.sirali': (kisi, id) => mac.sirali(kisi.telefon, kimlikNo(id)),
    'mac.siradakiniBaslat': (kisi, id, gorulen, servis) => mac.siradakiniBaslat(kisi.telefon, kimlikNo(id), liste(metin(60), 2)(gorulen), taraf(servis)),

    'davet.durum': (kisi, id) => davet.durum(kisi.telefon, kimlikNo(id)),
    'davet.olustur': (kisi, id) => davet.olustur(kisi.telefon, kimlikNo(id)),
    'davet.cikar': (kisi, id, no) => davet.cikar(kisi.telefon, kimlikNo(id), sayi(1, 1000)(no)),
    'davet.bul': (kisi, k) => kodlu(kisi, () => davet.bul(kod(k))),
    'davet.kabulEt': (kisi, k) => kodlu(kisi, () => davet.kabulEt(kisi, kod(k))),
    'davet.ayril': (kisi, id) => davet.ayril(kisi.telefon, kimlikNo(id)),
    'davet.listele': (kisi) => davet.listele(kisi.telefon),
    'davet.getir': (kisi, id) => davet.getir(kisi.telefon, kimlikNo(id)),

    'rakip.profil': (kisi) => rakip.profil(kisi.telefon),
    'rakip.profilKaydet': (kisi, b) => rakip.profilKaydet(kisi, PROFIL(b)),
    'rakip.oyuncular': (kisi) => rakip.oyuncular(kisi.telefon),
    'rakip.oyuncu': (kisi, no) => rakip.oyuncu(kisi.telefon, kimlikNo(no)),
    'rakip.paylasilanMaclar': (kisi, no) => rakip.paylasilanMaclar(kisi.telefon, kimlikNo(no)),
    'rakip.paylasilabilirMaclar': (kisi) => rakip.paylasilabilirMaclar(kisi.telefon),
    'rakip.aradakiMaclar': (kisi, no) => rakip.aradakiMaclar(kisi.telefon, kimlikNo(no)),
    'rakip.dereceler': (kisi, no) => rakip.dereceler(kisi.telefon, kimlikNo(no)),
    'rakip.paylasilabilirDereceler': (kisi) => rakip.paylasilabilirDereceler(kisi.telefon),
    'rakip.sonucOzetleri': (kisi, idler) => rakip.sonucOzetleri(kisi.telefon, liste(kimlikNo, 50)(idler)),
    'rakip.paylasimDegistir': (kisi, d) => rakip.paylasimDegistir(kisi.telefon, nesne({ ekle: paylasimNolari, cikar: paylasimNolari })(d)),
    'rakip.engelle': (kisi, no) => rakip.engelle(kisi.telefon, kimlikNo(no)),
    'rakip.engelKaldir': (kisi, no) => rakip.engelKaldir(kisi.telefon, kimlikNo(no)),
    'rakip.engelliler': (kisi) => rakip.engelliler(kisi.telefon),
    'rakip.teklifEt': (kisi, v) => { const t = TEKLIF(v); gunuDenetle(t.secim.gun); return rakip.teklifEt(kisi, t); },
    'rakip.teklifler': (kisi) => rakip.teklifler(kisi.telefon),
    'rakip.teklif': (kisi, id) => rakip.teklif(kisi.telefon, kimlikNo(id)),
    'rakip.geriCek': (kisi, id) => rakip.geriCek(kisi.telefon, kimlikNo(id)),
    async 'rakip.yanitla'(kisi, id, yanit) {
      const t = await rakip.teklif(kisi.telefon, kimlikNo(id));
      const is = () => rakip.yanitla(kisi.telefon, id, biri('kabul', 'ret')(yanit));
      // Kabulde kort ayrıldığı için tesisin diğer rezervasyon işlemleri beklenir.
      return t ? sirayla(t.tesisId, is) : is();
    },

    'takip.listele': (kisi) => takip.servis.listele(kisi.telefon),
    'takip.ekle': (kisi, s) => { const v = nesne({ tesisId: kimlikNo, kortId: kimlikNo, gun, saat: sayi(0, 23) })(s); gunuDenetle(v.gun); return takip.servis.ekle(kisi.telefon, v); },
    'takip.birak': (kisi, id) => takip.servis.birak(kisi.telefon, kimlikNo(id)),

    'sikayet.hedef': (kisi, no) => sikayet.oyuncu.hedef(kisi.telefon, kimlikNo(no)),
    'sikayet.gonder': (kisi, no, v) => sikayet.oyuncu.gonder(kisi.telefon, kimlikNo(no), nesne({ neden: biri('davranis', 'gelmedi', 'profil', 'icerik', 'diger'), aciklama: metin(1000), engelle: evetHayir })(v)),

    'bildirim.liste': async (kisi, h) => motor.servis.liste(await hedefi(kisi, h)),
    'bildirim.okundu': async (kisi, h, id) => motor.servis.okundu(await hedefi(kisi, h), kimlikNo(id)),
    'bildirim.hepsiOkundu': async (kisi, h) => motor.servis.hepsiOkundu(await hedefi(kisi, h)),
    'bildirim.ayar': (kisi) => motor.servis.ayar(kisi.telefon),
    'bildirim.izinYaz': (kisi, izin) => motor.servis.izinYaz(kisi.telefon, biri('verildi', 'ertelendi')(izin)),
    'bildirim.iletisimYaz': (kisi, onay) => motor.servis.iletisimYaz(kisi.telefon, evetHayir(onay)),
    'bildirim.grupYaz': (kisi, grup, a) => motor.servis.grupYaz(kisi.telefon, biri('hatirlatma', 'davet', 'teklif', 'mac', 'not')(grup), evetHayir(a)),
    async 'bildirim.cihaz'(kisi, jeton, platform) {
      if (!anahtarGecerli(jeton) || !kisi.oturum) throw new Hata(400, 'gecersiz');
      await gonderim?.kaydet(kisi, jeton, biri('ios', 'android')(platform));
    },

    'yonetim.sikayetler': (kisi) => { yoneticiOlmali(kisi); return sikayet.panel.listele(kisi.telefon); },
    'yonetim.sikayet': (kisi, id) => { yoneticiOlmali(kisi); return sikayet.panel.getir(kisi.telefon, kimlikNo(id)); },
    'yonetim.sikayetSonuclandir': (kisi, id, karar, aciklama) => { yoneticiOlmali(kisi); return sikayet.panel.sonuclandir(kisi.telefon, kimlikNo(id), biri('gecersiz', 'uyari', 'kapat')(karar), metin(1000)(aciklama ?? '')); },
    'yonetim.profilAc': (kisi, id) => { yoneticiOlmali(kisi); return sikayet.panel.profilAc(kisi.telefon, kimlikNo(id)); },
  };

  async function dersHatirlatmalari(hedefler, bugun, geldi) {
    // Ders hatırlatması iptal süresi dolmadan gelir; bu süre en fazla bir haftadır.
    for (const r of await rezervasyonlar.find({ ders: { $exists: true }, kayit: 'onayli', gun: { $gte: gunEkle(bugun, -1), $lte: gunEkle(bugun, 9) } }).toArray()) {
      if (geldi(hatirlatmaZamani(baslangicMs(r.gun, r.saat) - ((r.iptalSaat ?? 0) + 3) * SAAT_MS))) hedefler.add(`o_${r.telefon}`);
      if (!geldi(oncekiAksam(r.gun)) && r.gun > bugun) continue;
      const t = await tesisKayitlari.findOne({ _id: r.tesisId });
      const hoca = t?.antrenorler?.find((h) => h.id === r.ders.antrenorId);
      if (hoca && (geldi(oncekiAksam(r.gun)) || geldi(baslangicMs(r.gun, bitisi(r))))) hedefler.add(`a_${hoca.telefon}`);
      if (t && geldi(baslangicMs(r.gun, t.kapanis))) hedefler.add(`t_${t._id}`);
    }
    if (geldi(baslangicMs(bugun, 10))) for (const p of await paketler.find({ kayit: 'aktif', sonGun: { $in: PAKET_HATIRLATMA_GUN.map((n) => gunEkle(bugun, n)) } }).toArray()) hedefler.add(`o_${p.telefon}`);
  }
  async function turnuvaHatirlatmalari(hedefler, bugun, geldi) {
    for (const m of await turnuvaMaclari.find({ 'yer.gun': { $gte: bugun, $lte: gunEkle(bugun, 2) } }).toArray()) {
      const bas = macBasi(m);
      if (m.sonuc || !(geldi(birGunOnce(bas)) || geldi(hatirlatmaZamani(bas - 2 * SAAT_MS)))) continue;
      for (const b of await turnuvaKayitlari.find({ _id: { $in: m.oyuncular } }).toArray()) hedefler.add(`o_${b.telefon}`);
    }
  }

  /** Saati gelen hatırlatmaların kime ait olduğu; metinleri ve yinelenmeyi bildirim kuralları belirler. */
  async function hatirlatilacaklar() {
    const ms = simdi();
    const bugun = trSimdi(ms).gun;
    const geldi = (z) => z <= ms && z > ms - PENCERE_MS;
    const hedefler = new Set();
    const herkes = async (r) => { for (const t of [r.telefon, ...(await davetliler(depo)(r._id)).map((d) => d.telefon)]) if (t) hedefler.add(`o_${t}`); };
    for (const r of await rezervasyonlar.find({ kayit: 'onayli', gun: { $gte: bugun, $lte: gunEkle(bugun, 1) } }).toArray()) if (!r.ders && geldi(hatirlatmaZamani(baslangicMs(r.gun, r.saat) - 2 * SAAT_MS))) await herkes(r);
    await dersHatirlatmalari(hedefler, bugun, geldi);
    await turnuvaHatirlatmalari(hedefler, bugun, geldi);
    for (const r of await rezervasyonlar.find({ kayit: 'bekliyor', gun: { $gte: gunEkle(bugun, -1) } }).toArray()) {
      if (r.sonYanit && geldi(r.sonYanit)) await herkes(r);
      const uyari = Number(await depo.oku(`bilplan_talepuyari_${r._id}`));
      if (uyari && geldi(uyari)) hedefler.add(`t_${r.tesisId}`);
    }
    for (const t of await teklifler.find({ durum: 'bekliyor', sonYanit: { $gt: ms - PENCERE_MS, $lte: ms } }).toArray()) hedefler.add(`o_${t.gonderen.telefon}`);
    // Son 12 saat uyarısı sessiz saatlere denk gelirse 11 saate kadar öne alınır.
    for (const m of await maclar.find({ sureSonu: { $gt: ms - 36 * SAAT_MS - PENCERE_MS, $lte: ms - 25 * SAAT_MS } }).toArray()) {
      if (!geldi(hatirlatmaZamani(m.sureSonu + 36 * SAAT_MS))) continue;
      for (const t of [m.rakipTelefon, ...(m.taraflar ?? []).map((k) => k.telefon)]) if (t) hedefler.add(`o_${t}`);
    }
    return hedefler;
  }

  const izle = (is) => depo.izle(is, uret);
  const oyuncuServisi = { listele: cekirdek.oyuncu.listele, iptal: (...a) => izle(() => cekirdek.oyuncu.iptal(...a)) };
  // Tesisin aynı anda verdiği yanıt ezilmesin diye bu kayıtların yalnızca adı, numarası ve paketin durumu yazılır.
  const KISMI = { rez2: rezervasyonlar, paket: paketler, turnuvakayit: turnuvaKayitlari };
  const kismiYaz = (k, durum) => ({ id, telefon, ad, kayit }) => k.updateOne({ _id: id }, { $set: { telefon, ad, ...(durum ? { kayit } : {}) } });
  const hesapDepo = { ...depo, koleksiyon: (ad) => (Object.hasOwn(KISMI, ad) ? { ...depo.koleksiyon(ad), yaz: kismiYaz(KISMI[ad], ad === 'paket') } : depo.koleksiyon(ad)) };
  const hesap = hesapIslemleri({
    ...ortak, depo: hesapDepo, roller: async (telefon) => ({ antrenor: !(await ders.ayrilabilir(telefon)) }), oyuncu: oyuncuServisi, takip: takip.servis, dosyaSil,
    ders: { ...ders.hesap, talebiGeriCek: (...a) => izle(() => ders.hesap.talebiGeriCek(...a)) },
    turnuva: { ...turnuva.hesap, cekil: (...a) => izle(() => turnuva.hesap.cekil(...a)) },
    davet: { ...davet, ayril: (...a) => izle(() => davet.ayril(...a)) },
    rakip: { ...rakip, yanitla: (...a) => izle(() => rakip.yanitla(...a)), geriCek: (...a) => izle(() => rakip.geriCek(...a)) },
  });

  return {
    islemler, izle, hesap, mac, cakisanlar,
    /** Dakikada bir çalışır; uygulama kapalıyken de hatırlatmalar gönderilir. */
    async hatirlat() {
      for (const h of await hatirlatilacaklar()) await motor.hatirlat(h);
      // Hatırlatılacak kimse yoksa da süresi dolan taleplerin saatini bekleyenlere haber verilir.
      await motor.bosalaniBildir(simdi());
      await gonderim?.bekleyenler();
      await gonderim?.sonuclariDenetle();
    },
    /** Yalnızca denemelerde: üretilmekte olan bildirimleri bekler. */
    bekle: () => sira,
  };
}
