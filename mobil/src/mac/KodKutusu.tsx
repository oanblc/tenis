import { StyleSheet, Text } from 'react-native';

import { renk, yazi } from '@/tasarim/tema';

export function KodKutusu({ ad = 'Maç kodu', kod }: { ad?: string; kod: string }) {
  return <Text accessibilityLabel={`${ad} ${[...kod].join(' ')}`} style={s.kod} maxFontSizeMultiplier={1.2} selectable>{/^\d{6}$/.test(kod) ? `${kod.slice(0, 3)} ${kod.slice(3)}` : kod}</Text>;
}

const s = StyleSheet.create({
  kod: { overflow: 'hidden', borderRadius: 28, paddingVertical: 14, textAlign: 'center', backgroundColor: renk.lime, fontFamily: yazi.ince, fontSize: 48, lineHeight: 56, letterSpacing: 1, color: renk.murekkep, fontVariant: ['tabular-nums'] },
});
