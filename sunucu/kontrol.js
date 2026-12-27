// SMS göndermeden Netgsm bağlantısını denetler.
import { ayarOku } from './ayar.js';
import { netgsm } from './netgsm.js';

const ayar = ayarOku();
const basliklar = await netgsm(ayar).basliklar();
console.log(`Bağlantı başarılı. Gönderici adı ${ayar.baslik}: ${basliklar.includes(ayar.baslik) ? 'tanımlı' : `tanımlı değil (tanımlı olanlar: ${basliklar.join(', ')})`}`);
