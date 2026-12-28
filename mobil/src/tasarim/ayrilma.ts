import { useNavigation } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import { useRef } from 'react';

import { geriGit } from './geri';
import { sor } from './Popup';

let izinliye = 0;
/** Kaydedilen veya silinen kaydın sayfasından uyarı göstermeden çıkılır. */
export const sormadanCik = (cik: () => void = geriGit) => {
  izinliye = Date.now() + 1000;
  cik();
};

type Engel = { data: { action: any }; repeat?: () => void };
/** SDK 58'de engellenen işlem yalnızca repeat ile geçer; dispatch yeniden engellenir ve sonsuz döngüye girer. SDK 57'de repeat bulunmaz. */
const gec = ({ data, repeat }: Engel, gonder: (islem: any) => void) => (repeat ? repeat() : gonder(data.action));

const cikisSor = (cik: () => void) =>
  sor('Değişiklikler kaydedilmedi', 'Sayfadan çıkarsanız yaptığınız değişiklikler kaybolacaktır.', [
    { text: 'Düzenlemeye devam et', style: 'cancel' },
    { text: 'Kaydetmeden çık', style: 'destructive', onPress: cik },
  ]);

/** Kaydedilmemiş değişiklik varken geri düğmesi, geri tuşu ve kaydırma hareketi onay ister. Değer ilk hâlinden farklıysa true döner. */
export function useDegisti(deger: unknown): boolean {
  const simdiki = JSON.stringify(deger);
  const ilk = useRef(simdiki);
  const degisti = simdiki !== ilk.current;
  const gezinme = useNavigation();
  usePreventRemove(degisti, (engel: Engel) => {
    const cik = () => gec(engel, gezinme.dispatch);
    if (Date.now() < izinliye) return cik();
    // Sayfadaki ikinci koruma yeniden sormaz.
    cikisSor(() => sormadanCik(cik));
  });
  return degisti;
}

/** Aynı adreste açılan alt sayfa: geri düğmesi, geri tuşu ve kaydırma yalnızca alt sayfayı kapatır, değişiklik varsa önce onay ister. Dönen işlev geri düğmesine bağlanır. */
export function useAltSayfa(acik: boolean, degisti: boolean, kapat: () => void): () => void {
  const gezinme = useNavigation();
  const geri = () => (degisti ? cikisSor(kapat) : kapat());
  usePreventRemove(acik, (engel: Engel) => (Date.now() < izinliye ? gec(engel, gezinme.dispatch) : geri()));
  return geri;
}
