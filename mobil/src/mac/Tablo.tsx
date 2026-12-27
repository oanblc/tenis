import { StyleSheet, Text, View } from 'react-native';

import { renk, yazi } from '@/tasarim/tema';

import type { TabloSatiri } from './sirali';

const isaretli = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');

/** one: sırası renkle öne çıkarılan ilk kaç oyuncu; maç oynanmadan kimse öne çıkarılmaz. */
export function Tablo({ satirlar, one = 1 }: { satirlar: TabloSatiri[]; one?: number }) {
  const basladi = satirlar.some((x) => x.oynanan > 0);
  return (
    <View style={s.kutu}>
      <View style={[s.satir, s.ust]} accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Text style={[s.ad, s.soluk]}>Oyuncu</Text>
        {['Maç', 'Galibiyet', 'Fark'].map((x) => <Text key={x} style={[s.baslik, x === 'Galibiyet' && s.genis]} maxFontSizeMultiplier={1.2} numberOfLines={1} adjustsFontSizeToFit>{x}</Text>)}
      </View>
      {satirlar.map((x, i) => (
        <View key={i} style={[s.satir, s.cizgi]} accessible accessibilityLabel={`${basladi ? `${i + 1}. sıra, ` : ''}${x.ad}: ${x.oynanan} maç, ${x.galibiyet} galibiyet, oyun farkı ${x.oyunFarki}`}>
          {basladi && <Text style={[s.sira, i < one && { backgroundColor: renk.lime }]} allowFontScaling={false}>{i + 1}</Text>}
          <Text style={s.ad}>{x.ad}</Text>
          <Text style={s.sayi} maxFontSizeMultiplier={1.2}>{x.oynanan}</Text>
          <Text style={[s.sayi, s.genis, s.kalin]} maxFontSizeMultiplier={1.2}>{x.galibiyet}</Text>
          <Text style={s.sayi} maxFontSizeMultiplier={1.2}>{isaretli(x.oyunFarki)}</Text>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  kutu: { borderRadius: 28, paddingHorizontal: 16, paddingVertical: 6, backgroundColor: renk.kart },
  satir: { minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8 },
  ust: { minHeight: 38 },
  cizgi: { borderTopWidth: 1, borderTopColor: renk.cizgi },
  sira: { overflow: 'hidden', width: 28, height: 28, borderRadius: 14, marginRight: 4, textAlign: 'center', backgroundColor: renk.zemin, fontFamily: yazi.orta, fontSize: 14, lineHeight: 28, color: renk.murekkep, fontVariant: ['tabular-nums'] },
  ad: { flex: 1, fontFamily: yazi.orta, fontSize: 16, lineHeight: 22, color: renk.murekkep },
  soluk: { fontFamily: yazi.normal, fontSize: 14, color: renk.soluk },
  baslik: { width: 40, textAlign: 'right', fontFamily: yazi.normal, fontSize: 14, color: renk.soluk },
  sayi: { width: 40, textAlign: 'right', fontFamily: yazi.normal, fontSize: 17, color: renk.murekkep, fontVariant: ['tabular-nums'] },
  kalin: { fontFamily: yazi.orta },
  genis: { width: 66 },
});
