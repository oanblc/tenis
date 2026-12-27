import { StyleSheet, Text, View, type StyleProp, type ViewStyle, useWindowDimensions } from 'react-native';

import { renk, yazi } from './tema';

/** Değer adın sağındadır; büyük yazıda yan yana sığmayan değer adın altına geçer. */
export function BilgiSatiri({ ad, deger, style }: { ad: string; deger: string; style?: StyleProp<ViewStyle> }) {
  const { fontScale } = useWindowDimensions();
  const altAlta = fontScale > 1.2 && (ad.length + deger.length) * fontScale > 38;
  return (
    <View style={[altAlta ? s.altAlta : s.satir, style]} accessible accessibilityLabel={`${ad}: ${deger}`}>
      <Text style={s.ad}>{ad}</Text>
      <Text style={[s.deger, !altAlta && s.sagda]}>{deger}</Text>
    </View>
  );
}

/** Ad ve değer satırları olan salt okunur kutu. */
export function BilgiKutusu({ metin, satirlar, alt }: { metin?: string; satirlar: [ad: string, deger: string][]; alt?: string }) {
  return (
    <View style={s.kutu}>
      {metin && <Text style={s.metin}>{metin}</Text>}
      {satirlar.map(([ad, deger], i) => (
        <BilgiSatiri key={ad} ad={ad} deger={deger} style={[{ paddingVertical: 10 }, (i > 0 || metin !== undefined) && s.cizgi]} />
      ))}
      {alt && <Text style={[s.ad, s.alt, satirlar.length > 0 && s.cizgi]}>{alt}</Text>}
    </View>
  );
}

const s = StyleSheet.create({
  kutu: { borderRadius: 24, paddingHorizontal: 16, paddingVertical: 4, backgroundColor: renk.kart },
  metin: { paddingVertical: 11, fontFamily: yazi.normal, fontSize: 16, lineHeight: 23, color: renk.murekkep },
  satir: { flexDirection: 'row', columnGap: 12 },
  altAlta: { gap: 1 },
  cizgi: { borderTopWidth: 1, borderTopColor: renk.cizgi },
  alt: { paddingVertical: 11 },
  ad: { fontFamily: yazi.normal, fontSize: 15, lineHeight: 22, color: renk.soluk },
  sagda: { flex: 1, textAlign: 'right' },
  deger: { fontFamily: yazi.orta, fontSize: 16, lineHeight: 22, color: renk.murekkep },
});
