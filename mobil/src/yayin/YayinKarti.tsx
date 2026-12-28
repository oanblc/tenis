import { StyleSheet, Text, View } from 'react-native';

import { Bolum } from '@/tasarim/form';
import { Cizim } from '@/tasarim/simge';
import { renk, yazi } from '@/tasarim/tema';

import { YAYIN_DURUM_ADI, type YayinMaci } from './kurallar';

/** Herkese açık maç skoru; oyuncu adları kısaltılmış olarak gelir. */
export function YayinKarti({ m, turnuvasiz = false }: { m: YayinMaci; /** Turnuva sayfasında turnuva, tesis ve grup adı yinelenmez. */ turnuvasiz?: boolean }) {
  const devam = m.durum === 'devam';
  const alt = [...(turnuvasiz ? [m.yer.split(', ').slice(1).join(', ')] : [m.turnuva?.ad, m.bicim, !m.turnuva && m.yer]), [(turnuvasiz || m.durum === 'bitti') && m.tarih, m.saat].filter(Boolean).join(' '), m.not].filter(Boolean).join(', ');
  const okunan = `${YAYIN_DURUM_ADI[m.durum]}. ${m.oyuncular.join(' ile ')}. ${m.setler.map((x) => x.join('-')).join(', ')}${m.puan ? `, sayı ${m.puan.join('-')}` : ''}. ${alt}`;
  return (
    <View accessible accessibilityLabel={okunan} style={s.kart}>
      <View style={s.ust}>
        <Text style={s.alt}>{alt}</Text>
        {m.durum !== 'bitti' && (
          <View style={[s.durum, devam && { backgroundColor: renk.lime }]}>
            {devam && <Cizim ad="yayin" boy={15} />}
            <Text style={s.durumYazi} maxFontSizeMultiplier={1.2}>{YAYIN_DURUM_ADI[m.durum]}</Text>
          </View>
        )}
      </View>
      {m.setler.length === 0 && !m.puan && m.kazanan === null ? (
        <Text style={[s.ad, s.tek]}>{m.oyuncular.join(' - ')}</Text>
      ) : ([0, 1] as const).map((t) => (
        <View key={t} style={s.satir}>
          <Text style={[s.ad, m.kazanan === 1 - t && { fontFamily: yazi.normal, color: renk.soluk }]} numberOfLines={1}>{m.oyuncular[t]}</Text>
          {m.servis === t && <Cizim ad="top" boy={16} />}
          {m.setler.map((x, i) => <Text key={i} style={[s.sayi, x[t] < x[1 - t] && { color: renk.soluk }]} maxFontSizeMultiplier={1.2}>{x[t]}</Text>)}
          {m.puan && <Text style={s.puan} maxFontSizeMultiplier={1.2}>{m.puan[t]}</Text>}
        </View>
      ))}
    </View>
  );
}

export const YayinMaclari = ({ ad, not, maclar, turnuvasiz }: { ad: string; not?: string; maclar: YayinMaci[]; turnuvasiz?: boolean }) =>
  maclar.length > 0 ? <Bolum ad={ad} not={not}>{maclar.map((m) => <YayinKarti key={m.id} m={m} turnuvasiz={turnuvasiz} />)}</Bolum> : null;

const s = StyleSheet.create({
  kart: { borderRadius: 24, paddingHorizontal: 16, paddingVertical: 12, gap: 4, backgroundColor: renk.kart },
  ust: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 28 },
  alt: { flex: 1, fontFamily: yazi.normal, fontSize: 14, lineHeight: 19, color: renk.soluk },
  durum: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 14, minHeight: 28, paddingHorizontal: 10, backgroundColor: renk.zemin },
  durumYazi: { fontFamily: yazi.orta, fontSize: 13, color: renk.murekkep },
  satir: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 34 },
  ad: { flex: 1, fontFamily: yazi.orta, fontSize: 17, lineHeight: 23, color: renk.murekkep },
  /** Skoru henüz bulunmayan maç tek satırda yazılır. */
  tek: { flex: 0 },
  sayi: { minWidth: 18, textAlign: 'center', fontFamily: yazi.orta, fontSize: 20, lineHeight: 26, color: renk.murekkep, fontVariant: ['tabular-nums'] },
  puan: { overflow: 'hidden', minWidth: 38, borderRadius: 10, paddingVertical: 2, textAlign: 'center', backgroundColor: renk.murekkep, fontFamily: yazi.orta, fontSize: 16, lineHeight: 24, color: '#FFFFFF', fontVariant: ['tabular-nums'] },
});
