/** Sunucunun da kullandığı kurallar. `npm run ortak` bunları api/ortak.js dosyasına derler; o dosya elle değiştirilmez. */
export { degisiklikMetni } from '@/bildirim/degisiklikMetni';
export { adGecerli, adSade } from '@/giris/ad';
export { telefonGecerli } from '@/giris/telefon';
export { ayniIl, ilBul } from '@/konum/iller';
export { doluluk, rezervasyonCekirdegi } from '@/rezervasyon/cekirdek';
export { RezervasyonHatasi, acik, ayarHatasi, bilgiHatasi, bitisi, durumu, musteriIptali, suresi } from '@/rezervasyon/kurallar';
export { enYakinBos, gunListesi, trSimdi } from '@/tesis/saat';
export { ORTAK } from '@/tesis/varsayilan';
export { NEDEN_SINIRI } from '@/yonetim/kurallar';
