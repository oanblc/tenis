import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRef } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { Durum } from '@/tasarim/parcalar';
import { renk } from '@/tasarim/tema';

/** İzin verildiyse kamerayı açar; aynı kod karşısında durdukça bir kez bildirir. */
export function QrOkuyucu({ okundu }: { okundu: (metin: string) => void }) {
  const [izin, izinIste] = useCameraPermissions();
  const son = useRef('');
  if (!izin) return <Durum />;
  if (!izin.granted) {
    return izin.canAskAgain ? (
      <Durum simge="telefon" baslik="Kamera izni gerekiyor" metin="Kamera, maçın QR kodunu okutmak için kullanılır. Bu sırada görüntü kaydedilmez." dugme="Devam et" bas={() => void izinIste()} />
    ) : (
      <Durum simge="telefon" baslik="Kamera izni kapalı" metin="QR kod okutabilmek için telefonunuzun ayarlarından kameraya izin veriniz." dugme="Ayarları aç" bas={() => void Linking.openSettings()} />
    );
  }
  return (
    <View style={s.cerceve}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={({ data }) => {
          if (son.current === data) return;
          son.current = data;
          okundu(data);
        }}
      />
      <View pointerEvents="none" style={s.hedef} />
    </View>
  );
}

const s = StyleSheet.create({
  cerceve: { overflow: 'hidden', width: '100%', aspectRatio: 1, maxHeight: 420, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: renk.murekkep },
  hedef: { width: '64%', aspectRatio: 1, borderRadius: 28, borderWidth: 3, borderColor: renk.lime },
});
