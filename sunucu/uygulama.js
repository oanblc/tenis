import { createServer } from 'node:http';

import { EN_UZUN_METIN } from './bilgiler.js';

const EN_UZUN = 1000;
const UCLAR = ['POST /kod/gonder', 'POST /kod/dogrula', 'POST /bilgi/gonder'];

async function govdeOku(istek) {
  // Yalnızca JSON kabul edilir; böylece bir web sayfası tarayıcı üzerinden SMS isteyemez.
  if (!/^application\/json\b/.test(istek.headers['content-type'] ?? '')) return null;
  istek.setEncoding('utf8');
  let ham = '';
  for await (const parca of istek) {
    ham += parca;
    if (ham.length > EN_UZUN) return null;
  }
  try {
    const { telefon, kod, metin } = JSON.parse(ham);
    return /^5\d{9}$/.test(telefon) ? { telefon, kod: String(kod ?? ''), metin: String(metin ?? '').trim() } : null;
  } catch {
    return null;
  }
}

export function uygulama(kodlar, bilgi, yaz = console.log) {
  return createServer(async (istek, yanit) => {
    const cevap = (durum, veri) => yanit.writeHead(durum, { 'Content-Type': 'application/json; charset=utf-8' }).end(JSON.stringify(veri));
    try {
      const yol = `${istek.method} ${istek.url}`;
      if (yol === 'GET /durum') return cevap(200, { tamam: true });
      if (!UCLAR.includes(yol)) return cevap(404, { hata: 'yok' });
      const g = await govdeOku(istek);
      if (!g) return cevap(400, { hata: 'gecersiz' });
      if (yol === 'POST /kod/dogrula') return cevap(200, { sonuc: kodlar.dogrula(g.telefon, g.kod) });
      if (yol === 'POST /bilgi/gonder') {
        if (!g.metin || g.metin.length > EN_UZUN_METIN) return cevap(400, { hata: 'gecersiz' });
        const s = await bilgi(g.telefon, g.metin);
        yaz(`Bilgi SMS'i: ${s.gercek ? 'gönderildi' : s.hata ? 'günlük sınır dolduğu için gönderilmedi' : 'numara deneme listesinde olmadığı için gönderilmedi'}`);
        return cevap(s.hata ? 429 : 200, s);
      }
      const sonuc = await kodlar.iste(g.telefon);
      return cevap(sonuc.hata ? 429 : 200, sonuc);
    } catch (e) {
      // Kod ve numara günlüğe yazılmaz.
      yaz(`SMS gönderilemedi: ${e.message}`);
      return cevap(502, { hata: 'gonderilemedi' });
    }
  });
}
