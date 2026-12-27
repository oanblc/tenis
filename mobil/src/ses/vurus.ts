import { Asset } from 'expo-asset';
import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import { useCallback, useEffect, useRef } from 'react';

/** "Tennis Forehand 2", jamesdrake89, CC0, freesound.org/people/jamesdrake89/sounds/662263 */
const KAYITLAR = [require('../../assets/ses/vurus1.wav'), require('../../assets/ses/vurus2.wav')] as const;

/** Kayıtları telefona indirir. Yavaş bağlantı açılışı uzatmasın diye en fazla `sureMs` beklenir. */
export function vurusSesiniHazirla(sureMs = 2500): Promise<void> {
  return Promise.race([
    Asset.loadAsync([...KAYITLAR]).then(() => {}, () => {}),
    new Promise<void>((bitir) => setTimeout(bitir, sureMs)),
  ]);
}

/** Raketin topa vuruş sesini çalar; iki kayıt sırayla kullanılır. */
export function useVurusSesi() {
  const bir = useAudioPlayer(KAYITLAR[0], { downloadFirst: true });
  const iki = useAudioPlayer(KAYITLAR[1], { downloadFirst: true });
  const calindi = useRef([false, false]);
  const sira = useRef(0);

  useEffect(() => {
    // Telefon sessizdeyse çalmaz; dinlenen müziği durdurmaz.
    setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }).catch(() => {});
  }, []);

  return useCallback(() => {
    const i = sira.current++ % 2;
    const ses = i === 0 ? bir : iki;
    // Yüklenmemiş kayda verilen çalma isteği birikir ve ses ilgisiz bir sayfada duyulur; o vuruş atlanır.
    if (!calindi.current[i] && !ses.isLoaded) return;
    calindi.current[i] = true;
    // Ses çalınamazsa ekran sessiz sürer.
    ses.seekTo(0).then(() => ses.play()).catch(() => {});
  }, [bir, iki]);
}
