import { createHash, timingSafeEqual } from 'node:crypto';
import { createServer } from 'node:http';

import { Hata } from './medya.js';

const EN_UZUN = 2000;
const ozet = (m) => createHash('sha256').update(m).digest();

async function govde(istek) {
  if (!/^application\/json\b/.test(istek.headers['content-type'] ?? '')) throw new Hata(400, 'gecersiz');
  istek.setEncoding('utf8');
  let ham = '';
  for await (const parca of istek) {
    ham += parca;
    if (ham.length > EN_UZUN) throw new Hata(413, 'buyuk');
  }
  try {
    const v = JSON.parse(ham);
    if (v && typeof v === 'object') return v;
  } catch {}
  throw new Hata(400, 'gecersiz');
}

/**
 * Uygulamada gerçek oturum bulunmadığı için medya uçları şimdilik sunucu anahtarı ister.
 * Bu anahtar mobil uygulamaya konmaz; oturum eklenince yerini kullanıcı kimliği alır.
 */
export function uygulama({ medya, durum, anahtar, yaz = console.error }) {
  const beklenen = ozet(`Bearer ${anahtar}`);
  return createServer(async (istek, yanit) => {
    const cevap = (kod, veri) => yanit.writeHead(kod, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }).end(JSON.stringify(veri));
    try {
      const { pathname, searchParams } = new URL(istek.url, 'http://x');
      const [kok, id, ek, fazla] = pathname.slice(1).split('/');
      if (istek.method === 'GET' && pathname === '/durum') {
        const d = await durum();
        return cevap(Object.values(d).every(Boolean) ? 200 : 503, d);
      }
      if (kok !== 'medya' || fazla !== undefined) throw new Hata(404, 'yok');
      if (!timingSafeEqual(ozet(istek.headers.authorization ?? ''), beklenen)) throw new Hata(401, 'yetkisiz');
      const yol = `${istek.method}${id ? ' id' : ''}${ek ? ` ${ek}` : ''}`;
      if (yol === 'POST') return cevap(201, await medya.baslat(await govde(istek)));
      if (yol === 'GET') return cevap(200, await medya.liste(searchParams.get('macId') ?? ''));
      if (yol === 'POST id tamam') return cevap(200, await medya.tamamla(id));
      if (yol === 'GET id') return cevap(200, await medya.oku(id));
      if (yol === 'DELETE id') {
        await medya.sil(id);
        return cevap(200, { tamam: true });
      }
      throw new Hata(404, 'yok');
    } catch (e) {
      if (e instanceof Hata) return cevap(e.durum, { hata: e.message });
      yaz(`İstek tamamlanamadı: ${e.message}`);
      return cevap(500, { hata: 'sunucu' });
    }
  });
}
