import { Pressable, StyleSheet } from 'react-native';

import { Cizim, type SimgeAdi } from '@/tasarim/simge';

/** Görüntünün üzerinde duran yarı saydam yuvarlak düğme. */
export function KoyuDugme({ ad, simge, bas, pasif = false, boy = 48 }: { ad: string; simge: SimgeAdi; bas: () => void; pasif?: boolean; boy?: number }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={ad} accessibilityState={{ disabled: pasif }} disabled={pasif} onPress={bas} style={({ pressed }) => [s.dugme, { width: boy, height: boy, borderRadius: boy / 2 }, (pressed || pasif) && { opacity: 0.5 }]}>
      <Cizim ad={simge} boy={23} renk="#FFFFFF" />
    </Pressable>
  );
}

const s = StyleSheet.create({ dugme: { alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(20,20,22,0.6)' } });
