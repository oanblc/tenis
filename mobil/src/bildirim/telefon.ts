import Constants from 'expo-constants';
import { isRunningInExpoGo } from 'expo';
import { LogBox, Platform } from 'react-native';

import { bildirimIzniVar } from '@/izin/cihaz';
import { bildirimServisi, cihazKaydet } from '@/tesis/veri';

const projeNo: string | undefined = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
/** Expo Go, uygulamanın kendisi adına telefon bildirimi alamaz. */
export const telefonaGonderilir = Boolean(projeNo) && !isRunningInExpoGo();

const yukle = async () => {
  // Paket, Android'de Expo Go içinde yüklenemez.
  if (Platform.OS === 'android' && isRunningInExpoGo()) return null;
  LogBox.ignoreLogs([/expo-notifications/]);
  return import('expo-notifications');
};

/** Kişi izin verdiyse bu telefonu hesabına kaydeder; kaydedilemezse bir sonraki açılışta yeniden denenir. */
export async function telefonuKaydet(telefon: string): Promise<void> {
  if (!telefonaGonderilir || (await bildirimServisi.ayar(telefon)).izin !== 'verildi' || !(await bildirimIzniVar())) return;
  const B = await yukle();
  if (!B) return;
  if (Platform.OS === 'android') {
    await B.setNotificationChannelAsync('genel', { name: 'Bildirimler', importance: B.AndroidImportance.HIGH });
    await B.setNotificationChannelAsync('sessiz', { name: 'Gece bildirimleri', importance: B.AndroidImportance.LOW });
  }
  await cihazKaydet((await B.getExpoPushTokenAsync({ projectId: projeNo })).data, Platform.OS);
}

export type AcilacakBildirim = { yol: string; hedef: string };

/** Uygulama açıkken gelen bildirimi gösterir; dokunulan bildirimi, uygulamayı açan bildirim dahil, iletir. */
export function bildirimleriDinle(dokunuldu: (b: AcilacakBildirim) => void): () => void {
  let birak: (() => void) | null = null;
  let kapandi = false;
  void yukle()
    .then(async (B) => {
      if (!B || kapandi) return;
      B.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }) });
      type Yanit = Awaited<ReturnType<typeof B.getLastNotificationResponseAsync>>;
      const isle = (y: Yanit) => {
        const { yol, hedef } = (y?.notification.request.content.data ?? {}) as Partial<AcilacakBildirim>;
        if (typeof yol !== 'string' || !yol.startsWith('/') || typeof hedef !== 'string') return;
        // Aynı bildirim, uygulama yeniden açıldığında bir daha işlenmesin.
        void B.clearLastNotificationResponseAsync().catch(() => {});
        dokunuldu({ yol, hedef });
      };
      const abonelik = B.addNotificationResponseReceivedListener(isle);
      birak = () => abonelik.remove();
      isle(await B.getLastNotificationResponseAsync());
    })
    .catch(() => {}); // Bildirim altyapısı yüklenemezse uygulama bildirimsiz çalışır.
  return () => {
    kapandi = true;
    birak?.();
  };
}
