import { sormadanCik } from '@/tasarim/ayrilma';
import { sor } from '@/tasarim/Popup';

import { useOturum } from './oturum';

/** Örnek hesapla yapılamayan işlemde nedeni açıklar ve kişiyi kendi numarasıyla girişe yönlendirir. */
export function useGiriseYonlendir() {
  const { cik } = useOturum();
  return (metin: string, once?: () => void) =>
    sor('Örnek hesap kullanıyorsunuz', metin, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Numaramla giriş yap', onPress: () => { once?.(); sormadanCik(() => void cik()); } },
    ], 'bilgi');
}
