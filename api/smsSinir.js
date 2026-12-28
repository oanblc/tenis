import { createHmac } from 'node:crypto';
import { isIPv6 } from 'node:net';

import { Hata } from './hata.js';

/** Aynı bağlantıdan istenebilecek kod: [pencere, sınır]. Kulüp ağı ve mobil şebeke aynı adresi paylaştığı için sınır kişi başına değildir. */
export const BAGLANTI_SINIRI = [[15 * 60_000, 20], [24 * 3_600_000, 100]];
/** Bir numaraya bir günde gidebilecek bilgi SMS'i. */
export const BILGI_SINIRI = 6;
const GUN_MS = 24 * 3_600_000;

/** Railway istemcinin adresini X-Real-IP ile iletir. */
export const istemciAdresi = (istek) => String(istek.headers['x-real-ip'] ?? istek.socket.remoteAddress ?? '').trim();
/** Bir IPv6 kullanıcısı 64 bitlik bölümün bütün adreslerini kullanabilir; bölüm tek bağlantı sayılır. */
export function baglantiAnahtari(ip) {
  if (!isIPv6(ip) || /^::ffff:[\d.]+$/i.test(ip)) return ip.replace(/^::ffff:/i, '');
  const [bas, son] = ip.split('%')[0].split('::');
  const b = bas ? bas.split(':') : [], s = son ? son.split(':') : [];
  return [...b, ...(son === undefined ? [] : Array(Math.max(0, 8 - b.length - s.length)).fill('0')), ...s].slice(0, 4).map((x) => parseInt(x, 16).toString(16)).join(':');
}

export const sayacDizinleri = (sayaclar) => sayaclar.createIndex({ bitis: 1 }, { expireAfterSeconds: 0 });

/** gunluk: bir günde gidebilecek en çok doğrulama SMS'i; bilgi SMS'leri için aynı sayı ayrıca geçerlidir. Adres ve numara yalnızca özet olarak saklanır. */
export function smsSinirlari({ sayaclar, gizli, gunluk, simdi = Date.now, yaz = console.error }) {
  const ozet = (v) => createHmac('sha256', gizli).update(v).digest('base64url');
  /** Sayacı artırır; sınır aşıldıysa false döner. */
  async function say(ad, pencere, sinir) {
    const no = Math.floor(simdi() / pencere);
    const k = await sayaclar.findOneAndUpdate({ _id: `${ad}:${pencere}:${no}` }, { $inc: { sayi: 1 }, $set: { bitis: new Date((no + 1) * pencere) } }, { upsert: true, returnDocument: 'after' });
    // Uyarı günde bir kez yazılır.
    if (k.sayi === sinir + 1 && ad.startsWith('tavan')) yaz(`Günlük SMS tavanına ulaşıldı: ${ad}, ${sinir}`);
    return k.sayi <= sinir;
  }
  return {
    async baglanti(ip) {
      const ad = `ip:${ozet(baglantiAnahtari(ip))}`;
      for (const [pencere, sinir] of BAGLANTI_SINIRI) if (!(await say(ad, pencere, sinir))) throw new Hata(429, 'sinir');
    },
    kod: () => say('tavan-kod', GUN_MS, gunluk),
    bilgi: async (telefon) => (await say(`bilgi:${ozet(telefon)}`, GUN_MS, BILGI_SINIRI)) && say('tavan-bilgi', GUN_MS, gunluk),
  };
}
