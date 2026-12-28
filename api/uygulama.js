import { createHash, timingSafeEqual } from 'node:crypto';
import { createServer } from 'node:http';

import { Hata } from './hata.js';
import { RezervasyonHatasi } from './ortak.js';
import { istemciAdresi } from './smsSinir.js';

const EN_UZUN = 2000;
/** Kort listesi ve kapatma planı uzun olabilir. */
const EN_UZUN_ISLEM = 200_000;
const ozet = (m) => createHash('sha256').update(m).digest();

async function govde(istek, enUzun = EN_UZUN) {
  if (!/^application\/json\b/.test(istek.headers['content-type'] ?? '')) throw new Hata(400, 'gecersiz');
  istek.setEncoding('utf8');
  let ham = '';
  for await (const parca of istek) {
    ham += parca;
    if (ham.length > enUzun) throw new Hata(413, 'buyuk');
  }
  try {
    const v = JSON.parse(ham);
    if (v && typeof v === 'object') return v;
  } catch {}
  throw new Hata(400, 'gecersiz');
}

function tasiyici(istek) {
  const jeton = /^Bearer (\S+)$/.exec(istek.headers.authorization ?? '')?.[1];
  if (!jeton) throw new Hata(401, 'oturum');
  return jeton;
}

/**
 * Giriş, hesap, tesis ve rezervasyon uçları kişinin oturumuyla çalışır.
 * Uygulama, maç anılarını kişinin oturumuyla /islem üzerinden yükler; medya uçları yalnızca bakım içindir ve sunucu
 * anahtarı ister. Bu anahtar mobil uygulamaya konmaz. /canli uçları herkese açıktır ve yalnızca okunur.
 */
export function uygulama({ kimlik, tesisler, canli, yonetim, medya, durum, anahtar, yaz = console.error }) {
  const beklenen = ozet(`Bearer ${anahtar}`);

  const hesap = {
    'POST /kod/gonder': async (_, v, istek) => kimlik.kodGonder(v.telefon, istemciAdresi(istek)),
    'POST /kod/dogrula': async (_, v) => kimlik.kodDogrula(v.telefon, v.kod),
    'POST /kayit': async (jeton, v) => kimlik.kaydol(jeton, v.ad),
    'GET /ben': (jeton) => kimlik.ben(jeton),
    'PATCH /ben': async (jeton, v) => kimlik.adDegistir(jeton, v.ad),
    'DELETE /ben': (jeton) => kimlik.hesapSil(jeton).then(() => ({ tamam: true })),
    'DELETE /oturum': (jeton) => kimlik.cik(jeton).then(() => ({ tamam: true })),
  };

  async function medyaUcu(istek, [id, ek, fazla], arama) {
    if (fazla !== undefined) throw new Hata(404, 'yok');
    if (!timingSafeEqual(ozet(istek.headers.authorization ?? ''), beklenen)) throw new Hata(401, 'yetkisiz');
    switch (`${istek.method}${id ? ' id' : ''}${ek ? ` ${ek}` : ''}`) {
      case 'POST': return [201, await medya.baslat(await govde(istek))];
      case 'GET': return [200, await medya.liste(arama.get('macId') ?? '')];
      case 'POST id tamam': return [200, await medya.tamamla(id)];
      case 'GET id': return [200, await medya.oku(id)];
      case 'DELETE id': return [200, await medya.sil(id).then(() => ({ tamam: true }))];
      default: throw new Hata(404, 'yok');
    }
  }

  /** Web sitesi başka bir adresten okuyabilsin diye her siteye açıktır; oturum ve kişisel bilgi içermez. */
  const ACIK = { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=3' };
  async function canliUcu([ek, id, fazla]) {
    const veri = ek === undefined ? await canli.liste() : (ek === 'turnuva' || ek === 'oyuncu') && id && fazla === undefined ? await canli[ek](id) : null;
    return veri ? [200, veri, ACIK] : [404, { hata: 'yok' }, ACIK];
  }

  async function yanitla(istek) {
    const { pathname, searchParams } = new URL(istek.url, 'http://x');
    if (istek.method === 'GET' && pathname === '/durum') {
      const d = await durum();
      return [Object.values(d).every(Boolean) ? 200 : 503, d];
    }
    // Geçici: arayanın kendi adresini gösterir.
    if (istek.method === 'GET' && pathname === '/adresim') return [200, { adres: istemciAdresi(istek), baslik: Boolean(istek.headers['x-real-ip']) }];
    const [kok, ...kalan] = pathname.slice(1).split('/');
    if (kok === 'yonetim' && yonetim) return yonetim(istek, kalan, govde);
    if (kok === 'canli' && canli && istek.method === 'GET') return canliUcu(kalan);
    if (kok === 'medya') return medyaUcu(istek, kalan, searchParams);
    const uc = `${istek.method} ${pathname}`;
    if (uc === 'POST /islem') {
      const jeton = tasiyici(istek);
      const kisi = await kimlik.kisi(jeton);
      const { ad, args } = await govde(istek, EN_UZUN_ISLEM);
      // Onay ve düzeltme yalnızca yönetim panelinden verilir; orada her işlem kaydedilir.
      if (String(ad).startsWith('yonetim.')) throw new Hata(403, 'yetkisiz');
      return [200, { sonuc: await tesisler.islem(kisi, ad, args) }];
    }
    if (!Object.hasOwn(hesap, uc)) throw new Hata(404, 'yok');
    const jeton = uc.startsWith('POST /kod/') ? null : tasiyici(istek);
    return [200, await hesap[uc](jeton, ['POST', 'PATCH'].includes(istek.method) ? await govde(istek) : null, istek)];
  }

  return createServer(async (istek, yanit) => {
    const cevap = (kod, veri, basliklar) => yanit.writeHead(kod, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...basliklar }).end(Buffer.isBuffer(veri) ? veri : JSON.stringify(veri));
    try {
      cevap(...(await yanitla(istek)));
    } catch (e) {
      if (e instanceof RezervasyonHatasi) return cevap(409, { hata: e.tur, mesaj: e.message });
      if (e instanceof Hata) return cevap(e.durum, { hata: e.message });
      yaz(`İstek tamamlanamadı: ${e.message}`);
      cevap(500, { hata: 'sunucu' });
    }
  });
}
