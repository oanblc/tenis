import { StyleSheet, Text, View } from 'react-native';

import { renk, yazi } from '@/tasarim/tema';

export function AntrenorNotuKutusu({ baslik, metin, alt }: { baslik?: string; metin: string; alt?: string }) {
  return (
    <View style={s.kutu} accessible>
      {baslik && <Text style={s.baslik}>{baslik}</Text>}
      <Text style={s.metin}>{metin}</Text>
      {alt && <Text style={s.alt}>{alt}</Text>}
    </View>
  );
}

const s = StyleSheet.create({
  kutu: { borderRadius: 26, padding: 18, gap: 6, backgroundColor: renk.kart },
  baslik: { fontFamily: yazi.orta, fontSize: 17, color: renk.murekkep },
  metin: { fontFamily: yazi.normal, fontSize: 16, lineHeight: 23, color: renk.murekkep },
  alt: { fontFamily: yazi.normal, fontSize: 14, color: renk.soluk },
});
