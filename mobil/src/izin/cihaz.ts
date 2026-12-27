import * as SecureStore from 'expo-secure-store';
import { LogBox, PermissionsAndroid, Platform } from 'react-native';

import { bildirimServisi } from '@/tesis/veri';

const TAMAM = 'izinler';
const ILETISIM = 'iletisim';
const ANDROID_IZNI = PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS;
/** Android 13 öncesinde bildirim izni sorulmaz. */
const androidSormaz = Platform.OS === 'android' && Number(Platform.Version) < 33;

/** Telefonun bildirim izni; iste true ise izin penceresini açar. */
export async function bildirimIzniVar(iste = false): Promise<boolean> {
  try {
    if (androidSormaz) return true;
    if (Platform.OS === 'android') return iste ? (await PermissionsAndroid.request(ANDROID_IZNI)) === 'granted' : await PermissionsAndroid.check(ANDROID_IZNI);
    // Android'de Expo Go bu paketi yüklerken uyarı verdiği için yalnızca iPhone'da yüklenir.
    LogBox.ignoreLogs([/expo-notifications/]);
    const Bildirimler = await import('expo-notifications');
    return (iste ? await Bildirimler.requestPermissionsAsync() : await Bildirimler.getPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

export function izinlerSoruldu(): boolean {
  try {
    return SecureStore.getItem(TAMAM) !== null;
  } catch {
    return false;
  }
}
export const izinleriTamamla = () => void SecureStore.setItemAsync(TAMAM, '1').catch(() => {});
/** Giriş yapılmadan verilen yanıt, giriş yapan kişinin hesabına aktarılana kadar telefonda bekler. */
export const iletisimSakla = (onay: boolean) => void SecureStore.setItemAsync(ILETISIM, onay ? '1' : '0').catch(() => {});

/** Açılışta verilen yanıtları giriş yapan kişinin tercihlerine işler; daha önce verdiği yanıtı değiştirmez. */
export async function izinleriAktar(telefon: string): Promise<void> {
  if (!izinlerSoruldu()) return;
  const { izin } = await bildirimServisi.ayar(telefon);
  if (izin === null) await bildirimServisi.izinYaz(telefon, (await bildirimIzniVar()) ? 'verildi' : 'ertelendi');
  const onay = await SecureStore.getItemAsync(ILETISIM);
  if (onay === null) return;
  await bildirimServisi.iletisimYaz(telefon, onay === '1');
  await SecureStore.deleteItemAsync(ILETISIM);
}
