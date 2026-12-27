import { StyleSheet, Text, View } from 'react-native';

import { Grup } from '@/tasarim/grup';
import { SimgeKutu } from '@/tasarim/simge';
import { renk, yazi } from '@/tasarim/tema';

import { DERECE_ADI, dereceNotu, type TurnuvaDerecesi } from './paylasim';

/** Profilin üst kısmındaki turnuva dereceleri; şampiyonluk renkli simgeyle ayrılır. */
export function Dereceler({ liste }: { liste: TurnuvaDerecesi[] }) {
  return (
    <Grup>
      {liste.map((d) => {
        const yil = d.gun.slice(0, 4);
        return (
          <View key={d.id} accessible accessibilityLabel={`${DERECE_ADI[d.derece]}, ${dereceNotu(d)}, ${yil}`} style={s.satir}>
            <SimgeKutu ad="kupa" boy={40} zemin={d.derece === 'sampiyon' ? renk.lime : renk.zemin} />
            <View style={{ flex: 1 }}>
              <Text style={s.ad}>{DERECE_ADI[d.derece]}</Text>
              <Text style={s.not}>{dereceNotu(d)}</Text>
            </View>
            <Text style={s.not} maxFontSizeMultiplier={1.3}>{yil}</Text>
          </View>
        );
      })}
    </Grup>
  );
}

const s = StyleSheet.create({
  satir: { minHeight: 64, paddingLeft: 12, paddingRight: 16, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12 },
  ad: { fontFamily: yazi.orta, fontSize: 16, lineHeight: 22, color: renk.murekkep },
  not: { marginTop: 1, fontFamily: yazi.normal, fontSize: 14, lineHeight: 19, color: renk.soluk },
});
