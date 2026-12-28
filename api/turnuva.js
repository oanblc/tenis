import { randomInt } from 'node:crypto';

import { HAFTA, musteri } from './ders.js';
import { biri, evetHayir, gun, kimlikNo, liste, metin, nesne, sayi, varsa } from './girdi.js';
import { mesgulSaatler, turnuvaIslemleri } from './ortak.js';

const bicim = biri('kisa', 'dokuz', 'tek-set', 'uc-set');
const AYAR = nesne({
  ad: metin(60), sonKayit: gun, bas: gun, bit: gun, kategoriler: liste(nesne({ id: kimlikNo, ad: metin(30), grup: sayi(1, 8) }), 8), grupKisi: sayi(3, 5), cikan: sayi(1, 2),
  grupBicimi: bicim, elemeBicimi: bicim, grupErteleme: sayi(0, 3), elemeErteleme: sayi(0, 3), ertelemeSaat: sayi(0, 60), varisDakika: sayi(0, 60), beklemeDakika: sayi(0, 60),
  ucret: sayi(0, 1_000_000), ekKural: metin(1000), webde: varsa(evetHayir),
});
const MUSAITLIK = nesne({ hafta: HAFTA, kapaliGunler: liste(gun, 60) });
const ISTEK = nesne({ kategoriId: kimlikNo, musaitlik: MUSAITLIK });
const saat = sayi(0, 23);
const yan = sayi(0, 1);
const SETLER = liste((s) => { const x = liste(sayi(0, 99), 2)(s); return [sayi(0, 99)(x[0]), sayi(0, 99)(x[1])]; }, 3);

/** Turnuva kayıtları, maç programı ve sonuçlar. Kurallar uygulamayla ortaktır. */
export function turnuvalar({ depo, simdi, sirayla, tesis, doluSaatler, yetkilisi }) {
  const kayitlar = depo.koleksiyon('turnuva');
  const kur = (sirala) => turnuvaIslemleri({
    depo, simdi, sirayla: sirala, rastgele: () => randomInt(1_000_000) / 1_000_000, tesisler: () => ({ tesis, doluSaatler }), mesgulSaatler: mesgulSaatler(depo, depo.koleksiyon('rez2'), simdi),
  });
  const oku = kur((is) => is());
  // Maçlar kort tuttuğu için tesisin rezervasyon işlemleriyle aynı sırada ilerler.
  const sirada = (tesisId) => kur((is) => sirayla(tesisId, is));
  const oyuncu = async (id) => sirada((await kayitlar.oku(kimlikNo(id)))?.tesisId ?? 'turnuva').oyuncu;
  const panel = (is) => async (kisi, tesisId, ...a) => { await yetkilisi(kisi, tesisId); return is(tesisId, ...a); };
  /** Tesis yetkilisinin sırayla yürütülen işlemi. */
  const yazan = (ad, ...denetle) => panel((t, ...a) => sirada(t).panel[ad](t, ...denetle.map((d, i) => d(a[i]))));
  const no = kimlikNo;

  const islemler = {
    'turnuva.listele': (kisi) => oku.oyuncu.listele(kisi.telefon),
    'turnuva.getir': (kisi, id) => oku.oyuncu.getir(kisi.telefon, no(id)),
    'turnuva.kaydol': async (kisi, id, istek) => { const i = ISTEK(istek); return (await oyuncu(id)).kaydol({ telefon: kisi.telefon, ad: kisi.ad }, id, i); },
    'turnuva.musaitlikKaydet': async (kisi, id, m) => { const x = MUSAITLIK(m); return (await oyuncu(id)).musaitlikKaydet(kisi.telefon, id, x); },
    'turnuva.cekil': async (kisi, id) => (await oyuncu(id)).cekil(kisi.telefon, id),
    'turnuva.ertelemeSaatleri': (kisi, id, macId) => oku.oyuncu.ertelemeSaatleri(kisi.telefon, no(id), no(macId)),
    'turnuva.ertele': async (kisi, id, macId, yeni, neden) => { const y = nesne({ gun, saat })(yeni); return (await oyuncu(id)).ertele(kisi.telefon, id, no(macId), y, metin(1000)(neden)); },

    'turnuvaPanel.listele': panel((t) => oku.panel.listele(t)),
    'turnuvaPanel.getir': panel((t, id) => oku.panel.getir(t, no(id))),
    'turnuvaPanel.kaydet': yazan('kaydet', (id) => (id === undefined ? null : no(id)), AYAR),
    'turnuvaPanel.iptal': yazan('iptal', no),
    'turnuvaPanel.bitisUzat': yazan('bitisUzat', no, gun),
    'turnuvaPanel.bosKortSaati': panel((t, bas, bit) => oku.panel.bosKortSaati(t, gun(bas), gun(bit))),
    'turnuvaPanel.oyuncuEkle': yazan('oyuncuEkle', no, musteri, ISTEK),
    'turnuvaPanel.onayla': yazan('onayla', no, no),
    'turnuvaPanel.reddet': yazan('reddet', no, metin(500)),
    'turnuvaPanel.cikar': yazan('cikar', no),
    'turnuvaPanel.musaitlikKaydet': yazan('musaitlikKaydet', no, MUSAITLIK),
    'turnuvaPanel.kuraCek': yazan('kuraCek', no, liste(no, 400)),
    'turnuvaPanel.taslakSil': yazan('taslakSil', no),
    'turnuvaPanel.yayimla': yazan('yayimla', no),
    'turnuvaPanel.elemeKur': yazan('elemeKur', no, no),
    'turnuvaPanel.otomatikYerlestir': yazan('otomatikYerlestir', no),
    'turnuvaPanel.macSaatleri': panel((t, id, macId, g) => oku.panel.macSaatleri(t, no(id), no(macId), gun(g))),
    'turnuvaPanel.macTasi': yazan('macTasi', no, no, nesne({ kortId: no, gun, saat }), (k) => (k === undefined ? null : no(k)), metin(1000)),
    'turnuvaPanel.gelisKaydet': yazan('gelisKaydet', no, no, yan, evetHayir),
    'turnuvaPanel.skorKaydet': yazan('skorKaydet', no, no, SETLER),
    'turnuvaPanel.hukmenKaydet': yazan('hukmenKaydet', no, no, biri(0, 1, 'ikisi'), biri('gelmedi', 'birakti')),
    'turnuvaPanel.yedekAl': yazan('yedekAl', no, no, no),
  };
  return {
    islemler, kort: oku.kort, oynananlar: oku.oynananlar, dereceler: oku.dereceler, maclari: oku.maclari,
    /** Hesap silinirken: süren turnuvalardan çekilir. */
    hesap: {
      listele: async (telefon) => { const l = await Promise.all((await kayitlar.hepsi({ kisi: telefon })).map((t) => oku.oyuncu.getir(telefon, t.id))); return l.filter(Boolean); },
      cekil: async (telefon, id) => (await oyuncu(id)).cekil(telefon, id),
    },
  };
}
