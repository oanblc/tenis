import { gunlukSayac } from './sayac.js';

/** İptal ve değişiklik SMS'i; bir numaraya 24 saatte en fazla. Doğrulama kodlarının sınırından ayrıdır. */
export const BILGI_SINIRI = 20;
export const EN_UZUN_METIN = 300;

/**
 * Metin şimdilik uygulamadan gelir, çünkü rezervasyonlar henüz telefonda tutuluyor.
 * Rezervasyonlar sunucuya taşındığında metin burada üretilmeli, bu uç dışarıya kapatılmalıdır.
 */
export function bilgiler({ numaralar, gonder, simdi = Date.now }) {
  const sayac = gunlukSayac(BILGI_SINIRI, simdi);
  return async (telefon, metin) => {
    if (!numaralar.includes(telefon)) return { gercek: false };
    if (!sayac(telefon)) return { hata: 'sinir' };
    await gonder(telefon, metin);
    return { gercek: true };
  };
}
