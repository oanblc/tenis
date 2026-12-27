import { StyleSheet, Text, View } from 'react-native';

import { BilgiSatiri } from '@/tasarim/BilgiKutusu';
import { Kort } from '@/tasarim/Kort';
import { renk, yazi } from '@/tasarim/tema';
import { aralikYaz, gunParcala } from '@/tesis/saat';
import type { Gun, Zemin } from '@/tesis/tipler';

/** Özet ve rezervasyon ekranlarının ortak kartı. */
export function BilgiKarti({ zemin, gun, saat, sure = 1, satirlar }: { zemin: Zemin; gun: Gun; saat: number; sure?: number; satirlar: [ad: string, deger: string][] }) {
  return (
    <View style={s.kart}>
      <View style={s.ust}>
        <View style={s.resim}>
          <Kort zemin={zemin} />
        </View>
        <View style={{ flex: 1 }} accessible>
          <Text style={s.ad} maxFontSizeMultiplier={1.5}>{gunParcala(gun).uzun}, {`${sure}\u00A0saat`}</Text>
          <Text style={s.saat} maxFontSizeMultiplier={1.2} numberOfLines={1} adjustsFontSizeToFit>{aralikYaz(saat, saat + sure)}</Text>
        </View>
      </View>
      <View style={s.ic}>
        {satirlar.map(([ad, deger]) => (
          <BilgiSatiri key={ad} ad={ad} deger={deger} />
        ))}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  kart: { borderRadius: 24, padding: 8, backgroundColor: renk.kart },
  ust: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingRight: 8 },
  resim: { width: 72, height: 72, borderRadius: 18, overflow: 'hidden' },
  ic: { marginTop: 8, marginHorizontal: 8, paddingTop: 12, paddingBottom: 6, gap: 10, borderTopWidth: 1, borderTopColor: renk.cizgi },
  saat: { fontFamily: yazi.ince, fontSize: 36, lineHeight: 42, letterSpacing: -1.2, color: renk.murekkep },
  ad: { fontFamily: yazi.normal, fontSize: 15, lineHeight: 21, color: renk.soluk },
});
