import { ayarOku } from './ayar.js';
import { bilgiler } from './bilgiler.js';
import { kodlar } from './kodlar.js';
import { netgsm } from './netgsm.js';
import { uygulama } from './uygulama.js';

const ayar = ayarOku();
const PORT = Number(process.env.PORT ?? 8096);
const ortak = { numaralar: ayar.numaralar, gonder: netgsm(ayar).gonder };
uygulama(kodlar(ortak), bilgiler(ortak)).listen(PORT, () => {
  console.log(`SMS sunucusu ${PORT} numaralı kapıda çalışıyor. Gerçek SMS gidecek numara sayısı: ${ayar.numaralar.length}`);
});
