import { randomInt } from 'node:crypto';

import { gunlukSayac } from './sayac.js';

export const TEKRAR_SANIYE = 60;
const GECERLI_MS = 3 * 60_000;
const EN_COK_DENEME = 5;
/** Bir numaraya 24 saatte gönderilebilecek SMS. */
export const GUNLUK_SINIR = 10;

/** Kodlar bellekte tutulur; sunucu yeniden başlatılırsa yeni kod istenir. */
export function kodlar({ numaralar, gonder, simdi = Date.now, uret = () => String(randomInt(0, 1_000_000)).padStart(6, '0') }) {
  const acik = new Map();
  const sayac = gunlukSayac(GUNLUK_SINIR, simdi);

  return {
    async iste(telefon) {
      // Listede olmayan numaraya SMS gitmez; uygulama deneme kodunu kullanır.
      if (!numaralar.includes(telefon)) return { gercek: false };
      const eski = acik.get(telefon);
      const kalan = eski ? Math.ceil((eski.zaman + TEKRAR_SANIYE * 1000 - simdi()) / 1000) : 0;
      if (kalan > 0) return { gercek: true, tekrarSaniye: kalan };
      if (!sayac(telefon)) return { hata: 'sinir' };
      const kayit = { kod: uret(), zaman: simdi(), yanlis: 0 };
      // Gönderim sürerken gelen ikinci istek yeni SMS çıkarmasın diye önce yazılır.
      acik.set(telefon, kayit);
      try {
        await gonder(telefon, `Federico Sports doğrulama kodunuz: ${kayit.kod}. Kodu kimseyle paylaşmayınız.`);
      } catch (e) {
        acik.delete(telefon);
        throw e;
      }
      return { gercek: true, tekrarSaniye: TEKRAR_SANIYE };
    },
    dogrula(telefon, kod) {
      const k = acik.get(telefon);
      if (!k || simdi() - k.zaman > GECERLI_MS) return 'suresi-doldu';
      if (k.yanlis >= EN_COK_DENEME) return 'cok-deneme';
      if (kod !== k.kod) return ++k.yanlis >= EN_COK_DENEME ? 'cok-deneme' : 'yanlis';
      acik.delete(telefon);
      return 'tamam';
    },
  };
}
