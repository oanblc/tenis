import { useState } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';

import type { Nokta } from '@/konum/iller';
import { Cizim } from '@/tasarim/simge';
import { renk, yazi } from '@/tasarim/tema';
import { haritaBaglantilari, haritaSayfasi } from './haritaBaglantisi';

/** Adresin harita önizlemesi; dokunulduğunda telefonun harita uygulaması açılır. */
export function Harita({ adres, nokta }: { adres: string; nokta?: Nokta }) {
  const [durum, setDurum] = useState<'yukleniyor' | 'hazir' | 'hata'>('yukleniyor');
  const [acilamadi, setAcilamadi] = useState(false);
  const ac = async () => {
    setAcilamadi(false);
    // Harita uygulaması bulunmayan telefonda bağlantı tarayıcıda açılır.
    for (const url of haritaBaglantilari(adres, Platform.OS, nokta)) {
      if (await Linking.openURL(url).then(() => true, () => false)) return;
    }
    setAcilamadi(true);
  };
  return (
    <View style={{ gap: 8 }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Haritada aç" accessibilityHint="Adresi harita uygulamasında gösterir" onPress={ac} style={({ pressed }) => [s.kutu, pressed && { opacity: 0.8 }]}>
        {durum !== 'hata' && (
          <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[StyleSheet.absoluteFill, durum === 'yukleniyor' && { opacity: 0 }]}>
            <WebView source={{ html: haritaSayfasi(adres, nokta), baseUrl: 'https://localhost' }} originWhitelist={['*']} scrollEnabled={false} setSupportMultipleWindows={false} style={{ backgroundColor: 'transparent' }} onLoadEnd={() => setDurum((d) => (d === 'hata' ? d : 'hazir'))} onError={() => setDurum('hata')} />
          </View>
        )}
        {durum === 'yukleniyor' && <ActivityIndicator color={renk.murekkep} style={StyleSheet.absoluteFill} />}
        {/* Harita yüklendiğinde aynı düğme Google'ın görünümünde yer alır. */}
        {durum === 'hata' && (
          <View style={[StyleSheet.absoluteFill, s.orta]}>
            <Cizim ad="konum" boy={32} renk={renk.soluk} />
            <Text style={s.yedek}>Haritada aç</Text>
          </View>
        )}
      </Pressable>
      {acilamadi && <Text accessibilityLiveRegion="polite" style={s.hata}>Harita uygulaması açılamadı. Lütfen tekrar deneyiniz.</Text>}
    </View>
  );
}

const s = StyleSheet.create({
  kutu: { height: 200, borderRadius: 24, overflow: 'hidden', backgroundColor: renk.zemin },
  orta: { alignItems: 'center', justifyContent: 'center', gap: 8 },
  yedek: { fontFamily: yazi.orta, fontSize: 16, color: renk.murekkep },
  hata: { fontFamily: yazi.normal, fontSize: 15, lineHeight: 21, color: renk.hata },
});
