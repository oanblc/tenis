import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export const ANDROID = Platform.OS === 'android';

/**
 * Ekranın altındaki sabit düğmelerin ve kayan içeriğin alt boşluğu.
 * iPhone'da ana ekran çizgisinin alanı kendi payını içerir. Android'de ise alan tuşların yüksekliği kadardır;
 * düğmeler tuşlara bitişik durmasın diye üstüne pay eklenir.
 */
export function useAltBosluk(enAz = 16) {
  const { bottom } = useSafeAreaInsets();
  return ANDROID ? bottom + enAz : Math.max(bottom, enAz);
}
