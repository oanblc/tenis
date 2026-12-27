import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/tasarim/form';
import { renk, yazi } from '@/tasarim/tema';

/** Oynanacak maçın iki oyuncusu yan yana. */
export function Karsilasma({ adlar, not }: { adlar: [string, string]; not?: string }) {
  return (
    <View style={s.kart} accessible accessibilityLabel={[adlar.join(' ile '), not].filter(Boolean).join(', ')}>
      <View style={s.satir}>
        {adlar.map((ad, i) => (
          <View key={i} style={s.taraf}>
            <Avatar ad={ad} boy={68} zemin={renk.kart} />
            <Text style={s.ad}>{ad}</Text>
          </View>
        ))}
        <View style={s.cizgi} pointerEvents="none" />
      </View>
      {not && <Text style={s.not}>{not}</Text>}
    </View>
  );
}

/** İki oyuncudan birini seçtirir; ilk servis ve set galibi için kullanılır. */
export function OyuncuSec({ adlar, secili, sec }: { adlar: string[]; secili: number | null; sec: (i: 0 | 1) => void }) {
  return (
    <View style={s.secim} accessibilityRole="radiogroup">
      {adlar.map((ad, i) => {
        const acik = secili === i;
        return (
          <Pressable key={i} accessibilityRole="radio" accessibilityLabel={ad} accessibilityState={{ checked: acik }} onPress={() => sec(i as 0 | 1)} style={({ pressed }) => [s.secenek, acik && s.secili, pressed && { opacity: 0.75 }]}>
            <Avatar ad={ad} boy={40} zemin={acik ? renk.lime : renk.zemin} />
            <Text style={[s.secenekAd, acik && { color: '#FFFFFF' }]}>{ad}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  kart: { borderRadius: 30, paddingVertical: 20, paddingHorizontal: 16, gap: 14, backgroundColor: renk.lime },
  satir: { flexDirection: 'row', gap: 40 },
  taraf: { flex: 1, alignItems: 'center', gap: 8 },
  ad: { textAlign: 'center', fontFamily: yazi.orta, fontSize: 18, lineHeight: 24, color: renk.murekkep },
  cizgi: { position: 'absolute', left: '50%', marginLeft: -10, top: 33, width: 20, height: 2, borderRadius: 1, backgroundColor: renk.murekkep },
  not: { textAlign: 'center', fontFamily: yazi.normal, fontSize: 15, lineHeight: 21, color: renk.murekkep },
  secim: { flexDirection: 'row', gap: 8 },
  secenek: { flex: 1, minHeight: 104, borderRadius: 26, padding: 14, gap: 10, justifyContent: 'space-between', backgroundColor: renk.kart },
  secili: { backgroundColor: renk.murekkep },
  secenekAd: { fontFamily: yazi.orta, fontSize: 16, lineHeight: 21, color: renk.murekkep },
});
