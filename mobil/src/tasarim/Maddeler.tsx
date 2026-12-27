import { StyleSheet, Text, View } from 'react-native';

import { renk, yazi } from './tema';

/** Kural ve bilgilendirme metinlerinin madde listesi. */
export function Maddeler({ maddeler }: { maddeler: string[] }) {
  return (
    <View style={s.kutu}>
      {maddeler.map((m, i) => (
        <View key={i} style={s.madde} accessible accessibilityLabel={m}>
          <View style={s.nokta} />
          <Text style={s.metin}>{m}</Text>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  kutu: { borderRadius: 26, padding: 18, gap: 12, backgroundColor: renk.kart },
  madde: { flexDirection: 'row', gap: 12 },
  nokta: { marginTop: 9, width: 6, height: 6, borderRadius: 3, backgroundColor: renk.murekkep },
  metin: { flex: 1, fontFamily: yazi.normal, fontSize: 16, lineHeight: 23, color: renk.murekkep },
});
