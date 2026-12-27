/** Sunucunun da kullandığı kurallar. `npm run ortak` bunları api/ortak.js dosyasına derler; o dosya elle değiştirilmez. */
export { degisiklikMetni } from '@/bildirim/degisiklikMetni';
export { adGecerli, adSade } from '@/giris/ad';
export { telefonGecerli } from '@/giris/telefon';
export { ayniIl, ilBul } from '@/konum/iller';
export { doluluk, rezervasyonCekirdegi } from '@/rezervasyon/cekirdek';
export { RezervasyonHatasi, acik, ayarHatasi, baslangicMs, bilgiHatasi, bitisi, durumu, musteriIptali, suresi } from '@/rezervasyon/kurallar';
export { enYakinBos, gunEkle, gunListesi, trSimdi } from '@/tesis/saat';
export { ORTAK } from '@/tesis/varsayilan';
export { NEDEN_SINIRI } from '@/yonetim/kurallar';
export { ornekBildirim as bildirimMotoru } from '@/bildirim/ornekServis';
export { BILDIRIM, hatirlatmaZamani } from '@/bildirim/kurallar';
export { davetliler, ornekDavet as davetIslemleri } from '@/davet/ornekServis';
export { ornekHesap as hesapIslemleri } from '@/giris/hesap';
export { ornekMac as macIslemleri } from '@/mac/ornekServis';
export { ornekRakip as rakipIslemleri } from '@/rakip/ornekServis';
export { ornekSikayet as sikayetIslemleri } from '@/sikayet/ornekServis';
export { ornekTakip as takipIslemleri } from '@/rezervasyon/takip';
