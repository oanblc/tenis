import type { Ref, ComponentRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { formatAdi } from '@/mac/kurallar';
import { Kort } from '@/tasarim/Kort';
import { Logo } from '@/tasarim/Logo';
import { renk, yazi } from '@/tasarim/tema';
import { gunParcala } from '@/tesis/saat';

import { RAKIP_GIZLI, SONUC_YAZISI, gecmisOzeti, setYazisi, type PaylasilanMac } from './paylasim';

const EN_COK_SATIR = 5;
/** Instagram gönderisinin dikey oranı. */
export const GORSEL_ORANI = 5 / 4;

type Ozellik = { ref?: Ref<ComponentRef<typeof View>>; ad: string; maclar: PaylasilanMac[]; rakipGoster: boolean; genislik: number };

/** Sosyal ağlarda paylaşılan sonuç görseli; ölçüler genişliğe göre büyür, telefonun yazı boyutundan etkilenmez. */
export function SonucGorseli({ ref, ad, maclar, rakipGoster, genislik }: Ozellik) {
  const k = genislik / 360;
  const [m] = maclar;
  const tek = maclar.length === 1;
  const { galibiyet } = gecmisOzeti(maclar);
  const rakip = (x: PaylasilanMac) => (rakipGoster && x.rakip) || RAKIP_GIZLI;
  const yil = m.gun.slice(0, 4);
  const yer = m.turnuva ? m.turnuva.ad : m.tesisAd;
  const alt = m.turnuva
    ? tek ? `${m.tesisAd}, ${m.turnuva.asama}, ${gunParcala(m.gun).kisaTarih} ${yil}` : `${m.tesisAd}, ${yil}`
    : `${gunParcala(m.gun).kisaTarih} ${yil}${tek ? `, ${formatAdi(m.format)}` : ''}`;
  const y = (boy: number, aile: string = yazi.normal, oran = 1.25) => ({ fontFamily: aile, fontSize: boy * k, lineHeight: boy * oran * k, color: renk.murekkep });
  const skorBoy = m.setler.length > 1 ? 56 : 118;
  return (
    <View ref={ref} collapsable={false} accessible accessibilityRole="image" accessibilityLabel={`Sonuç görseli: ${ad}, ${maclar.map((x) => `${SONUC_YAZISI[x.sonuc]}, ${setYazisi(x)}, ${rakip(x)}`).join('; ')}, ${yer}`} style={{ width: genislik, height: genislik * GORSEL_ORANI, backgroundColor: renk.lime }}>
      <View style={StyleSheet.absoluteFill}><Kort topsuz /></View>
      <View style={{ flex: 1, padding: 20 * k, justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ borderRadius: 20 * k, padding: 9 * k, paddingBottom: 7 * k, backgroundColor: renk.kart }}><Logo genislik={46 * k} /></View>
          <View style={{ borderRadius: 20 * k, paddingHorizontal: 14 * k, paddingVertical: 7 * k, backgroundColor: renk.murekkep }}>
            <Text allowFontScaling={false} style={[y(14, yazi.orta), { color: '#FFFFFF' }]}>{tek ? SONUC_YAZISI[m.sonuc] : `${maclar.length} maç${galibiyet > 0 ? `, ${galibiyet} galibiyet` : ''}`}</Text>
          </View>
        </View>
        <View style={{ borderRadius: 28 * k, padding: 20 * k, backgroundColor: renk.kart }}>
          {tek ? (
            <>
              <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={[y(skorBoy, yazi.ince, 1.08), { letterSpacing: (m.setler.length > 1 ? -1.5 : -5) * k, fontVariant: ['tabular-nums'] }]}>{setYazisi(m) || '-'}</Text>
              <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={[y(22, yazi.orta), { marginTop: 6 * k }]}>{ad}</Text>
              {rakipGoster && m.rakip && <Text allowFontScaling={false} numberOfLines={1} style={[y(16), { color: renk.soluk }]}>{`Rakip: ${m.rakip}`}</Text>}
            </>
          ) : (
            <>
              <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={[y(24, yazi.orta), { marginBottom: 6 * k }]}>{ad}</Text>
              {maclar.slice(-EN_COK_SATIR).map((x, i) => (
                <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 * k, paddingVertical: 5 * k, borderTopWidth: i > 0 ? k : 0, borderTopColor: renk.cizgi }}>
                  <View style={{ width: 10 * k, height: 10 * k, borderRadius: 5 * k, backgroundColor: x.sonuc === 'galibiyet' ? renk.lime : renk.pasif }} />
                  <Text allowFontScaling={false} numberOfLines={1} style={[y(15), { flex: 1 }]}>{rakipGoster && x.rakip ? x.rakip : SONUC_YAZISI[x.sonuc]}</Text>
                  <Text allowFontScaling={false} style={[y(x.setler.length > 1 ? 16 : 26, x.setler.length > 1 ? yazi.normal : yazi.ince), { fontVariant: ['tabular-nums'] }]}>{setYazisi(x) || '-'}</Text>
                </View>
              ))}
              {maclar.length > EN_COK_SATIR && <Text allowFontScaling={false} style={[y(14), { color: renk.soluk }]}>{`ve ${maclar.length - EN_COK_SATIR} maç daha`}</Text>}
            </>
          )}
          <View style={{ marginTop: 12 * k, paddingTop: 12 * k, borderTopWidth: k, borderTopColor: renk.cizgi }}>
            <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={y(16, yazi.orta)}>{yer}</Text>
            <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={[y(14), { color: renk.soluk }]}>{alt}</Text>
          </View>
        </View>
      </View>
    </View>
  );
}
