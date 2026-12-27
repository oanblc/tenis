import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ayYaz, gunEkle, gunParcala } from '@/tesis/saat';
import type { Gun } from '@/tesis/tipler';

import { Ok } from './parcalar';
import { renk, yazi } from './tema';

const BASLIK = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

type Ozellik = { bas: Gun | null; bit: Gun | null; ilk: Gun; son: Gun; kapali: (g: Gun) => boolean; sec: (g: Gun) => void; /** Birden çok ayrı gün seçilecekse. */ secili?: Gun[] };

/** Tek gün ya da tarih aralığı seçilen aylık takvim. */
export function AyTakvimi({ bas, bit, ilk, son, kapali, sec, secili = [] }: Ozellik) {
  const [ay, setAy] = useState((bas ?? ilk).slice(0, 7));
  const ayBasi = `${ay}-01`;
  const bosluk = (new Date(`${ayBasi}T00:00:00Z`).getUTCDay() + 6) % 7;
  const gunler: Gun[] = [];
  for (let g = ayBasi; g.startsWith(ay); g = gunEkle(g, 1)) gunler.push(g);
  const kutular = [...Array<null>(bosluk).fill(null), ...gunler];
  const haftalar = Array.from({ length: Math.ceil(kutular.length / 7) }, (_, h) => Array.from({ length: 7 }, (_, i) => kutular[h * 7 + i] ?? null));
  const oncekiAy = gunEkle(ayBasi, -1).slice(0, 7);
  const sonrakiAy = gunEkle(gunler[gunler.length - 1], 1).slice(0, 7);
  const yon = (hedef: string, etiket: string, acik: boolean, geri?: boolean) => (
    <Pressable accessibilityRole="button" accessibilityLabel={etiket} accessibilityState={{ disabled: !acik }} disabled={!acik} onPress={() => setAy(hedef)} style={[s.yon, !acik && { opacity: 0.3 }]}>
      <Ok geri={geri} />
    </Pressable>
  );
  return (
    <View style={s.kutu}>
      <View style={s.ust}>
        {yon(oncekiAy, 'Önceki ay', oncekiAy >= ilk.slice(0, 7), true)}
        <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={s.ay}>{ayYaz(ayBasi)}</Text>
        {yon(sonrakiAy, 'Sonraki ay', sonrakiAy <= son.slice(0, 7))}
      </View>
      <View style={s.hafta}>
        {BASLIK.map((b) => <Text key={b} style={[s.hucre, s.baslik]} maxFontSizeMultiplier={1.2}>{b}</Text>)}
      </View>
      {haftalar.map((hafta, h) => (
        <View key={h} style={s.hafta}>
          {hafta.map((g, i) => {
            if (!g) return <View key={i} style={s.hucre} />;
            const pasif = g < ilk || g > son || kapali(g);
            const uc = g === bas || g === bit || secili.includes(g);
            const arada = bas !== null && bit !== null && g > bas && g < bit;
            return (
              <Pressable key={g} accessibilityRole="button" accessibilityLabel={gunParcala(g).uzun} accessibilityState={{ selected: uc || arada, disabled: pasif }} disabled={pasif} onPress={() => sec(g)} style={s.hucre}>
                <View style={[s.gun, arada && { backgroundColor: renk.lime }, uc && { backgroundColor: renk.murekkep }]}>
                  <Text style={[s.gunYazi, pasif && { fontFamily: yazi.normal, color: '#A9A9B3' }, uc && { color: '#FFFFFF' }]} maxFontSizeMultiplier={1.2}>{gunParcala(g).sayi}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  kutu: { borderRadius: 30, padding: 14, backgroundColor: renk.kart },
  ust: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  yon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: renk.zemin },
  ay: { fontFamily: yazi.orta, fontSize: 18, color: renk.murekkep },
  hafta: { flexDirection: 'row' },
  hucre: { flex: 1, minHeight: 46, alignItems: 'center', justifyContent: 'center' },
  baslik: { minHeight: 28, textAlign: 'center', fontFamily: yazi.normal, fontSize: 14, color: renk.soluk },
  gun: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  gunYazi: { fontFamily: yazi.orta, fontSize: 16, color: renk.murekkep, fontVariant: ['tabular-nums'] },
});
