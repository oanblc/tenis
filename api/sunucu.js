import { MongoClient } from 'mongodb';

import { ayarOku } from './ayar.js';
import { depo } from './depo.js';
import { kimlik, kimlikDizinleri } from './kimlik.js';
import { medya } from './medya.js';
import { netgsm } from './netgsm.js';
import { tesisDizinleri, tesisIslemleri } from './tesis.js';
import { uygulama } from './uygulama.js';
import { gunlukYedek } from './yedek.js';

const ayar = ayarOku();
const istemci = new MongoClient(ayar.mongo, { serverSelectionTimeoutMS: 5000 });
const db = istemci.db(ayar.veritabani);
const medyaDepo = depo(ayar.medya);
const yedekDepo = depo(ayar.yedek);
const koleksiyon = db.collection('medya');
const m = medya({ koleksiyon, depo: medyaDepo });
await koleksiyon.createIndex({ macId: 1, zaman: 1 });
const hesaplar = { kisiler: db.collection('kisi'), oturumlar: db.collection('oturum'), kodlar: db.collection('kod') };
await kimlikDizinleri(hesaplar);
const gonder = ayar.sms && netgsm(ayar.sms).gonder;
const kayitlar = { tesisler: db.collection('tesis'), rezervasyonlar: db.collection('rezervasyon'), kapatmalar: db.collection('kapatma'), kilitler: db.collection('kilit') };
await tesisDizinleri(kayitlar);
const t = tesisIslemleri({ ...kayitlar, yoneticiler: ayar.yoneticiler, numaralar: ayar.numaralar, gonder });
const k = kimlik({ ...hesaplar, tesisler: t, gizli: ayar.anahtar, numaralar: ayar.numaralar, gonder });

const tamam = (is) => is.then(() => true, (e) => (console.error(`Denetim: ${e.message}`), false));
const durum = async () => {
  const [veritabani, medya, yedek] = await Promise.all([tamam(db.command({ ping: 1 })), tamam(medyaDepo.hazirMi()), tamam(yedekDepo.hazirMi())]);
  return { veritabani, medya, yedek };
};

/** Saatte bir çalışır; sunucu yeniden başlasa da günde tek yedek alınır. */
async function bakim() {
  try {
    const ad = await gunlukYedek(db, yedekDepo);
    if (ad) console.log(`Yedek alındı: ${ad}`);
  } catch (e) {
    console.error(`Yedek alınamadı: ${e.message}`);
  }
  try {
    const n = await m.yarimlariSil();
    if (n) console.log(`Yarım kalan ${n} yükleme kaldırıldı`);
  } catch (e) {
    console.error(`Yarım yüklemeler kaldırılamadı: ${e.message}`);
  }
}
await bakim();
setInterval(bakim, 3_600_000);

const sunucu = uygulama({ kimlik: k, tesisler: t, medya: m, durum, anahtar: ayar.anahtar });
sunucu.listen(ayar.port, () => console.log(`API ${ayar.port} numaralı kapıda çalışıyor. SMS: ${ayar.sms ? `açık, ${ayar.numaralar.length} numara` : 'bilgiler tanımlı değil'}`));
process.on('SIGTERM', () => sunucu.close(() => istemci.close().then(() => process.exit(0))));
