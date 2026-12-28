import { readFile, readdir } from 'node:fs/promises';

import { Hata } from './hata.js';
import { istemciAdresi } from './smsSinir.js';

const TURLER = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', svg: 'image/svg+xml', ttf: 'font/ttf' };
const BASLIKLAR = {
  'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex, nofollow',
  'Strict-Transport-Security': 'max-age=31536000', 'Cache-Control': 'no-cache',
};
/** __Host- ön eki, çerezin yalnızca bu adrese ve yalnızca şifreli bağlantıyla gönderilmesini sağlar. */
const CEREZ = '__Host-yonetim';
const cerezYaz = (deger, sn) => `${CEREZ}=${deger}; Path=/; Max-Age=${sn}; Secure; HttpOnly; SameSite=Strict`;
const cerezOku = (istek) => new RegExp(`(?:^|; )${CEREZ}=([\\w-]+)`).exec(istek.headers.cookie ?? '')?.[1];

export async function panelDosyalari(klasor = new URL('./panel/', import.meta.url)) {
  const adlar = (await readdir(klasor)).filter((ad) => Object.hasOwn(TURLER, ad.split('.').at(-1)));
  return new Map(await Promise.all(adlar.map(async (ad) => [ad, await readFile(new URL(ad, klasor))])));
}

/** /yonetim altındaki panel dosyaları ve uçları. [kod, veri, ek başlıklar] döner; veri Buffer ise dosyadır. */
export function yonetimSunucusu({ kimlik, yonetim, dosyalar, oturumSn }) {
  const uclar = {
    'POST kod': async (_, v, istek) => [200, await kimlik.yonetimKodu(v.telefon, istemciAdresi(istek))],
    async 'POST giris'(_, v) {
      const y = await kimlik.yonetimGirisi(v.telefon, v.kod);
      if (y.sonuc !== 'tamam') return [200, { sonuc: y.sonuc }];
      await yonetim.giris(y.kisi);
      return [200, { sonuc: 'tamam', ad: y.kisi.ad }, { 'Set-Cookie': cerezYaz(y.jeton, oturumSn) }];
    },
    'GET ben': async (jeton) => [200, { ad: (await kimlik.yonetici(jeton)).ad }],
    'POST islem': async (jeton, v) => {
      const kisi = await kimlik.yonetici(jeton);
      return [200, { sonuc: await yonetim.islem(kisi, v.ad, v.args) }];
    },
    'POST cikis': async (jeton) => {
      if (jeton) await kimlik.cik(jeton);
      return [200, { tamam: true }, { 'Set-Cookie': cerezYaz('', 0) }];
    },
  };
  return async (istek, yol, govde) => {
    if (yol[0] === 'api') {
      const uc = `${istek.method} ${yol.slice(1).join('/')}`;
      if (!Object.hasOwn(uclar, uc)) throw new Hata(404, 'yok');
      // Başka bir siteden gönderilen istek, çerez taşısa bile işlenmez.
      if (istek.method === 'POST' && (istek.headers['sec-fetch-site'] ?? 'same-origin') !== 'same-origin') throw new Hata(403, 'yetkisiz');
      return uclar[uc](cerezOku(istek), istek.method === 'POST' ? await govde(istek) : null, istek);
    }
    if (istek.method !== 'GET' || yol.length > 1) throw new Hata(404, 'yok');
    // Sayfadaki göreli adresler çalışsın diye adres eğik çizgiyle biter.
    if (yol.length === 0) return [308, Buffer.alloc(0), { Location: '/yonetim/', 'Content-Type': TURLER.html }];
    const ad = yol[0] || 'index.html';
    const dosya = dosyalar.get(ad);
    if (!dosya) throw new Hata(404, 'yok');
    return [200, dosya, { ...BASLIKLAR, 'Content-Type': TURLER[ad.split('.').at(-1)], ...(ad.endsWith('.ttf') ? { 'Cache-Control': 'public, max-age=604800' } : {}) }];
  };
}
