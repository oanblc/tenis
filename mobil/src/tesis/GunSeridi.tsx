import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Cizim } from '@/tasarim/simge';
import { renk, yazi } from '@/tasarim/tema';

import { gunAdi, gunAraligi, gunKisa, gunParcala, trSimdi } from './saat';
import type { Gun } from './tipler';

const SAYFA = 7;

type Ozellik = {
  gunler: Gun[];
  secili: Gun;
  sec: (gun: Gun) => void;
  simdi: number;
  /** Seçilen güne bağlı ikinci satır; aynı kartın içinde, ince bir çizginin altında durur. */
  children?: ReactNode;
};

/** Seçili tarih, yedi günlük şerit ve güne bağlı seçenekler tek kartta. */
export function GunSeridi({ gunler, secili, sec, simdi, children }: Ozellik) {
  const bugun = trSimdi(simdi).gun;
  const seciliSayfa = Math.max(0, Math.floor(gunler.indexOf(secili) / SAYFA));
  const [istenen, setSayfa] = useState(seciliSayfa);
  // Gün başka bir düğmeyle değiştiğinde de şerit o güne gelir.
  useEffect(() => setSayfa(seciliSayfa), [secili, seciliSayfa]);
  const sonSayfa = Math.max(0, Math.ceil(gunler.length / SAYFA) - 1);
  const sayfa = Math.min(istenen, sonSayfa);
  const gorunen = gunler.slice(sayfa * SAYFA, (sayfa + 1) * SAYFA);
  const uzun = gunParcala(secili).uzun;
  const ad = gunAdi(secili, simdi);
  const baslik = gorunen.includes(secili) ? (ad === uzun ? uzun : `${ad}, ${uzun}`) : gunAraligi(gorunen[0], gorunen[gorunen.length - 1]);
  const ok = (yon: -1 | 1) => {
    const kapali = yon < 0 ? sayfa === 0 : sayfa === sonSayfa;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={yon < 0 ? 'Önceki günler' : 'Sonraki günler'}
        accessibilityState={{ disabled: kapali }}
        disabled={kapali}
        hitSlop={4}
        onPress={() => setSayfa(sayfa + yon)}
        style={({ pressed }) => [s.ok, yon < 0 && { transform: [{ scaleX: -1 }] }, kapali && { opacity: 0.35 }, pressed && { opacity: 0.6 }]}>
        <Cizim ad="sag" boy={16} kalin={2} />
      </Pressable>
    );
  };
  return (
    <View style={s.kart}>
      <View style={s.ust}>
        <Text style={s.baslik} accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.3}>{baslik}{!gorunen.includes(secili) && <Text style={s.not}>{`\nSeçili gün: ${gunKisa(secili, simdi)}`}</Text>}</Text>
        {sonSayfa > 0 && <View style={s.oklar}>{ok(-1)}{ok(1)}</View>}
      </View>
      <View style={s.gunler}>
        {gorunen.map((g) => {
          const p = gunParcala(g);
          const on = g === secili;
          return (
            <Pressable
              key={g}
              accessibilityRole="button"
              accessibilityLabel={[...new Set([gunAdi(g, simdi), p.uzun])].join(', ')}
              accessibilityState={{ selected: on }}
              onPress={() => sec(g)}
              style={({ pressed }) => [s.gun, on && { backgroundColor: renk.murekkep }, pressed && { opacity: 0.7 }]}>
              <Text style={[s.ad, g === bugun && s.bugun, on && { color: '#D6D6DC' }]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.1}>{g === bugun ? 'Bugün' : p.kisa}</Text>
              <Text style={[s.sayi, on && { color: '#FFFFFF' }]} maxFontSizeMultiplier={1.2}>{p.sayi}</Text>
            </Pressable>
          );
        })}
        {Array.from({ length: SAYFA - gorunen.length }, (_, i) => <View key={i} style={s.gun} />)}
      </View>
      {children && <View style={s.alt}>{children}</View>}
    </View>
  );
}

const s = StyleSheet.create({
  kart: { overflow: 'hidden', marginBottom: 12, borderRadius: 28, padding: 8, backgroundColor: renk.kart },
  ust: { minHeight: 42, flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 10 },
  baslik: { flex: 1, fontFamily: yazi.orta, fontSize: 17, lineHeight: 23, letterSpacing: -0.2, color: renk.murekkep },
  not: { fontFamily: yazi.normal, fontSize: 13, lineHeight: 18, letterSpacing: 0, color: renk.soluk },
  oklar: { flexDirection: 'row', gap: 6 },
  ok: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: renk.zemin },
  gunler: { marginTop: 4, flexDirection: 'row' },
  gun: { flex: 1, minHeight: 56, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  ad: { fontFamily: yazi.normal, fontSize: 13, lineHeight: 17, color: renk.soluk },
  bugun: { fontFamily: yazi.orta, fontSize: 12, color: renk.murekkep },
  sayi: { fontFamily: yazi.normal, fontSize: 21, lineHeight: 26, color: renk.murekkep, fontVariant: ['tabular-nums'] },
  alt: { marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: renk.cizgi },
});
