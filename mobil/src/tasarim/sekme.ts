import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ANDROID } from './guvenli';
import { SEKME_AYARI } from './tema';

/** Alt menü; ana ekran çizgisi olmayan küçük iPhone ve Android telefonlarda sekme adları kesilmesin diye yükselir. */
export function useSekmeAyari() {
  const { bottom } = useSafeAreaInsets();
  if (ANDROID) return { ...SEKME_AYARI, tabBarStyle: { ...SEKME_AYARI.tabBarStyle, height: 66 + bottom, paddingBottom: bottom + 8 } };
  return { ...SEKME_AYARI, tabBarStyle: { ...SEKME_AYARI.tabBarStyle, height: (bottom > 0 ? 49 : 60) + bottom } };
}
