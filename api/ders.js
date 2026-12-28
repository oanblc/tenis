import { biri, evetHayir, gun, kimlikNo, liste, metin, nesne, sayi, varsa } from './girdi.js';
import { Hata } from './hata.js';
import { adSade, antrenorIslemleri, dersIslemleri, gunEkle, kadroIslemleri, paketIptalMetni, telefonGecerli, trSimdi } from './ortak.js';

const saat = sayi(0, 24);
/** Haftanın yedi günü; çalışılmayan gün null. */
export const HAFTA = liste((g) => (g === null ? null : nesne({ bas: saat, bit: saat })(g)), 7);
const SECIM = nesne({ tesisId: kimlikNo, ders: sayi(1, 100), antrenorId: kimlikNo });
const ODEME = (v) => (v === undefined || v === null ? null : biri('Nakit', 'Kart', 'Havale')(v));
const PLAN = nesne({ aktarilan: liste(kimlikNo, 100), iptal: liste(kimlikNo, 100) });
const KATILIM = biri('geldi', 'gelmedi');
export const musteri = (v) => {
  const m = nesne({ telefon: metin(10), ad: metin(60, 2) })(v);
  if (m.telefon && !telefonGecerli(m.telefon)) throw new Hata(400, 'gecersiz');
  return { ...m, ad: adSade(m.ad) };
};
const ANTRENOR = nesne({ id: varsa(kimlikNo), ad: metin(60), telefon: metin(10) });

/**
 * Antrenörler, ders paketleri ve dersler. Kurallar uygulamayla ortaktır.
 * rezYaz: rezervasyonu yazar ve gerekiyorsa oyuncuya SMS gönderir. smsGonder: bildirim ulaşmayan oyuncuya SMS gönderir.
 */
export function dersler({ depo, simdi, sirayla, tesis, tesisler, doluSaatler, ekle, rezYaz, smsGonder, yetkilisi, gunuDenetle, mesgulSaatler }) {
  const paketler = depo.koleksiyon('paket');
  const rezler = depo.koleksiyon('rez2');
  const json = async (anahtar) => JSON.parse((await depo.oku(anahtar)) ?? 'null');
  const yaz = (anahtar, deger) => depo.yaz(anahtar, JSON.stringify(deger));

  const hocalar = async (tesisId) => (await tesisler.findOne({ _id: tesisId }))?.antrenorler ?? [];
  const hocalarYaz = async (tesisId, son) => {
    const eski = await hocalar(tesisId);
    await tesisler.updateOne({ _id: tesisId }, { $set: { antrenorler: son } });
    depo.not(`hocalar_${tesisId}`, eski, son);
  };
  const hocaliklar = async (telefon) => {
    if (!telefon) return [];
    const liste_ = await tesisler.find({ 'antrenorler.telefon': telefon }).sort({ kayit: 1 }).toArray();
    return liste_.flatMap((t) => t.antrenorler.filter((a) => a.telefon === telefon).map((a) => ({ tesisId: t._id, tesisAd: t.ad, antrenorId: a.id })));
  };
  const hocaTelefonu = async (tesisId, antrenorId) => (await hocalar(tesisId)).find((h) => h.id === antrenorId)?.telefon;
  const calisma = (tesisId, antrenorId) => json(`hocasaat_${tesisId}_${antrenorId}`);
  const izinOku = async (telefon) => ((await json(`izin_${telefon}`)) ?? []).filter((i) => i.bit >= trSimdi(simdi()).gun);
  const izinYaz = (telefon, izinler) => yaz(`izin_${telefon}`, izinler.length > 0 ? izinler : null);
  const notOku = async (dersId) => { const n = await json(`dersnotu_${dersId}`); return n?.metin ? n : null; };
  const notYaz = (dersId, n) => yaz(`dersnotu_${dersId}`, n);
  const gunuGecmisDegil = (g) => { if (g < trSimdi(simdi()).gun || g > gunEkle(trSimdi(simdi()).gun, 366)) throw new Hata(400, 'gecersiz'); return g; };

  const ic = {
    simdi, tesisler: () => ({ tesis, doluSaatler }), notOku, ekle,
    // Paket iptalinde öğrenci dersleri için ayrı ayrı değil, paketi için tek SMS alır.
    rezler: { ...rezler, yaz: async (r) => ((await paketler.oku(r.ders?.paketId))?.kayit === 'iptal' ? rezler.yaz(r) : rezYaz(r, await rezler.oku(r.id))) },
    paketler: {
      ...paketler,
      async yaz(p) {
        const eski = await paketler.oku(p.id);
        await paketler.yaz(p);
        if (p.kayit === 'iptal' && eski?.kayit !== 'iptal') await smsGonder(p.tesisId, p.telefon, paketIptalMetni(p));
      },
    },
    ayniHoca: async (tesisId, antrenorId) => hocaliklar(await hocaTelefonu(tesisId, antrenorId)),
    calisma, hocaTelefonu, mesgulSaatler,
    antrenorIzinleri: async (tesisId, antrenorId) => { const t = await hocaTelefonu(tesisId, antrenorId); return t ? izinOku(t) : []; },
  };
  const kur = (sirala) => dersIslemleri({ ...ic, sirayla: sirala });
  const oku = kur((is) => is());
  /** İşlemi, tesisin rezervasyon ve paket işlemleriyle aynı sıraya alır. */
  const sirada = (tesisId) => kur((is) => sirayla(tesisId, is));
  /** Antrenör birden çok tesiste çalışabildiği için ders ayıran işlemler ayrıca kendi aralarında sıralanır. */
  const dersSirasinda = (tesisId) => kur((is) => sirayla('ders', () => sirayla(tesisId, is)));
  const paketinki = async (id) => (await paketler.oku(kimlikNo(id)))?.tesisId ?? 'ders';

  const hocaIci = { ...ic, hocaliklar, notYaz, calismaYaz: (tesisId, antrenorId, h) => yaz(`hocasaat_${tesisId}_${antrenorId}`, h), izinOku, izinYaz };
  const hocaKur = (ad) => antrenorIslemleri({ ...hocaIci, sirayla: (is) => sirayla(ad, is) });
  const hoca = antrenorIslemleri({ ...hocaIci, sirayla: (is) => is() });
  const dersinki = async (id) => (await rezler.oku(kimlikNo(id)))?.tesisId ?? 'ders';

  const kadro = kadroIslemleri({ simdi, sirayla, rezler, paketler, tesis, hocalar, hocalarYaz, calisma, izinOku, izinYaz });
  const panel = (is) => async (kisi, tesisId, ...a) => { await yetkilisi(kisi, tesisId); return is(tesisId, ...a); };

  const islemler = {
    'ders.paketler': (kisi) => oku.oyuncu.paketler(kisi.telefon),
    'ders.paket': (kisi, id) => oku.oyuncu.paket(kisi.telefon, kimlikNo(id)),
    'ders.talepEt': (kisi, v) => { const s = SECIM(v); return sirada(s.tesisId).oyuncu.talepEt({ telefon: kisi.telefon, ad: kisi.ad }, s); },
    'ders.talebiGeriCek': async (kisi, id) => sirada(await paketinki(id)).oyuncu.talebiGeriCek(kisi.telefon, id),
    'ders.uygunSaatler': (kisi, id, g) => { gunuDenetle(gun(g)); return oku.oyuncu.uygunSaatler(kisi.telefon, kimlikNo(id), g); },
    'ders.dersAyir': async (kisi, id, g, s) => { gunuDenetle(gun(g)); return dersSirasinda(await paketinki(id)).oyuncu.dersAyir(kisi.telefon, id, g, sayi(0, 23)(s)); },
    'ders.uzatmaIste': async (kisi, id) => sirada(await paketinki(id)).oyuncu.uzatmaIste(kisi.telefon, id),
    'ders.antrenorNotu': (kisi, id) => oku.oyuncu.antrenorNotu(kisi.telefon, kimlikNo(id)),

    'panel.antrenorler': panel((t) => kadro.antrenorler(t)),
    'panel.antrenorKaydet': panel((t, a) => { const { id, ad, telefon } = ANTRENOR(a); return kadro.antrenorKaydet(t, { ...(id ? { id } : {}), ad: adSade(ad), telefon }); }),
    'panel.antrenorCikar': panel((t, id) => kadro.antrenorCikar(t, kimlikNo(id))),

    'dersPanel.paketler': panel((t) => oku.panel.paketler(t)),
    'dersPanel.paket': panel((t, id) => oku.panel.paket(t, kimlikNo(id))),
    'dersPanel.tanimla': panel((t, id, antrenorId, odeme) => sirada(t).panel.tanimla(t, kimlikNo(id), kimlikNo(antrenorId), ODEME(odeme))),
    'dersPanel.dogrudanTanimla': async (kisi, m, v, odeme) => { const s = SECIM(v); await yetkilisi(kisi, s.tesisId); return sirada(s.tesisId).panel.dogrudanTanimla(musteri(m), s, ODEME(odeme)); },
    'dersPanel.reddet': panel((t, id) => sirada(t).panel.reddet(t, kimlikNo(id))),
    'dersPanel.odemeAl': panel((t, id, odeme) => sirada(t).panel.odemeAl(t, kimlikNo(id), biri('Nakit', 'Kart', 'Havale')(odeme))),
    'dersPanel.uzat': panel((t, id, n) => sirada(t).panel.uzat(t, kimlikNo(id), sayi(1, 730)(n))),
    'dersPanel.uzatmayiReddet': panel((t, id) => sirada(t).panel.uzatmayiReddet(t, kimlikNo(id))),
    'dersPanel.aktarmaPlani': panel((t, id, a) => oku.panel.aktarmaPlani(t, kimlikNo(id), kimlikNo(a))),
    'dersPanel.antrenorDegistir': panel((t, id, a, plan) => dersSirasinda(t).panel.antrenorDegistir(t, kimlikNo(id), kimlikNo(a), PLAN(plan))),
    'dersPanel.iptal': panel((t, id) => sirada(t).panel.iptal(t, kimlikNo(id))),
    'dersPanel.isaretlenecek': panel((t) => oku.panel.isaretlenecek(t)),
    'dersPanel.katilim': panel((t, id, k) => sirada(t).panel.katilim(t, kimlikNo(id), KATILIM(k))),
    'dersPanel.iade': panel((t, id) => sirada(t).panel.iade(t, kimlikNo(id))),

    'antrenor.tesisler': (kisi) => hoca.tesisler(kisi.telefon),
    'antrenor.program': (kisi) => hoca.program(kisi.telefon),
    'antrenor.ders': (kisi, id) => hoca.ders(kisi.telefon, kimlikNo(id)),
    'antrenor.katilim': async (kisi, id, k) => hocaKur(await dersinki(id)).katilim(kisi.telefon, id, KATILIM(k)),
    'antrenor.saatler': (kisi) => hoca.saatler(kisi.telefon),
    'antrenor.saatKaydet': (kisi, tesisId, h) => hocaKur(kimlikNo(tesisId)).saatKaydet(kisi.telefon, tesisId, HAFTA(h)),
    'antrenor.izinler': (kisi) => hoca.izinler(kisi.telefon),
    'antrenor.izinEkle': (kisi, v) => { const { bas, bit } = nesne({ bas: gun, bit: gun })(v); return hocaKur(`hoca_${kisi.telefon}`).izinEkle(kisi.telefon, { bas: gunuGecmisDegil(bas), bit }); },
    'antrenor.izinKaldir': (kisi, bas) => hocaKur(`hoca_${kisi.telefon}`).izinKaldir(kisi.telefon, gun(bas)),
    'antrenor.notKaydet': async (kisi, id, n) => hocaKur(await dersinki(id)).notKaydet(kisi.telefon, id, nesne({ metin: metin(1000), paylasildi: evetHayir })(n)),
  };
  return {
    islemler, hocalar, hocaliklar, hocaTelefonu,
    /** Süren paketi olan ya da tesisin paket sunabilmesi için gereken antrenör kaydından ayrılamaz. */
    async ayrilabilir(telefon) {
      for (const y of await hocaliklar(telefon)) if (await kadro.cikarmaEngeli(y.tesisId, y.antrenorId)) return false;
      return true;
    },
    async ayril(telefon) { for (const y of await hocaliklar(telefon)) await kadro.antrenorCikar(y.tesisId, y.antrenorId); },
    hocaDersleri: async (telefon) => rezler.hepsi({ hoca: await hocaliklar(telefon) }),
    /** Hesap silinirken: yanıtlanmamış talepler geri çekilir. */
    hesap: { paketler: oku.oyuncu.paketler, talebiGeriCek: async (telefon, id) => sirada(await paketinki(id)).oyuncu.talebiGeriCek(telefon, id) },
  };
}
