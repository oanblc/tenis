import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { SimgeKutu, type SimgeAdi } from './simge';
import { renk, yazi } from './tema';

/** Sayfanın en önemli bilgisini renkli zeminde öne çıkarır; altına düğme alabilir. */
export function Vurgu({ simge, baslik, metin, zemin = renk.bekleme, bosluk = 24, children }: { simge: SimgeAdi; baslik?: string; metin?: string; zemin?: string; bosluk?: number; children?: ReactNode }) {
  return (
    <View style={[s.kutu, { backgroundColor: zemin, marginBottom: bosluk }]}>
      <View style={s.ust}>
        <SimgeKutu ad={simge} zemin={zemin === renk.kart ? renk.zemin : renk.kart} />
        <View style={s.yazi}>
          {baslik && <Text style={s.baslik} maxFontSizeMultiplier={1.4}>{baslik}</Text>}
          {metin && <Text style={s.metin} maxFontSizeMultiplier={1.5}>{metin}</Text>}
        </View>
      </View>
      {children}
    </View>
  );
}

/** Yan yana iki veya üç büyük rakam. */
export function Olcumler({ liste }: { liste: { deger: string | number; ad: string }[] }) {
  return (
    <View style={s.olcumler}>
      {liste.map((o, i) => (
        <View key={o.ad} accessible accessibilityLabel={`${o.ad}: ${o.deger}`} style={[s.olcum, i > 0 && s.olcumCizgi]}>
          <Text style={s.sayi} maxFontSizeMultiplier={1.2} numberOfLines={1} adjustsFontSizeToFit>{o.deger}</Text>
          <Text style={s.olcumAd} maxFontSizeMultiplier={1.3} numberOfLines={1} adjustsFontSizeToFit>{o.ad}</Text>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  kutu: { borderRadius: 24, padding: 12, gap: 14 },
  ust: { flexDirection: 'row', gap: 12 },
  yazi: { flex: 1, minHeight: 44, justifyContent: 'center', gap: 3, paddingRight: 6, paddingVertical: 2 },
  baslik: { fontFamily: yazi.orta, fontSize: 17, lineHeight: 22, letterSpacing: -0.2, color: renk.murekkep },
  metin: { fontFamily: yazi.normal, fontSize: 15, lineHeight: 21, color: renk.murekkep },
  olcumler: { flexDirection: 'row', marginBottom: 24, borderRadius: 24, paddingVertical: 12, backgroundColor: renk.kart },
  olcum: { flex: 1, paddingLeft: 16, paddingRight: 10 },
  olcumCizgi: { borderLeftWidth: 1, borderLeftColor: renk.cizgi },
  sayi: { fontFamily: yazi.ince, fontSize: 34, lineHeight: 38, letterSpacing: -1.2, color: renk.murekkep, fontVariant: ['tabular-nums'] },
  olcumAd: { fontFamily: yazi.normal, fontSize: 14, lineHeight: 19, color: renk.soluk },
});
