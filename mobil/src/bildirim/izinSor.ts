import { router } from 'expo-router';

import { bildirimServisi } from '@/tesis/veri';

/** İlk tamamlanan işlemden sonra bir kez izin açıklamasını gösterir; yanıt verildiyse yeniden göstermez. */
export function izinSor(telefon: string) {
  bildirimServisi.ayar(telefon).then(
    ({ izin }) => izin === null && router.push('/bildirim-izni'),
    () => {}, // Açıklama gösterilemezse tamamlanan işlem etkilenmez.
  );
}
