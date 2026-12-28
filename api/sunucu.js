import { MongoClient } from 'mongodb';

import { ayarOku } from './ayar.js';
import { depo } from './depo.js';
import { OTURUM_MS, YONETIM_MS, kimlik, kimlikDizinleri } from './kimlik.js';
import { kayitDizinleri } from './kayitlar.js';
import { medya } from './medya.js';
import { netgsm } from './netgsm.js';
import { sayacDizinleri, smsSinirlari } from './smsSinir.js';
import { tesisDizinleri, tesisIslemleri } from './tesis.js';
import { telefonBildirimi } from './telefonBildirimi.js';
import { uygulama } from './uygulama.js';
import { gunlukYedek } from './yedek.js';
import { yonetim, yonetimDizinleri } from './yonetim.js';
import { panelDosyalari, yonetimSunucusu } from './yonetimSunucu.js';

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
const sosyal = {
  maclar: db.collection('mac'), teklifler: db.collection('teklif'), profiller: db.collection('profil'), takipler: db.collection('takip'), sikayetler: db.collection('sikayet'),
  bildirimler: db.collection('bildirim'), degerler: db.collection('deger'), cihazlar: db.collection('cihaz'),
  paketler: db.collection('paket'), turnuvalar: db.collection('turnuva'), turnuvaKayitlari: db.collection('turnuvakayit'), turnuvaMaclari: db.collection('tmac'), anilar: db.collection('ani'),
};
await kayitDizinleri(sosyal);
const haberler = db.collection('haber');
const gonderim = telefonBildirimi({ ...sosyal, oturumlar: hesaplar.oturumlar, tesisler: kayitlar.tesisler });
// Yöneticinin panele girebilmesi için numarasına kod gönderilebilmelidir.
const numaralar = [...new Set([...ayar.numaralar, ...ayar.yoneticiler])];
const sayaclar = db.collection('sayac');
await sayacDizinleri(sayaclar);
const sms = { numaralar, herkese: ayar.herkese, gonder, sinirlar: smsSinirlari({ sayaclar, gizli: ayar.anahtar, gunluk: ayar.gunlukSms }) };
const t = tesisIslemleri({ ...kayitlar, ...sosyal, gonderim, medya: m, haberler, yoneticiler: ayar.yoneticiler, ...sms });
const k = kimlik({ ...hesaplar, tesisler: t, gizli: ayar.anahtar, yoneticiler: ayar.yoneticiler, ...sms });
const islemKayitlari = db.collection('islemkaydi');
await yonetimDizinleri({ kayitlar: islemKayitlari });
const y = yonetim({ ...hesaplar, ...kayitlar, kayitlar: islemKayitlari, haberler, turnuvalar: sosyal.turnuvalar, tesisIslem: t.islem, oturumMs: OTURUM_MS });
const panel = yonetimSunucusu({ kimlik: k, yonetim: y, dosyalar: await panelDosyalari(), oturumSn: YONETIM_MS / 1000 });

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

/** Önceki tur bitmeden yenisi başlamaz. */
async function hatirlatmalar() {
  await t.hatirlat().catch((e) => console.error(`Hatırlatmalar gönderilemedi: ${e.message}`));
  setTimeout(hatirlatmalar, 60_000);
}
void hatirlatmalar();

const sunucu = uygulama({ kimlik: k, tesisler: t, canli: t.canli, yonetim: panel, medya: m, durum, anahtar: ayar.anahtar });
sunucu.listen(ayar.port, () => console.log(`API ${ayar.port} numaralı kapıda çalışıyor. SMS: ${ayar.sms ? `açık, ${ayar.herkese ? 'bütün numaralar' : `${numaralar.length} numara`}, günlük sınır ${ayar.gunlukSms}, ${ayar.yoneticiler.length} yönetici` : 'bilgiler tanımlı değil'}`));
process.on('SIGTERM', () => sunucu.close(() => istemci.close().then(() => process.exit(0))));
